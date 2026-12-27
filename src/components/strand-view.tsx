import Link from "next/link";
import { idOf } from "@/lib/export";
import type { Expectation, Strand } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CopyLink, PickBox } from "./expectation-controls";

type Ctx = { subject: string; course: string; label: string; compact?: boolean };

function Row({ e, ctx, overall }: { e: Expectation; ctx: Ctx; overall?: boolean }) {
  const linkCls = "pt-[0.2rem] font-mono text-xs font-semibold text-primary hover:underline";
  const text = e.title ? `${e.title}: ${e.text}` : e.text;
  return (
    <div
      // Anchors only on the course page; compare shows several courses at once.
      id={ctx.compact ? undefined : e.code}
      data-exp
      tabIndex={-1}
      className={cn(
        "group grid scroll-mt-20 grid-cols-[auto_3rem_1fr_auto] gap-x-3 rounded-md px-2 py-1.5 outline-none focus:ring-2 focus:ring-ring/40",
        "target:bg-amber-100/70 data-hit:bg-amber-100/70 dark:target:bg-amber-400/15 dark:data-hit:bg-amber-400/15",
        "has-checked:bg-primary/5",
      )}
    >
      <PickBox item={{ id: idOf(ctx.subject, ctx.course, e.code), code: e.code, text, course: ctx.label }} />
      {ctx.compact ? (
        <Link href={`/${ctx.subject}/${ctx.course}#${e.code}`} className={linkCls}>
          {e.code}
        </Link>
      ) : (
        // Same page: a native hash change moves the :target highlight, <Link> does not.
        <a href={`#${e.code}`} className={linkCls}>
          {e.code}
        </a>
      )}
      <div className="min-w-0">
        {overall && e.title && <div className="font-semibold">{e.title}</div>}
        {/* html is allowlist-sanitized at snapshot time (scripts/normalize.mts cleanHtml) */}
        <div
          className={cn("expectation leading-relaxed", ctx.compact ? "text-sm" : "text-[0.94rem]", overall && "font-medium")}
          dangerouslySetInnerHTML={{ __html: e.html }}
        />
      </div>
      {ctx.compact ? <span /> : <CopyLink code={e.code} />}
    </div>
  );
}

export function StrandView({ strand, ctx }: { strand: Strand; ctx: Ctx }) {
  return (
    <section id={ctx.compact ? undefined : `strand-${strand.letter}`} className="scroll-mt-20">
      <h2 className={cn("mb-3 border-b pb-2 font-semibold tracking-tight", ctx.compact ? "text-base" : "text-xl")}>
        <span className="mr-2 text-primary">{strand.letter}</span>
        {strand.title}
      </h2>
      <h3 className="mb-1 text-sm font-semibold text-muted-foreground">Overall expectations</h3>
      <div className="space-y-1">
        {strand.overall.map((o) => (
          <Row key={o.code} e={o} ctx={ctx} overall />
        ))}
      </div>
      {strand.overall.some((o) => o.specifics.length) && (
        <h3 className="mt-8 mb-1 text-sm font-semibold text-muted-foreground">Specific expectations</h3>
      )}
      <div className="space-y-6">
        {strand.overall
          .filter((o) => o.specifics.length)
          .map((o) => (
            <div key={o.code}>
              <h4 className="px-2 font-semibold">
                <span className="mr-2 font-mono text-sm text-primary">{o.code}</span>
                {o.title}
              </h4>
              <div className="mt-1 ml-[1.1rem] border-l pl-2">
                {o.specifics.map((s, i) => (
                  <div key={s.code}>
                    {s.title && s.title !== o.specifics[i - 1]?.title && (
                      <h5 className={cn("mb-0.5 ml-9 text-sm font-semibold text-muted-foreground", i ? "mt-4" : "mt-2")}>{s.title}</h5>
                    )}
                    <Row e={s} ctx={ctx} />
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
