import Link from "next/link";
import { idOf } from "@/lib/export";
import type { Expectation, Strand } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CopyLink, PickBox } from "./expectation-controls";

type Ctx = { subject: string; course: string; label: string; compact?: boolean };

function Row({ e, ctx, overall }: { e: Expectation; ctx: Ctx; overall?: boolean }) {
  const href = `/${ctx.subject}/${ctx.course}#${e.code}`;
  const text = e.title ? `${e.title}: ${e.text}` : e.text;
  return (
    <div
      // Anchors only on the course page; compare shows several courses at once.
      id={ctx.compact ? undefined : e.code}
      data-exp
      tabIndex={-1}
      className={cn(
        "group flex scroll-mt-20 gap-3 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-600/40",
        "target:bg-amber-100/70 data-hit:bg-amber-100/70 dark:target:bg-amber-400/15 dark:data-hit:bg-amber-400/15",
        overall && "bg-muted/50",
      )}
    >
      <PickBox item={{ id: idOf(ctx.subject, ctx.course, e.code), code: e.code, text, course: ctx.label }} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Link
            href={href}
            className={cn(
              "font-mono text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400",
              overall && "text-sm",
            )}
          >
            {e.code}
          </Link>
          {e.title && <span className={cn("text-sm font-medium", overall && "font-semibold")}>{e.title}</span>}
          {!ctx.compact && <CopyLink code={e.code} />}
        </div>
        {/* html is allowlist-sanitized at snapshot time (scripts/normalize.mts cleanHtml) */}
        <div
          className={cn("expectation mt-0.5 text-[0.94rem] leading-relaxed", ctx.compact && "text-sm", overall && "font-medium")}
          dangerouslySetInnerHTML={{ __html: e.html }}
        />
      </div>
    </div>
  );
}

export function StrandView({ strand, ctx }: { strand: Strand; ctx: Ctx }) {
  return (
    <section id={ctx.compact ? undefined : `strand-${strand.letter}`} className="scroll-mt-20">
      <h2 className={cn("mb-3 font-semibold tracking-tight", ctx.compact ? "text-base" : "text-xl")}>
        <span className="mr-2 text-emerald-600">{strand.letter}</span>
        {strand.title}
      </h2>
      <div className="space-y-4">
        {strand.overall.map((o) => (
          <div key={o.code} className="space-y-1">
            <Row e={o} ctx={ctx} overall />
            {o.specifics.length > 0 && (
              <div className="ml-4 space-y-0.5 border-l pl-2">
                {o.specifics.map((s) => (
                  <Row key={s.code} e={s} ctx={ctx} />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
