import { test } from "node:test";
import assert from "node:assert/strict";
import { build, cleanHtml, parseCode, toText, type Raw, type RawItem } from "./normalize.mts";

const item = (type: string, codename: string, elements: Record<string, unknown>): RawItem => ({
  system: { type, codename, name: codename },
  elements: Object.fromEntries(Object.entries(elements).map(([k, value]) => [k, { type: "x", value }])),
});

const raw: Raw = Object.fromEntries(
  [
    item("ui___curriculum_view", "v", {
      url_slug: "elementary-mathematics",
      title: "Mathematics",
      year: 2020,
      l1___curriculum: ["l1"],
      site___curriculum_select__elem__sec____curriculum: [{ name: "Elementary", codename: "elementary" }],
    }),
    item("l1___curriculum", "l1", { specific_courses: ["g4", "pdf"] }),
    item("l2___course", "g4", { name: "Mathematics", course_slug: "g4-math", site___grade: [{ name: "4" }], sections: ["coll"] }),
    item("l2___course", "pdf", { name: "Old", course_slug: "old-pdf", sections: [] }),
    item("ui___content_collection", "coll", { sections: ["sB", "sEmpty"] }),
    item("l3___strand", "sB", { title_index: "B", title: "Number", overall_expectations: ["o1"] }),
    item("l3___strand", "sEmpty", { title_index: "Z", title: "Empty", overall_expectations: [] }),
    item("l4___overall_expectation", "o1", { title_index: "B1", content: "<p>number sense</p>", specific_expectations: ["s1", "s2", "blank"] }),
    item("l5___specific_expectation", "s1", {
      title_index: "B1.1",
      title: "Whole Numbers",
      content: '<p>read <a data-item-id="x" href="">whole numbers</a> to 10&nbsp;000</p><object data-x="1"></object>',
    }),
    item("l5___specific_expectation", "s2", { title_index: "B1.1", content: "<p>duplicate code</p>" }),
    item("l5___specific_expectation", "blank", { title_index: "B1.3", content: "<p><br></p>" }),
  ].map((i) => [i.system.codename, i]),
);

test("parseCode", () => {
  assert.deepEqual(parseCode("B1.2"), { strand: "B", overall: 1, specific: 2 });
  assert.deepEqual(parseCode("C3"), { strand: "C", overall: 3, specific: null });
  assert.equal(parseCode("OE"), null);
});

test("cleanHtml strips attributes, links and embeds", () => {
  assert.equal(
    cleanHtml('<p class="x" onclick="evil()">a <a href="javascript:1">b</a> <img src=x onerror=1><script>bad()</script></p>'),
    "<p>a b </p>",
  );
  // Nested tags must not reassemble into a live element after stripping.
  assert.equal(cleanHtml("<p><<b>img src=x onerror=alert(1)></p>"), "<p>&lt;img src=x onerror=alert(1)&gt;</p>");
  assert.equal(cleanHtml("<p>a</p>\u0000p\u0001"), "<p>a</p>p");
  assert.equal(toText("<p>10&nbsp;000 &amp; x&#8217;s</p><ul><li>a</li><li>b</li></ul>"), "10 000 & x’s a b");
});

test("build walks view → course → collection → strand → expectations", () => {
  const { index, courses, search } = build(raw, "2026-01-01");
  assert.equal(index.subjects.length, 1);
  const [subject] = index.subjects;
  assert.deepEqual(subject.courses.map((c) => [c.slug, c.count]), [["g4-math", 3], ["old-pdf", 0]]);
  assert.equal(courses.length, 1, "PDF-only course gets no page data");
  const [course] = courses;
  assert.deepEqual(course.strands.map((s) => s.letter), ["B"], "empty strands are dropped");
  const specifics = course.strands[0].overall[0].specifics;
  assert.equal(specifics[0].text, "read whole numbers to 10 000");
  const codes = search.rows.map((r) => r[1]);
  assert.deepEqual(search.courses, [["elementary-mathematics/g4-math", "Grade 4 · Mathematics", "4"]]);
  assert.deepEqual(codes, ["B1", "B1.1", "B1.1-2"], "codes stay unique within a course, blanks are dropped");
  assert.deepEqual(search.pdfOnly, [["elementary-mathematics", "Old", null, "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics"]]);
});
