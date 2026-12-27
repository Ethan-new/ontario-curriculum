import Link from "next/link";
import { SearchButton } from "@/components/search-dialog";
import { index } from "@/lib/curriculum";
import { homeMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata = homeMeta();

const total = index.subjects.reduce((n, s) => n + s.courses.reduce((m, c) => m + c.count, 0), 0);
const ORDER = ["kindergarten", "elementary-language", "elementary-mathematics", "science-technology", "elementary-sshg"];
const rank = (slug: string) => (ORDER.indexOf(slug) + 1 || ORDER.length + 1);
const elementary = index.subjects.filter((s) => s.level === "elementary").toSorted((a, b) => rank(a.slug) - rank(b.slug));
const secondary = index.subjects.filter((s) => s.level === "secondary");
const GRADES = ["Kindergarten", "1", "2", "3", "4", "5", "6", "7", "8"];
const short = (name: string) => name.replace(/\s*\(.*\)$/, "").replace(/ Program$/, "");

const rowCls = "grid gap-x-6 gap-y-1 border-t py-3 sm:grid-cols-[13rem_1fr]";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4">
      <section className="py-10 sm:py-14">
        <h1 className="text-3xl font-semibold tracking-tight">Ontario curriculum expectations</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          All {total.toLocaleString("en-CA")} digital expectations from the official curriculum, Kindergarten to Grade 12. Pick a grade
          or course below, or search everything at once.
        </p>
        <div className="mt-6 max-w-2xl">
          <SearchButton />
        </div>
      </section>

      <section aria-labelledby="elementary">
        <h2 id="elementary" className="mb-2 text-lg font-semibold">
          Elementary
        </h2>
        {GRADES.map((g) => {
          const courses = elementary.flatMap((s) => s.courses.filter((c) => c.count && c.grade === g).map((c) => ({ s, c })));
          return (
            <div key={g} className={rowCls}>
              <span className="font-medium">{g === "Kindergarten" ? g : `Grade ${g}`}</span>
              <ul className="flex flex-wrap gap-x-5 gap-y-1">
                {courses.map(({ s, c }) => (
                  <li key={`${s.slug}/${c.slug}`}>
                    {/* No prefetch: this page links to every course, so it would download the whole site. */}
                    <Link href={`/${s.slug}/${c.slug}`} prefetch={false} className="text-primary hover:underline">
                      {short(c.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
        {elementary
          .filter((s) => !s.courses.some((c) => c.count))
          .map((s) => (
            <p key={s.slug} className="border-t py-3 text-sm text-muted-foreground">
              {s.title} is only published as a PDF:{" "}
              <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                official page ↗
              </a>
            </p>
          ))}
      </section>

      <section aria-labelledby="secondary" className="mt-12">
        <h2 id="secondary" className="mb-2 text-lg font-semibold">
          Secondary
        </h2>
        {secondary.map((s) => {
          const digital = s.courses.filter((c) => c.count);
          const pdf = s.courses.length - digital.length;
          return (
            <div key={s.slug} className={rowCls}>
              <Link href={`/${s.slug}`} className="font-medium hover:underline">
                {s.title}
              </Link>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-sm">
                {digital.map((c) => (
                  <li key={c.slug}>
                    <Link
                      href={`/${s.slug}/${c.slug}`}
                      prefetch={false}
                      title={c.name}
                      className={cn("text-primary hover:underline", !c.code && "font-sans")}
                    >
                      {c.code ?? short(c.name)}
                    </Link>
                  </li>
                ))}
                {pdf > 0 && (
                  <li className="font-sans text-muted-foreground">
                    <Link href={`/${s.slug}`} className="hover:underline">
                      +{pdf} PDF only
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </section>
    </main>
  );
}
