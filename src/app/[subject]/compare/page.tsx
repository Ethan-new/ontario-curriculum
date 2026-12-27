import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CompareView } from "@/components/compare-view";
import { getSubject, index } from "@/lib/curriculum";
import { compareMeta } from "@/lib/seo";

export const generateStaticParams = () =>
  index.subjects.filter((s) => s.courses.filter((c) => c.count).length > 1).map((s) => ({ subject: s.slug }));

// Every valid page is prerendered, so anything else is a real 404.
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/[subject]/compare">): Promise<Metadata> {
  const s = getSubject((await params).subject);
  return s ? compareMeta(s) : {};
}

export default async function ComparePage({ params }: PageProps<"/[subject]/compare">) {
  const s = getSubject((await params).subject);
  const courses = s?.courses.filter((c) => c.count).map((c) => ({ slug: c.slug, label: c.code ?? c.label })) ?? [];
  if (!s || courses.length < 2) notFound();
  return (
    <main className="mx-auto max-w-[96rem] px-4 py-10">
      <nav className="text-sm text-muted-foreground">
        <Link href="/" className="hover:underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href={`/${s.slug}`} className="hover:underline">
          {s.title}
        </Link>
      </nav>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Compare {s.title}</h1>
      <p className="mt-1 text-muted-foreground">Strands line up across columns so you can see how expectations build year over year.</p>
      <Suspense fallback={<p className="mt-8 text-muted-foreground">Loading…</p>}>
        <CompareView subject={s.slug} subjectTitle={s.title} courses={courses} />
      </Suspense>
    </main>
  );
}
