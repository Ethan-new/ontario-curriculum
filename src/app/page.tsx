import Link from "next/link";
import { SearchButton } from "@/components/search-dialog";
import { index } from "@/lib/curriculum";
import type { Level } from "@/lib/types";

const total = index.subjects.reduce((n, s) => n + s.courses.reduce((m, c) => m + c.count, 0), 0);

function SubjectList({ level }: { level: Level }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">{level}</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {index.subjects
          .filter((s) => s.level === level)
          .map((s) => {
            const digital = s.courses.filter((c) => c.count);
            const grades = digital.map((c) => Number(c.grade)).filter(Boolean);
            let span = `${digital.length} ${digital.length === 1 ? "course" : "courses"}`;
            if (!digital.length) span = "PDF only";
            else if (level === "elementary" && grades.length === digital.length)
              span = `Grades ${Math.min(...grades)}–${Math.max(...grades)}`;
            return (
              <li key={s.slug}>
                <Link
                  href={`/${s.slug}`}
                  className="flex h-full flex-col rounded-lg border p-3 transition hover:border-emerald-600/50 hover:bg-muted/40"
                >
                  <span className="font-medium">{s.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {span}
                    {digital.length > 0 && digital.length < s.courses.length && ` · ${s.courses.length - digital.length} PDF-only`}
                    {s.year && ` · ${s.year}`}
                  </span>
                </Link>
              </li>
            );
          })}
      </ul>
    </section>
  );
}

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="mx-auto max-w-2xl py-16 text-center sm:py-24">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Every Ontario expectation, <span className="text-emerald-600">one keystroke away.</span>
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Search {total.toLocaleString("en-CA")} expectations across K–12. Tick the ones you need and paste them straight into your
          lesson plan.
        </p>
        <div className="mt-8">
          <SearchButton />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Press <kbd className="rounded border px-1 font-mono">/</kbd> anywhere to search · <kbd className="rounded border px-1 font-mono">j</kbd>{" "}
          <kbd className="rounded border px-1 font-mono">k</kbd> to move and <kbd className="rounded border px-1 font-mono">x</kbd> to select on a course page
        </p>
      </section>
      <div className="grid gap-10 lg:grid-cols-2">
        <SubjectList level="elementary" />
        <SubjectList level="secondary" />
      </div>
    </main>
  );
}
