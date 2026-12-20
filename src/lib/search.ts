import type { SearchIndex } from "./types.ts";

export type Hit = { key: string; label: string; code: string; text: string };

type Prepared = { idx: SearchIndex; courseHay: string[]; rowHay: string[] };

/** lowercase, strip accents, punctuation → spaces, padded so " tok" is a word-prefix test */
const norm = (s: string) =>
  " " + s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9.]+/g, " ").trim() + " ";

export function prepare(idx: SearchIndex): Prepared {
  return {
    idx,
    courseHay: idx.courses.map(([key, label, grade]) => norm(`${label} ${key.replace(/[/-]/g, " ")} ${grade ? `grade ${grade}` : ""}`)),
    rowHay: idx.rows.map(([, code, text]) => norm(`${code} ${text}`)),
  };
}

const CODE = /^[a-z]{1,2}\d{1,2}(\.\d{1,2})?$/; // b1, b1.2, oe…
const GRADE = /\b(?:grade|gr|g)\s*(\d{1,2}|k)\b/g; // "gr4", "grade 4", "g9", "gk"

// shortcut: linear scan over ~15k rows (<10 ms); swap for minisearch if the index grows past ~50k rows
export function search(p: Prepared, query: string, limit = 50): Hit[] {
  let q = norm(query);
  const grades: string[] = [];
  q = q.replace(GRADE, (_, g: string) => {
    grades.push(g === "k" ? "kindergarten" : g);
    return " ";
  });
  const tokens = q.split(" ").filter((t) => t && t !== ".");
  if (!tokens.length && !grades.length) return [];

  const scored: { row: number; score: number }[] = [];
  const { idx, courseHay, rowHay } = p;
  for (let r = 0; r < idx.rows.length; r++) {
    const [ci, code] = idx.rows[r];
    const ch = courseHay[ci];
    if (grades.length && !grades.some((g) => ch.includes(` grade ${g} `) || ch.includes(` ${g} `))) continue;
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
    if (ok) scored.push({ row: r, score });
  }
  scored.sort((a, b) => b.score - a.score || a.row - b.row); // stable: curriculum order breaks ties
  return scored.slice(0, limit).map(({ row }) => {
    const [ci, code, text] = idx.rows[row];
    const [key, label] = idx.courses[ci];
    return { key, label, code, text };
  });
}
