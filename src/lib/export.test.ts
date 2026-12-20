import { test } from "node:test";
import assert from "node:assert/strict";
import { toCsv, toHtml, toPlain, type Picked } from "./export.ts";

const items: Picked[] = [
  { id: "m/g4#B1.1", code: "B1.1", text: "read, represent numbers", course: "Grade 4 · Mathematics" },
  { id: "s/snc1w#A1", code: "A1", text: 'use "inquiry" <skills>', course: "SNC1W Science" },
  { id: "m/g4#B1.2", code: "B1.2", text: "compare", course: "Grade 4 · Mathematics" },
];

test("plain text groups by course", () => {
  assert.equal(
    toPlain(items),
    "Grade 4 · Mathematics\nB1.1 – read, represent numbers\nB1.2 – compare\n\nSNC1W Science\nA1 – use \"inquiry\" <skills>",
  );
});

test("html escapes text and links each code", () => {
  const html = toHtml(items, "https://x.ca");
  assert.match(html, /<a href="https:\/\/x.ca\/m\/g4#B1.1">B1.1<\/a>/);
  assert.match(html, /use &quot;inquiry&quot; &lt;skills&gt;/);
  assert.equal(html.match(/<table/g)?.length, 2);
});

test("csv quotes commas and quotes", () => {
  const lines = toCsv(items, "https://x.ca").split("\n");
  assert.equal(lines[0], "Course,Code,Expectation,Link");
  assert.equal(lines[1], 'Grade 4 · Mathematics,B1.1,"read, represent numbers",https://x.ca/m/g4#B1.1');
  assert.equal(lines[2], 'SNC1W Science,A1,"use ""inquiry"" <skills>",https://x.ca/s/snc1w#A1');
});
