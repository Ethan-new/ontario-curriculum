import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare, search, searchPdfOnly } from "./search.ts";
import type { SearchIndex } from "./types.ts";

const idx: SearchIndex = {
  courses: [
    ["elementary-mathematics/g3-math", "Grade 3 · Mathematics", "3"],
    ["elementary-mathematics/g4-math", "Grade 4 · Mathematics", "4"],
    ["secondary-science/snc1w", "SNC1W Science", "9"],
  ],
  rows: [
    [0, "B2.1", "Fractions: use drawings to represent fractions"],
    [1, "B1.1", "Whole Numbers: read and represent whole numbers"],
    [1, "B1.6", "Fractions: use drawings to represent and solve fair-share problems"],
    [1, "B2.1", "Properties: use the properties of operations"],
    [2, "B1.1", "Genetics: describe cell division"],
  ],
  pdfOnly: [
    ["secondary-mathematics", "MCV4U Calculus and Vectors", "12", "https://x.ca/mcv4u"],
    ["secondary-mathematics", "MBF3C Foundations for College Mathematics", "11", "https://x.ca/mbf3c"],
  ],
};
const p = prepare(idx);
const codes = (q: string) => search(p, q).map((h) => `${h.key.split("/")[1]}#${h.code}`);

test("every token must match by word prefix", () => {
  assert.deepEqual(codes("fract draw"), ["g3-math#B2.1", "g4-math#B1.6"]);
  assert.deepEqual(codes("zebra"), []);
  assert.deepEqual(codes("   "), []);
});

test("grade filter: gr4 / grade 4 / g9 match the course grade", () => {
  assert.deepEqual(codes("gr4 fractions"), ["g4-math#B1.6"]);
  assert.deepEqual(codes("grade 3 fractions"), ["g3-math#B2.1"]);
  assert.deepEqual(codes("g9 cell"), ["snc1w#B1.1"]);
});

test("exact expectation code ranks first", () => {
  assert.deepEqual(codes("b2.1").slice(0, 2), ["g3-math#B2.1", "g4-math#B2.1"]);
  assert.equal(codes("gr4 b2.1")[0], "g4-math#B2.1");
});

test("dots around a word are punctuation, dots inside a code are not", () => {
  assert.deepEqual(codes("fractions."), codes("fractions"));
  assert.deepEqual(codes("gr4 (B2.1.)"), ["g4-math#B2.1"]);
  assert.deepEqual(codes("...genetics"), ["snc1w#B1.1"]);
  assert.deepEqual(codes("..."), []);
});

test("PDF-only courses are found by code or name, within the grade and subject filters", () => {
  const labels = (q: string, f?: { grades: string[]; subjects: string[] }) => searchPdfOnly(p, q, f).map((c) => c.label.slice(0, 5));
  assert.deepEqual(labels("MCV4U"), ["MCV4U"]);
  assert.deepEqual(labels("gr11 math"), ["MBF3C"]);
  assert.deepEqual(labels("gr11"), []);
  assert.deepEqual(labels("calculus", { grades: ["9"], subjects: [] }), []);
  assert.deepEqual(labels("calculus", { grades: [], subjects: ["secondary-science"] }), []);
});

test("course words narrow results (code or subject)", () => {
  assert.deepEqual(codes("snc1w"), ["snc1w#B1.1"]);
  assert.deepEqual(codes("science cell"), ["snc1w#B1.1"]);
});

test("French as a Second Language ranks after Language unless the query names French", () => {
  const p2 = prepare({
    courses: [
      ["elementary-fsl/immersion-g4", "Grade 4 · French Immersion Program", "4"],
      ["elementary-language/grade-4", "Grade 4 · Language", "4"],
    ],
    rows: [
      [0, "B1.1", "Reading: read a variety of texts"],
      [1, "C1.1", "Reading: read a variety of texts"],
    ],
    pdfOnly: [],
  });
  const keys = (q: string) => search(p2, q).map((h) => h.key.split("/")[0]);
  assert.deepEqual(keys("gr4 reading"), ["elementary-language", "elementary-fsl"]);
  assert.deepEqual(keys("immersion reading"), ["elementary-fsl"]);
  assert.deepEqual(keys("french reading")[0], "elementary-fsl");
});

test("a grade filter does not match level numbers in course names", () => {
  const p3 = prepare({
    courses: [
      ["sec-esl-eld/esldo", "ESLDO English as a Second Language ESL Level 4", null],
      ["elementary-language/grade-4", "Grade 4 · Language", "4"],
    ],
    rows: [
      [0, "B1.1", "Reading: read texts"],
      [1, "C1.1", "Reading: read texts"],
    ],
    pdfOnly: [],
  });
  assert.deepEqual(search(p3, "gr4 reading").map((h) => h.key), ["elementary-language/grade-4"]);
});

test("overall expectations rank before specifics", () => {
  const p4 = prepare({
    courses: [["elementary-mathematics/g4-math", "Grade 4 · Mathematics", "4"]],
    rows: [
      [0, "B1", "Number Sense: demonstrate an understanding of numbers"],
      [0, "B1.1", "Whole Numbers: read and represent whole numbers"],
      [0, "B2", "Operations: use knowledge of numbers and operations"],
      [0, "B2.1", "Properties: use numbers and the properties of operations"],
    ],
    pdfOnly: [],
  });
  assert.deepEqual(search(p4, "gr4 numbers").map((h) => h.code), ["B1", "B2", "B1.1", "B2.1"]);
  assert.deepEqual(search(p4, "b2.1").map((h) => h.code), ["B2.1"]);
});

test("grade and subject filters narrow results and combine with typed grades", () => {
  const f = (grades: string[], subjects: string[]) => ({ grades, subjects });
  assert.deepEqual(
    search(p, "fractions", f(["3"], [])).map((h) => h.code),
    ["B2.1"],
  );
  assert.deepEqual(search(p, "b1.1", f([], ["secondary-science"])).map((h) => h.key), ["secondary-science/snc1w"]);
  assert.deepEqual(search(p, "b1.1", f(["9", "4"], ["elementary-mathematics"])).map((h) => h.key), ["elementary-mathematics/g4-math"]);
  assert.deepEqual(search(p, "gr3 b1.1", f(["4"], [])), []);
});

test("a course without a grade (ESL levels) counts as every secondary grade", () => {
  const esl = prepare({ courses: [["sec-esl-eld/eslao", "ESLAO ESL Level 1", null]], rows: [[0, "A1", "Listening: vocabulary"]], pdfOnly: [] });
  assert.equal(search(esl, "vocabulary", { grades: ["9"], subjects: [] }).length, 1);
  assert.equal(search(esl, "gr11 vocabulary").length, 1);
  assert.equal(search(esl, "vocabulary", { grades: ["4"], subjects: [] }).length, 0);
});
