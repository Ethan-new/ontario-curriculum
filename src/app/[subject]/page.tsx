import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/page-skeleton";
import { Suspense } from "react";
import { ArrowUpRight, Columns3 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getSubject, index } from "@/lib/curriculum";
import type { CourseRef } from "@/lib/types";

export const generateStaticParams = () => index.subjects.map((s) => ({ subject: s.slug }));

export async function generateMetadata({ params }: PageProps<"/[subject]">): Promise<Metadata> {
  const s = getSubject((await params).subject);
  return s ? { title: `${s.title} (${s.level})`, description: `All ${s.title} expectations, ${s.level} Ontario curriculum.` } : {};
}

function CourseCard({ subject, c }: { subject: string; c: CourseRef }) {
  const body = (
    <>
      <span className="font-medium">{c.code ?? (c.grade && /^\d+$/.test(c.grade) ? `Grade ${c.grade}` : c.grade ?? c.name)}</span>
      <span className="line-clamp-2 text-sm text-muted-foreground">{c.code || c.grade ? c.name : ""}</span>
      <span className="mt-auto pt-2 text-xs text-muted-foreground">
        {c.count ? `${c.count} expectations` : <>PDF only <ArrowUpRight className="inline size-3" /></>}
      </span>
    </>
  );
  const cls = "flex h-full flex-col rounded-lg border p-3 transition hover:border-emerald-600/50 hover:bg-muted/40";
  return c.count ? (
    <Link href={`/${subject}/${c.slug}`} className={cls}>
      {body}
    </Link>
  ) : (
    <a href={c.sourceUrl} target="_blank" rel="noreferrer" className={`${cls} opacity-70`}>
      {body}
    </a>
  );
}

export default function SubjectPage({ params }: PageProps<"/[subject]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/[subject]">, "params">) {
  const s = getSubject((await params).subject);
  if (!s) notFound();
  const digital = s.courses.filter((c) => c.count);
  const byGrade = Map.groupBy(s.courses, (c) => (s.level === "secondary" && c.grade ? `Grade ${c.grade}` : ""));
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <nav className="text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        / {s.level}
      </nav>
      <div className="mt-2 flex flex-wrap items-end gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{s.title}</h1>
        <span className="pb-1 text-muted-foreground">
          {s.level}
          {s.year && ` · ${s.year}`}
        </span>
        <div className="ml-auto flex gap-2">
          {digital.length > 1 && (
            <Link href={`/${s.slug}/compare`} className={buttonVariants({ variant: "default" })}>
              <Columns3 /> Compare {s.level === "elementary" ? "grades" : "courses"}
            </Link>
          )}
          <a href={s.sourceUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
            Official page <ArrowUpRight />
          </a>
        </div>
      </div>
      <div className="mt-8 space-y-8">
        {[...byGrade].map(([grade, courses]) => (
          <section key={grade}>
            {grade && <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">{grade}</h2>}
            <ul className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {courses.map((c) => (
                <li key={c.slug}>
                  <CourseCard subject={s.slug} c={c} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
