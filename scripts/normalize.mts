// Pure transforms from the DCP Kontent.ai delivery API into our curriculum model.
// Kept free of I/O so snapshot.test.ts can run it on hand-made fixtures.
import { courseTitle } from "../src/lib/export.ts";
import type { Course, CourseRef, Expectation, Index, SearchIndex, Subject } from "../src/lib/types.ts";

export type RawItem = {
  system: { codename: string; name: string; type: string };
  elements: Record<string, { type: string; value: unknown }>;
};
export type Raw = Record<string, RawItem>; // every item, keyed by codename

const OFFICIAL = "https://www.dcp.edu.gov.on.ca/en/curriculum";
const ALLOWED = new Set(["p", "em", "strong", "ul", "ol", "li", "br", "sub", "sup"]);

/**
 * Keep only bare allowlisted tags, safe for innerHTML: allowed tags become placeholders,
 * then every remaining < and > is escaped, so nested tricks like `<<b>img onerror>` stay inert text.
 */
export function cleanHtml(html: string): string {
  return html
    .replace(/[\u0000\u0001]/g, "")
    .replace(/<(script|style|object)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(\/?)(\w+)[^>]*>/g, (_, close: string, tag: string) =>
      ALLOWED.has(tag.toLowerCase()) ? `\u0000${close}${tag.toLowerCase()}\u0001` : "",
    )
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\u0000/g, "<")
    .replace(/\u0001/g, ">")
    .replace(/<p>\s*(<br>)?\s*<\/p>/g, "")
    .trim();
}

const ENTITIES: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export function toText(html: string): string {
  return html
    .replace(/<\/(p|li)>|<br>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
      e[0] === "#" ? String.fromCodePoint(parseInt(e.slice(e[1] === "x" ? 2 : 1), e[1] === "x" ? 16 : 10)) : (ENTITIES[e] ?? m),
    )
    .replace(/\s+/g, " ")
    .trim();
}

const str = (it: RawItem | undefined, k: string) => {
  const v = it?.elements[k]?.value;
  return typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
};
const refs = (it: RawItem | undefined, k: string) => (it?.elements[k]?.value as string[] | undefined) ?? [];
const terms = (it: RawItem | undefined, k: string) =>
  ((it?.elements[k]?.value as { name: string; codename: string }[] | undefined) ?? []);

/** "B1.2" -> { strand: "B", overall: 1, specific: 2 } */
export function parseCode(code: string) {
  const m = /^([A-Z]+)(\d+)(?:\.(\d+))?$/.exec(code);
  return m ? { strand: m[1], overall: Number(m[2]), specific: m[3] ? Number(m[3]) : null } : null;
}

/** Strands hang off a course through nested ui___content_collection "sections". */
function findStrands(raw: Raw, codename: string, seen = new Set<string>()): RawItem[] {
  if (seen.has(codename)) return [];
  seen.add(codename);
  const it = raw[codename];
  if (!it) return [];
  if (it.system.type === "l3___strand") return [it];
  if (it.system.type !== "l2___course" && it.system.type !== "ui___content_collection") return [];
  return refs(it, "sections").flatMap((c) => findStrands(raw, c, seen));
}

function expectation(it: RawItem, fallback: string): Expectation {
  const html = cleanHtml(str(it, "content"));
  return { code: str(it, "title_index") || fallback, title: str(it, "title"), html, text: toText(html) };
}

