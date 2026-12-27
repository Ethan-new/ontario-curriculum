import type { SearchIndex } from "./types.ts";

export type Hit = { key: string; label: string; code: string; text: string };
export type Filter = { grades: string[]; subjects: string[] };
const ANY: Filter = { grades: [], subjects: [] };
const SECONDARY_GRADES = ["9", "10", "11", "12"];
export const gradesOf = (grade: string | null) => (grade ? [grade] : SECONDARY_GRADES);

type Prepared = { idx: SearchIndex; courseHay: string[]; rowHay: string[]; fsl: boolean[] };

/** lowercase, strip accents, punctuation → spaces (dots stay only inside a word: b1.2), padded so " tok" is a word-prefix test */
const norm = (s: string) =>
  " " +
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/(^|[^a-z0-9])\.+|\.+(?![a-z0-9])/g, " ")
    .replace(/[^a-z0-9.]+/g, " ")
    .trim() +
  " ";

export function prepare(idx: SearchIndex): Prepared {
  return {
    idx,
    courseHay: idx.courses.map(([key, label, grade]) => norm(`${label} ${key.replace(/[/-]/g, " ")} ${grade ? `grade ${grade}` : ""}`)),
    rowHay: idx.rows.map(([, code, text]) => norm(`${code} ${text}`)),
    fsl: idx.courses.map(([key]) => /^(elementary|secondary)-fsl\//.test(key)),
  };
}

const CODE = /^[a-z]{1,2}\d{1,2}(\.\d{1,2})?$/; // b1, b1.2, oe…
const GRADE = /\b(?:grade|gr|g)\s*(\d{1,2}|k)\b/g; // "gr4", "grade 4", "g9", "gk"

/** Split a query into typed grades ("gr4") and the words that must all match. */
function parse(query: string) {
  const grades: string[] = [];
  const rest = norm(query).replace(GRADE, (_, g: string) => {
    grades.push(g === "k" ? "kindergarten" : g);
    return " ";
  });
  return { grades, tokens: rest.split(" ").filter(Boolean) };
}

const allows = (typed: string[], filter: Filter, subject: string, grade: string | null) =>
  (!typed.length || gradesOf(grade).some((g) => typed.includes(g.toLowerCase()))) &&
  (!filter.grades.length || gradesOf(grade).some((g) => filter.grades.includes(g))) &&
  (!filter.subjects.length || filter.subjects.includes(subject));

/** Courses without digital expectations whose code or name matches, so "mcv4u" isn't a dead end. */
export function searchPdfOnly({ idx }: Prepared, query: string, filter = ANY) {
  const { grades, tokens } = parse(query);
  if (!tokens.length) return [];
  return idx.pdfOnly
    .filter(([subject, label, grade]) => allows(grades, filter, subject, grade) && tokens.every((t) => norm(label).includes(" " + t)))
    .map(([, label, , url]) => ({ label, url }));
}

// shortcut: linear scan over ~15k rows (<10 ms); swap for minisearch if the index grows past ~50k rows
export function search(p: Prepared, query: string, filter = ANY, limit = 50): Hit[] {
  const { grades, tokens } = parse(query);
  if (!tokens.length && !grades.length) return [];

  const scored: { row: number; score: number; demoted: boolean; overall: boolean }[] = [];
  const { idx, courseHay, rowHay, fsl } = p;
  const allowed = idx.courses.map(([key, , grade]) => allows(grades, filter, key.slice(0, key.indexOf("/")), grade));
  for (let r = 0; r < idx.rows.length; r++) {
    const [ci, code] = idx.rows[r];
    if (!allowed[ci]) continue;
    const ch = courseHay[ci];
    const rh = rowHay[r];
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      if (CODE.test(t) && code.toLowerCase() === t) score += 100;
      else if (rh.includes(" " + t)) score += rh.includes(` ${t} `) ? 2 : 1;
      else if (ch.includes(" " + t)) score += 3;
      else {
        ok = false;
        break;
      }
    }
    const namesCourse = tokens.some((t) => ch.includes(" " + t));
    if (ok)
      scored.push({
        row: r,
        score,
        demoted: fsl[ci] && !namesCourse,
        overall: !code.includes("."),
      });
  }
  scored.sort(
    (a, b) => Number(a.demoted) - Number(b.demoted) || Number(b.overall) - Number(a.overall) || b.score - a.score || a.row - b.row,
  );
  return scored.slice(0, limit).map(({ row }) => {
    const [ci, code, text] = idx.rows[row];
    const [key, label] = idx.courses[ci];
    return { key, label, code, text };
  });
}
