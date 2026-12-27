"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { courseTitle } from "@/lib/export";
import type { Course } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StrandView } from "./strand-view";

type Option = { slug: string; label: string };
const MIN = 2;
const MAX = 4;

export function CompareView({ subject, subjectTitle, courses }: { subject: string; subjectTitle: string; courses: Option[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const valid = new Set(courses.map((c) => c.slug));
  const fromUrl = (params.get("g") ?? "").split(",").filter((g) => valid.has(g));
  // Default: the requested course plus its neighbours, or the first three.
  let picked = fromUrl.slice(0, MAX);
  if (picked.length < MIN) {
    const at = Math.max(0, courses.findIndex((c) => c.slug === picked[0]));
    const start = Math.max(0, Math.min(at - 1, courses.length - 3));
    picked = courses.slice(start, start + 3).map((c) => c.slug);
  }
  const order = courses.map((c) => c.slug);
  picked.sort((a, b) => order.indexOf(a) - order.indexOf(b));

  const [data, setData] = useState<Record<string, Course | "error">>({});
  const requested = useRef(new Set<string>());
  const key = picked.join(",");
  useEffect(() => {
    for (const slug of key.split(",")) {
      if (requested.current.has(slug)) continue;
      requested.current.add(slug);
      fetch(`/data/courses/${subject}/${slug}.json`)
        .then((r) => (r.ok ? (r.json() as Promise<Course>) : Promise.reject()))
        .then(
          (c) => setData((d) => ({ ...d, [slug]: c })),
          () => setData((d) => ({ ...d, [slug]: "error" })),
        );
    }
  }, [key, subject]);

  const toggle = (slug: string) => {
    const next = picked.includes(slug) ? picked.filter((g) => g !== slug) : [...picked, slug].slice(-MAX);
    if (next.length) router.replace(`${pathname}?g=${next.join(",")}`, { scroll: false });
  };

  const loaded = picked.map((g) => data[g]).filter((c): c is Course => !!c && c !== "error");
  const letters = [...new Set(loaded.flatMap((c) => c.strands.map((s) => s.letter)))].sort();

  return (
    <>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={`Choose up to ${MAX} to compare`}>
        {courses.map((c) => (
          <button
            key={c.slug}
            type="button"
            aria-pressed={picked.includes(c.slug)}
            disabled={picked.length <= MIN && picked.includes(c.slug)}
            onClick={() => toggle(c.slug)}
            className={cn(
              "rounded-full border px-3 py-1 text-sm transition disabled:cursor-not-allowed disabled:opacity-60",
              picked.includes(c.slug) ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>
      {/* No overflow wrapper: it would become the sticky container for the column headers. */}
      <div className="mt-8">
        {/* Phones stack the courses strand by strand, each cell naming its course. */}
        <div
          className="grid grid-cols-1 gap-x-6 md:grid-cols-[repeat(var(--cols),minmax(14rem,1fr))]"
          style={{ "--cols": picked.length } as CSSProperties}
        >
          {picked.map((g) => (
            <h2
              key={g}
              className={cn(
                "z-10 border-b bg-background py-2 font-semibold md:sticky md:top-14",
                data[g] && data[g] !== "error" && "max-md:hidden",
              )}
            >
              {courses.find((c) => c.slug === g)?.label}
              {data[g] === "error" && <span className="ml-2 text-sm font-normal text-destructive">failed to load</span>}
              {!data[g] && <span className="ml-2 text-sm font-normal text-muted-foreground">loading…</span>}
            </h2>
          ))}
          {letters.map((letter) =>
            picked.map((g) => {
              const c = data[g];
              const strand = c && c !== "error" ? c.strands.find((s) => s.letter === letter) : undefined;
              return (
                <div key={`${letter}-${g}`} className="border-b py-6">
                  <p className="mb-2 text-sm font-medium text-muted-foreground md:hidden">{courses.find((x) => x.slug === g)?.label}</p>
                  {strand && c && c !== "error" ? (
                    <StrandView
                      strand={strand}
                      ctx={{ subject, course: g, label: courseTitle({ label: c.label, subjectTitle }), compact: true }}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">No strand {letter}.</p>
                  )}
                </div>
              );
            }),
          )}
        </div>
      </div>
    </>
  );
}
