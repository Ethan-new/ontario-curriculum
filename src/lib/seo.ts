import type { Metadata } from "next";
import type { CourseRef, Subject } from "./types";

export const SITE_URL = "https://searchontariocurriculum.com";
const SITE_NAME = "Curriculum Explorer";

/** First option that fits, else the last (shortest) one. */
const fit = (max: number, ...options: string[]) => options.find((o) => o.length <= max) ?? options.at(-1)!;
const titled = (name: string) => fit(65, `${name} – Ontario Curriculum Expectations`, `${name} – Ontario Curriculum`);

/** "Mathematics", "Core French", "Arts": drops notes like "(effective beginning in…)". */
const shortName = (name: string) => name.replace(/\s*\((effective|\d{4}).*\)$/, "").replace(/ Program$/, "").replace(/^The /, "");

/** "Grade 4 Mathematics", or "ICS4U Grade 12 Computer Science". */
export function courseName(c: Pick<CourseRef, "code" | "grade" | "name">, withGrade = true): string {
  const name = shortName(c.name);
  if (!c.code) return c.grade && /^\d+$/.test(c.grade) && !/^Cooperative/.test(name) ? `Grade ${c.grade} ${name}` : name;
  // Only codes like ICS4U state a grade; ESL and language levels (ESLAO, LNAAO) don't.
  const grade = withGrade && /^[A-Z]{3}[1-4]/.test(c.code) ? `Grade ${Number(c.code[3]) + 8} ` : "";
  return `${c.code} ${grade}${name}`;
}

/** "Elementary Mathematics": the level tells apart subjects taught in both panels. */
const subjectName = (s: Subject) =>
  s.slug === "kindergarten" ? s.title : `${s.level === "elementary" ? "Elementary" : "Secondary"} ${shortName(s.title)}`;

function page(path: string, title: string, description: string): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_CA",
      url: `${SITE_URL}${path}`,
      title,
      description,
      images: [{ url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: "Curriculum Explorer: search the Ontario curriculum" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [`${SITE_URL}/og.png`] },
  };
}

export const homeMeta = () =>
  page(
    "/",
    `Ontario Curriculum Expectations, K–12 – ${SITE_NAME}`,
    "Search every digital Ontario curriculum expectation from Kindergarten to Grade 12, pick the ones you need, and paste them into your lesson plan.",
  );

export function courseMeta(s: Subject, c: CourseRef): Metadata {
  const name = courseName(c);
  const lead = `All ${c.count} Ontario curriculum expectations for ${name}`;
  return page(
    `/${s.slug}/${c.slug}`,
    fit(65, titled(name), titled(courseName(c, false))),
    fit(160, `${lead}. Search by keyword or code and copy them into your lesson plan.`, `${lead}, ready to copy into a lesson plan.`, `${lead}.`),
  );
}

export function subjectMeta(s: Subject): Metadata {
  const name = subjectName(s);
  return page(
    `/${s.slug}`,
    titled(name),
    s.courses.some((c) => c.count)
      ? fit(
          160,
          `Browse the Ontario ${name} curriculum by ${s.level === "elementary" ? "grade" : "course"}, with every digital expectation ready to search and copy.`,
          `Browse, search and copy Ontario ${name} curriculum expectations.`,
        )
      : `Links to the official Ontario ${name} curriculum documents.`,
  );
}

export function compareMeta(s: Subject): Metadata {
  const by = s.level === "elementary" ? "Grade" : "Course";
  const name = subjectName(s);
  return page(
    `/${s.slug}/compare`,
    fit(65, `Compare ${name} by ${by} – Ontario Curriculum`, `Compare ${name} – Ontario Curriculum`, `Compare ${name}`),
    `See how Ontario ${name} curriculum expectations build from one ${by.toLowerCase()} to the next, side by side.`,
  );
}

/** Every page worth indexing. PDF-only subjects have no expectations of their own to show. */
export const sitePaths = (subjects: Subject[]) => [
  "/",
  ...subjects.flatMap((s) => {
    const digital = s.courses.filter((c) => c.count);
    if (!digital.length) return [];
    return [`/${s.slug}`, ...(digital.length > 1 ? [`/${s.slug}/compare`] : []), ...digital.map((c) => `/${s.slug}/${c.slug}`)];
  }),
];
