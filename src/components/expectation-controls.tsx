"use client";
import { useEffect, useState } from "react";
import { Check, Link2 } from "lucide-react";
import type { Picked } from "@/lib/export";
import { selection, useSelection } from "@/lib/selection";

export function PickBox({ item }: { item: Picked }) {
  const on = useSelection().some((p) => p.id === item.id);
  return (
    <input
      type="checkbox"
      checked={on}
      onChange={() => selection.toggle(item)}
      aria-label={`Select ${item.code}`}
      data-pick
      className="mt-1 size-4 shrink-0 cursor-pointer accent-emerald-600"
    />
  );
}

export function CopyLink({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      data-copy
      aria-label={`Copy link to ${code}`}
      title="Copy link"
      onClick={async () => {
        await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${code}`);
        history.replaceState(history.state, "", `#${code}`);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
      className="rounded p-1 text-muted-foreground opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-muted focus-visible:opacity-100"
    >
      {done ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
    </button>
  );
}

/**
 * j/k move between expectations, x toggles, c copies the link.
 * Also marks the #hash target on client navigation, where CSS :target does not update.
 */
export function CourseKeys() {
  useEffect(() => {
    const rows = () => [...document.querySelectorAll<HTMLElement>("[data-exp]")];
    const mark = () => {
      document.querySelectorAll("[data-hit]").forEach((el) => el.removeAttribute("data-hit"));
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id && document.getElementById(id);
      if (el) {
        el.setAttribute("data-hit", "");
        el.scrollIntoView({ block: "start" });
      }
    };
    mark();
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("input:not([data-pick]), textarea, [contenteditable], [role=dialog]")) return;
      const all = rows();
      // Start from the focused row, else the linked (#hash) row.
      const cur =
        document.activeElement?.closest<HTMLElement>("[data-exp]") ??
        document.querySelector<HTMLElement>("[data-exp][data-hit], [data-exp]:target");
      const i = cur ? all.indexOf(cur) : -1;
      if (e.key === "j" || e.key === "k") {
        const next = all[e.key === "j" ? Math.min(i + 1, all.length - 1) : Math.max(i - 1, 0)];
        next?.focus();
        next?.scrollIntoView({ block: "nearest" });
      } else if (e.key === "x" && cur) cur.querySelector<HTMLInputElement>("[data-pick]")?.click();
      else if (e.key === "c" && cur) cur.querySelector<HTMLButtonElement>("[data-copy]")?.click();
      else return;
      e.preventDefault();
    };
    window.addEventListener("hashchange", mark);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("hashchange", mark);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return null;
}
