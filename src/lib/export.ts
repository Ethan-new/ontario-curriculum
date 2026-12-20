/** One picked expectation. id = "subject/course#code", also its permalink path. */
export type Picked = { id: string; code: string; text: string; course: string };

/** "Grade 4 · Mathematics", or "AVI3O Visual Arts — The Arts" when the label doesn't name the subject. */
export const courseTitle = (c: { label: string; subjectTitle: string }) =>
  c.label.includes(c.subjectTitle) ? c.label : `${c.label} — ${c.subjectTitle}`;

export const idOf = (subject: string, course: string, code: string) => `${subject}/${course}#${code}`;

/** Keep the order teachers picked, but group by course so exports read like a plan. */
export function groupByCourse(items: Picked[]): [string, Picked[]][] {
  const m = new Map<string, Picked[]>();
  for (const p of items) m.set(p.course, [...(m.get(p.course) ?? []), p]);
  return [...m];
}

export function toPlain(items: Picked[]): string {
  return groupByCourse(items)
    .map(([course, ps]) => `${course}\n${ps.map((p) => `${p.code} – ${p.text}`).join("\n")}`)
    .join("\n\n");
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** A plain table pastes cleanly into Google Docs and Word. */
export function toHtml(items: Picked[], origin: string): string {
  return groupByCourse(items)
    .map(
      ([course, ps]) =>
        `<h3>${esc(course)}</h3><table border="1" cellpadding="4" style="border-collapse:collapse">` +
        ps
          .map((p) => `<tr><td><a href="${esc(`${origin}/${p.id}`)}">${esc(p.code)}</a></td><td>${esc(p.text)}</td></tr>`)
          .join("") +
        `</table>`,
    )
    .join("");
}

const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

export function toCsv(items: Picked[], origin: string): string {
  return [
    ["Course", "Code", "Expectation", "Link"],
    ...items.map((p) => [p.course, p.code, p.text, `${origin}/${p.id}`]),
  ]
    .map((r) => r.map(cell).join(","))
    .join("\n");
}
