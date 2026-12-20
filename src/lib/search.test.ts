import { test } from "node:test";
import assert from "node:assert/strict";
import { prepare, search } from "./search.ts";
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

test("course words narrow results (code or subject)", () => {
  assert.deepEqual(codes("snc1w"), ["snc1w#B1.1"]);
  assert.deepEqual(codes("science cell"), ["snc1w#B1.1"]);
});