export function buildCourse(raw: Raw, subject: Subject, ref: CourseRef, codename: string): Course {
  const used = new Set<string>();
  const unique = (code: string) => {
    let c = code, n = 2;
    while (used.has(c)) c = `${code}-${n++}`; // shortcut: a few legacy docs repeat codes; suffix keeps anchors unique
    used.add(c);
    return c;
  };
  const strands = findStrands(raw, codename).map((s, si) => {
    const letter = str(s, "title_index") || String.fromCharCode(65 + si);
    return {
      letter,
      title: str(s, "title") || s.system.name,
      describer: str(s, "describer"),
      overall: refs(s, "overall_expectations")
        .map((c) => raw[c])
        .filter(Boolean)
        .map((o, oi) => {
          const oe = expectation(o, `${letter}${oi + 1}`);
          oe.code = unique(oe.code);
          return {
            ...oe,
            specifics: refs(o, "specific_expectations")
              .map((c) => raw[c])
              .filter(Boolean)
              .map((sp, spi) => {
                const se = expectation(sp, `${oe.code}.${spi + 1}`);
                se.code = unique(se.code);
                return se;
              })
              .filter((se) => se.text), // the source has a few blank placeholders (ATC4M C2.3)
          };
        })
        .filter((o) => o.text || o.specifics.length),
    };
  }).filter((s) => s.overall.length);
  return { subject: subject.slug, subjectTitle: subject.title, level: subject.level, ...ref, strands };
}

export function build(raw: Raw, generatedAt: string): { index: Index; courses: Course[]; search: SearchIndex } {
  const views = Object.values(raw).filter((i) => i.system.type === "ui___curriculum_view");
  const subjects: Subject[] = [];
  const courses: Course[] = [];
  for (const v of views) {
    const [levelTerm, subjTerm] = terms(v, "site___curriculum_select__elem__sec____curriculum");
    const slug = str(v, "url_slug");
    const subject: Subject = {
      slug,
      title: str(v, "title") || subjTerm?.name || v.system.name,
      level: levelTerm?.codename === "secondary" ? "secondary" : "elementary",
      year: Number(str(v, "year")) || null,
      sourceUrl: `${OFFICIAL}/${slug}`,
      courses: [],
    };
    const courseCodes = refs(v, "l1___curriculum").flatMap((c) => refs(raw[c], "specific_courses"));
    for (const cc of courseCodes) {
      const c = raw[cc];
      if (!c) continue;
      const code = str(c, "code") || null;
      const grade = terms(c, "site___grade")[0]?.name ?? null;
      const cslug = str(c, "course_slug") || cc.replace(/_+/g, "-");
      if (subject.courses.some((x) => x.slug === cslug)) continue; // same course linked twice
      const name = str(c, "name") || c.system.name;
      const ref: CourseRef = {
        slug: cslug,
        label: subject.level === "secondary"
          ? [code, name].filter(Boolean).join(" ")
          : [grade && (/^\d+$/.test(grade) ? `Grade ${grade}` : grade), name !== grade && name].filter(Boolean).join(" · "),
        name,
        code,
        grade,
        sourceUrl: subject.level === "secondary" ? `${OFFICIAL}/${slug}/courses/${cslug}` : subject.sourceUrl,
        count: 0,
      };
      const course = buildCourse(raw, subject, ref, cc);
      ref.count = course.strands.reduce((n, s) => n + s.overall.reduce((m, o) => m + 1 + o.specifics.length, 0), 0);
      course.count = ref.count;
      subject.courses.push(ref);
      if (ref.count) courses.push(course);
    }
    if (subject.courses.length) subjects.push(subject);
  }
  subjects.sort((a, b) => (a.level === b.level ? a.title.localeCompare(b.title) : a.level === "elementary" ? -1 : 1));

  const search: SearchIndex = {
    courses: courses.map((c) => [`${c.subject}/${c.slug}`, courseTitle(c), c.grade]),
    rows: courses.flatMap((c, ci) =>
      c.strands.flatMap((s) =>
        s.overall.flatMap((o) => [o, ...o.specifics].map((e): [number, string, string] => [ci, e.code, e.title ? `${e.title}: ${e.text}` : e.text])),
      ),
    ),
    pdfOnly: subjects.flatMap((s) =>
      s.courses.filter((c) => !c.count).map((c): [string, string, string | null, string] => [s.slug, c.label, c.grade, c.sourceUrl]),
    ),
  };
  return { index: { generatedAt, subjects }, courses, search };
}
