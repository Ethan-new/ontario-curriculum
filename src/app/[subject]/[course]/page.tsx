import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/page-skeleton";
import { Suspense } from "react";
import { ArrowUpRight, Columns3 } from "lucide-react";
import { CourseKeys } from "@/components/expectation-controls";
import { StrandView } from "@/components/strand-view";
import { buttonVariants } from "@/components/ui/button";
import { courseTitle } from "@/lib/export";
import { getCourse, getSubject, index } from "@/lib/curriculum";
import { cn } from "@/lib/utils";

export const generateStaticParams = () =>
  index.subjects.flatMap((s) => s.courses.filter((c) => c.count).map((c) => ({ subject: s.slug, course: c.slug })));

export async function generateMetadata({ params }: PageProps<"/[subject]/[course]">): Promise<Metadata> {
  const { subject, course } = await params;
  const c = await getCourse(subject, course);
  if (!c) return {};
  const title = courseTitle(c);
  return {
    title,
    description: `All ${c.count} ${title} curriculum expectations (Ontario), searchable and ready to copy into a lesson plan.`,
  };
}

export default function CoursePage({ params }: PageProps<"/[subject]/[course]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/[subject]/[course]">, "params">) {
  const { subject, course } = await params;
  const c = await getCourse(subject, course);
  if (!c) notFound();
  const s = getSubject(subject)!;
  const ctx = { subject, course, label: courseTitle(c) };
  // Elementary: the same program in other grades. Secondary: every course in the subject.
  const siblings = s.courses
    .filter((x) => x.count && (s.level === "secondary" || x.name === c.name))
    .toSorted((a, b) => (Number(a.grade) || 99) - (Number(b.grade) || 99));
  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <CourseKeys />
      <nav className="text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href={`/${subject}`} className="hover:underline">
          {s.title}
        </Link>
      </nav>
      <div className="mt-2 flex flex-wrap items-end gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{c.code ? `${c.code} · ${c.name}` : c.label}</h1>
          <p className="mt-1 text-muted-foreground">
            {s.title} · {s.level}
            {s.year && ` · ${s.year} curriculum`} · {c.count} expectations
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          {s.courses.filter((x) => x.count).length > 1 && (
            <Link href={`/${subject}/compare?g=${course}`} className={buttonVariants({ variant: "outline" })}>
              <Columns3 /> Compare
            </Link>
          )}
          <a href={c.sourceUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline" })}>
            Official <ArrowUpRight />
          </a>
        </div>
      </div>
      {siblings.length > 1 && (
        <nav aria-label={s.level === "elementary" ? "Grades" : "Courses"} className="mt-5 flex gap-1 overflow-x-auto border-b pb-3">
          {siblings.map((x) => (
            <Link
              key={x.slug}
              href={`/${subject}/${x.slug}`}
              aria-current={x.slug === course ? "page" : undefined}
              className={cn(
                "shrink-0 rounded-md px-2.5 py-1 text-sm hover:bg-muted",
                s.level === "secondary" && "font-mono",
                x.slug === course && "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {s.level === "secondary" ? (x.code ?? x.name) : x.grade && /^\d+$/.test(x.grade) ? `Grade ${x.grade}` : x.label}
            </Link>
          ))}
        </nav>
      )}
      <div className="mt-8 grid gap-8 lg:grid-cols-[14rem_1fr]">
        <aside className="min-w-0 lg:sticky lg:top-20 lg:h-fit">
          <nav aria-label="Strands" className="flex gap-1 overflow-x-auto lg:flex-col">
            {c.strands.map((st) => (
              <a
                key={st.letter}
                href={`#strand-${st.letter}`}
                className="flex shrink-0 gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
              >
                <span className="font-semibold text-primary">{st.letter}</span>
                <span className="lg:line-clamp-2">{st.title}</span>
              </a>
            ))}
          </nav>
          <p className="mt-4 hidden text-xs text-muted-foreground lg:block">
            <kbd className="rounded border px-1 font-mono">j</kbd>/<kbd className="rounded border px-1 font-mono">k</kbd> move ·{" "}
            <kbd className="rounded border px-1 font-mono">x</kbd> select · <kbd className="rounded border px-1 font-mono">c</kbd> copy link
          </p>
        </aside>
        <div className="min-w-0 space-y-12">
          {c.strands.map((st) => (
            <StrandView key={st.letter} strand={st} ctx={ctx} />
          ))}
        </div>
      </div>
    </main>
  );
}
