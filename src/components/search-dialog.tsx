"use client";
import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { prepare, search, type Hit } from "@/lib/search";
import { selection, useSelection } from "@/lib/selection";
import type { SearchIndex } from "@/lib/types";
import { cn } from "@/lib/utils";

const OPEN = "oc:search-open";
let loading: Promise<ReturnType<typeof prepare>> | null = null;
export const loadSearch = () =>
  (loading ??= fetch("/data/search.json")
    .then((r) => {
      if (!r.ok) throw new Error(`search index: HTTP ${r.status}`);
      return r.json() as Promise<SearchIndex>;
    })
    .then(prepare)
    .catch((e) => {
      loading = null; // allow retry on next open
      throw e;
    }));

export const openSearch = () => window.dispatchEvent(new Event(OPEN));

export function SearchButton({ compact = false }: { compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={openSearch}
      onPointerEnter={() => void loadSearch().catch(() => {})}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg border bg-muted/40 text-left text-muted-foreground transition hover:bg-muted",
        compact ? "h-9 px-3 text-sm" : "h-14 px-4 text-base shadow-sm",
      )}
    >
      <Search className="size-4 shrink-0" />
      <span className="flex-1 truncate">{compact ? "Search expectations…" : "Try “gr4 fractions”, “b2.1” or “snc1w energy”"}</span>
      <kbd className="rounded border bg-background px-1.5 font-mono text-xs">⌘K</kbd>
    </button>
  );
}

export function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState<ReturnType<typeof prepare> | null>(null);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const picked = useSelection();
  const listRef = useRef<HTMLUListElement>(null);
  const dq = useDeferredValue(q);

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener(OPEN, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (open && !idx)
      loadSearch().then(setIdx, () => setError(true));
  }, [open, idx]);

  const hits = useMemo(() => (idx ? search(idx, dq) : []), [idx, dq]);
  const pickedIds = useMemo(() => new Set(picked.map((p) => p.id)), [picked]);
  useEffect(() => {
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = (h: Hit) => {
    setOpen(false);
    const path = `/${h.key}`;
    if (location.pathname === path) location.hash = h.code; // native hash change keeps :target highlight
    else router.push(`${path}#${h.code}`);
  };
  const pick = (h: Hit) => selection.toggle({ id: `${h.key}#${h.code}`, code: h.code, text: h.text, course: h.label });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, hits.length - 1));
    else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
    else if (e.key === "Enter" && hits[active]) (e.shiftKey ? pick : go)(hits[active]);
    else return;
    e.preventDefault();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-2xl">
        <DialogTitle className="sr-only">Search expectations</DialogTitle>
        <div className="flex items-center gap-2 border-b px-4">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search 14,000+ expectations — try “gr4 fractions”"
            aria-label="Search expectations"
            role="combobox"
            aria-expanded
            aria-controls="search-results"
            aria-activedescendant={hits[active] ? `hit-${active}` : undefined}
            className="h-14 flex-1 bg-transparent text-base outline-none"
          />
        </div>
        <ul id="search-results" role="listbox" ref={listRef} className="max-h-[60vh] overflow-y-auto p-2">
          {error && <li className="p-4 text-sm text-destructive">Couldn’t load the search index. Close and try again.</li>}
          {!error && !idx && <li className="p-4 text-sm text-muted-foreground">Loading index…</li>}
          {idx && dq && !hits.length && <li className="p-4 text-sm text-muted-foreground">No expectations match “{dq}”.</li>}
          {idx && !dq && (
            <li className="p-4 text-sm text-muted-foreground">
              Every word must match. Narrow by grade (<b>gr4</b>), course code (<b>mth1w</b>) or expectation code (<b>b2.1</b>).
              <br />
              <b>↑↓</b> move · <b>Enter</b> open · <b>Shift+Enter</b> add to selection
            </li>
          )}
          {hits.map((h, i) => {
            const on = pickedIds.has(`${h.key}#${h.code}`);
            return (
              <li
                key={`${h.key}#${h.code}`}
                id={`hit-${i}`}
                role="option"
                aria-selected={i === active}
                // Ignore synthetic moves Chromium fires when results re-render under a still pointer.
                onMouseMove={(e) => (e.movementX || e.movementY) && setActive(i)}
                className={cn("flex items-start gap-3 rounded-md px-3 py-2", i === active && "bg-muted")}
              >
                <button type="button" onClick={() => go(h)} className="min-w-0 flex-1 text-left">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="rounded bg-primary/10 px-1.5 font-mono font-medium text-primary">
                      {h.code}
                    </span>
                    <span className="truncate">{h.label}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm">{h.text}</p>
                </button>
                <button
                  type="button"
                  onClick={() => pick(h)}
                  aria-label={on ? `Remove ${h.code} from selection` : `Add ${h.code} to selection`}
                  aria-pressed={on}
                  className={cn(
                    "mt-1 grid size-7 shrink-0 place-items-center rounded-md border",
                    on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-background",
                  )}
                >
                  {on ? <Check className="size-4" /> : <Plus className="size-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
