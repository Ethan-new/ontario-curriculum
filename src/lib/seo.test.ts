import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { compareMeta, courseMeta, courseName, homeMeta, sitePaths, subjectMeta } from "./seo.ts";
import type { Index } from "./types.ts";

const { subjects } = JSON.parse(readFileSync(new URL("../data/index.json", import.meta.url), "utf8")) as Index;
const digital = subjects.map((s) => ({ s, courses: s.courses.filter((c) => c.count) })).filter((x) => x.courses.length);
const metas = [
  homeMeta(),
  ...digital.flatMap(({ s, courses }) => [subjectMeta(s), ...(courses.length > 1 ? [compareMeta(s)] : []), ...courses.map((c) => courseMeta(s, c))]),
];
const titleOf = (m: (typeof metas)[number]) => (m.title as { absolute: string }).absolute;

test("course names lead with what teachers search for", () => {
  assert.equal(courseName({ code: null, grade: "4", name: "Mathematics" }), "Grade 4 Mathematics");
  assert.equal(courseName({ code: "ICS4U", grade: "12", name: "Computer Science" }), "ICS4U Grade 12 Computer Science");
  assert.equal(courseName({ code: "ESLAO", grade: null, name: "ESL Level 1" }), "ESLAO ESL Level 1");
  assert.equal(courseName({ code: null, grade: "7", name: "History (effective beginning in the 2026–27 school year)" }), "Grade 7 History");
});

test("a grade read from a course code agrees with the curriculum data", () => {
  for (const { courses } of digital)
    for (const c of courses) {
      const grade = courseName(c).match(/Grade (\d+) /)?.[1];
      if (grade && c.grade) assert.equal(grade, c.grade, c.label);
    }
});

test("every page has its own title, description and canonical URL", () => {
  for (const values of [metas.map(titleOf), metas.map((m) => m.description), metas.map((m) => m.alternates?.canonical)]) {
    const repeated = values.filter((v, i) => values.indexOf(v) !== i);
    assert.deepEqual(repeated, []);
  }
});

test("descriptions fit in a search result", () => {
  assert.deepEqual(metas.map((m) => m.description!).filter((d) => d.length > 160), []);
});

test("the sitemap lists exactly the pages that have metadata", () => {
  assert.deepEqual(sitePaths(subjects).map((p) => `https://searchontariocurriculum.com${p}`).toSorted(), metas.map((m) => m.alternates?.canonical).toSorted());
});
