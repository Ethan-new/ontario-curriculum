// Snapshot the Ontario curriculum from the public DCP content API into src/data/.
// Usage: node scripts/snapshot.mts [--refresh]   (raw API pages are cached in .cache/dcp/)
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { build, type Raw, type RawItem } from "./normalize.mts";

const API = "https://ws.api.dcp.edu.gov.on.ca/content/api/items";
const TYPES = [
  "ui___curriculum_view",
  "l1___curriculum",
  "l2___course",
  "ui___content_collection",
  "l3___strand",
  "l4___overall_expectation",
  "l5___specific_expectation",
];
const CACHE = ".cache/dcp";
const refresh = process.argv.includes("--refresh");

async function fetchType(type: string): Promise<RawItem[]> {
  const file = `${CACHE}/${type}.json`;
  if (!refresh) {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch {}
  }
  const items: RawItem[] = [];
  for (let skip = 0; ; skip += 2000) {
    const res = await fetch(`${API}?system.type=${type}&language=en-CA&depth=0&limit=2000&skip=${skip}`);
    if (!res.ok) throw new Error(`${type} skip=${skip}: HTTP ${res.status}`);
    const page = (await res.json()) as { items: RawItem[] };
    items.push(...page.items);
    if (page.items.length < 2000) break;
  }
  await mkdir(CACHE, { recursive: true });
  await writeFile(file, JSON.stringify(items));
  console.log(`fetched ${type}: ${items.length}`);
  return items;
}

const raw: Raw = {};
for (const t of TYPES) for (const it of await fetchType(t)) raw[it.system.codename] = it;

const { index, courses, search } = build(raw, new Date().toISOString().slice(0, 10));

// Course + search JSON live in public/ so client views (compare, search) can fetch them too.
await rm("public/data", { recursive: true, force: true });
for (const c of courses) {
  await mkdir(`public/data/courses/${c.subject}`, { recursive: true });
  await writeFile(`public/data/courses/${c.subject}/${c.slug}.json`, JSON.stringify(c));
}
await writeFile("public/data/search.json", JSON.stringify(search));
await mkdir("src/data", { recursive: true });
await writeFile("src/data/index.json", JSON.stringify(index, null, 1));

const pdfOnly = index.subjects.flatMap((s) => s.courses).filter((c) => !c.count).length;
console.log(`${index.subjects.length} subjects, ${courses.length} digital courses (${pdfOnly} PDF-only), ${search.rows.length} expectations`);
