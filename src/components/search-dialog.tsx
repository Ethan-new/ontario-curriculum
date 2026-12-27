"use client";
import { useRouter } from "next/navigation";
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, EyeOff, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { prepare, search, searchPdfOnly, type Hit } from "@/lib/search";
import { selection, useSelection } from "@/lib/selection";
import { stored, storedList } from "@/lib/stored";
import type { SearchIndex, Subject } from "@/lib/types";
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

const gradeFilter = storedList<string>("oc:filter-grades");
const subjectFilter = storedList<string>("oc:filter-subjects");
const chipsHiddenStore = stored("oc:filter-chips-hidden", false, (v) => typeof v === "boolean");
const GRADES = ["Kindergarten", ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
const gradeName = (g: string) => (g === "Kindergarten" ? g : `Grade ${g}`);
const LEVELS = [
  ["elementary", "Elementary"],
  ["secondary", "Secondary"],
] as const;
const levelRange = (level: Subject["level"]) => (level === "elementary" ? "K–8" : "9–12");
type SubjectOption = Pick<Subject, "slug" | "title" | "level"> & { grades: string[] };
const subjectOpen = (grades: string[], s: SubjectOption) => !grades.length || s.grades.some((g) => grades.includes(g));

type ChipProps = { on: boolean; onClick: () => void; label?: string; disabled?: boolean; children: React.ReactNode };
function Chip({ on, onClick, label, disabled, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={label ? undefined : on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs transition disabled:opacity-40",
        on ? "border-primary bg-primary text-primary-foreground" : "enabled:hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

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
      <kbd className="rounded border bg-background px-1.5 font-mono text-xs pointer-coarse:hidden">/</kbd>
    </button>
  );
}

export function SearchDialog({ subjectOptions }: { subjectOptions: SubjectOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState<ReturnType<typeof prepare> | null>(null);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const chipsHidden = chipsHiddenStore.useValue();
  const picked = useSelection();
  const grades = gradeFilter.useValue();
  const subjects = subjectFilter.useValue();
  const listRef = useRef<HTMLDivElement>(null);
  const dq = useDeferredValue(q);

  useEffect(() => {
    const show = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input:not([data-pick]), textarea, [contenteditable]");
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

  const knownSubjects = useMemo(
    () => subjectOptions.filter((s) => subjects.includes(s.slug)),
    [subjectOptions, subjects],
  );
  const filterCount = grades.length + knownSubjects.length;
  const filter = useMemo(() => ({ grades, subjects: knownSubjects.map((s) => s.slug) }), [grades, knownSubjects]);
  const hits = useMemo(() => (idx ? search(idx, dq, filter) : []), [idx, dq, filter]);
  const pdfOnly = useMemo(() => (idx ? searchPdfOnly(idx, dq, filter) : []), [idx, dq, filter]);
  const toggle = (store: typeof gradeFilter, v: string) => {
    const cur = store.read();
    store.write(cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
    setActive(0);
  };
  const toggleGrade = (g: string) => {
    toggle(gradeFilter, g);
    const next = gradeFilter.read();
    subjectFilter.write(
      subjectFilter.read().filter((slug) => {
        const s = subjectOptions.find((o) => o.slug === slug);
        return !s || subjectOpen(next, s);
      }),
    );
  };
  const clearFilters = () => {
    gradeFilter.write([]);
    subjectFilter.write([]);
    setActive(0);
  };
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
      <DialogContent showCloseButton={false} className="top-[12vh] flex max-h-[80dvh] translate-y-0 flex-col gap-0 p-0 sm:max-w-2xl">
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
            aria-haspopup="grid"
            aria-expanded={hits.length > 0}
            aria-controls="search-results"
            aria-activedescendant={hits[active] ? `hit-${active}` : undefined}
            className="h-14 flex-1 bg-transparent text-base outline-none"
          />
        </div>
        <div className="border-b px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="search-filters"
              className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <SlidersHorizontal className="size-3.5" />
              Filters
              {filterCount > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-[10px] text-primary-foreground">{filterCount}</span>
              )}
            </button>
            {!showFilters && !chipsHidden && (
              <>
                {GRADES.filter((g) => grades.includes(g)).map((g) => (
                  <Chip key={g} on label={`Remove ${gradeName(g)} filter`} onClick={() => toggleGrade(g)}>
                    {gradeName(g)}
                    <X className="size-3" />
                  </Chip>
                ))}
                {knownSubjects.map((s) => (
                  <Chip
                    key={s.slug}
                    on
                    label={`Remove ${s.title} (${levelRange(s.level)}) filter`}
                    onClick={() => toggle(subjectFilter, s.slug)}
                  >
                    {s.title}
                    <span className="opacity-70">{levelRange(s.level)}</span>
                    <X className="size-3" />
                  </Chip>
                ))}
              </>
            )}
            {filterCount > 0 && (
              <div className="ml-auto flex">
                {!showFilters && (
                  <button
                    type="button"
                    onClick={() => chipsHiddenStore.write(!chipsHidden)}
                    aria-label={chipsHidden ? "Show active filters in the bar" : "Hide active filters from the bar"}
                    className="inline-flex h-7 items-center gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    {chipsHidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                    {chipsHidden ? "Show" : "Hide"}
                  </button>
                )}
                {(showFilters || !chipsHidden) && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
          {showFilters && (
            <div id="search-filters" className="mt-2 max-h-[35vh] space-y-3 overflow-y-auto pb-1">
              <fieldset>
                <legend className="mb-1.5 text-xs font-medium text-muted-foreground">Grade</legend>
                <div className="flex flex-wrap gap-1.5">
                  {GRADES.map((g) => (
                    <Fragment key={g}>
                      {g === "9" && <span aria-hidden className="mx-1 w-px self-stretch bg-border" />}
                      <Chip on={grades.includes(g)} onClick={() => toggleGrade(g)}>
                        <span className="min-w-4 text-center">{g === "Kindergarten" ? "K" : g}</span>
                      </Chip>
                    </Fragment>
                  ))}
                </div>
              </fieldset>
              {LEVELS.map(([level, name]) => {
                const options = subjectOptions.filter((s) => s.level === level);
                return (
                  <fieldset key={level}>
                    <legend className="mb-1.5 text-xs font-medium text-muted-foreground">
                      {name} subjects <span className="font-normal">· {levelRange(level)}</span>
                      {!options.some((s) => subjectOpen(grades, s)) && (
                        <span className="font-normal"> · not in the picked grades</span>
                      )}
                    </legend>
                    <div className="flex flex-wrap gap-1.5">
                      {options.map((s) => (
                        <Chip
                          key={s.slug}
                          on={subjects.includes(s.slug)}
                          disabled={!subjectOpen(grades, s)}
                          onClick={() => toggle(subjectFilter, s.slug)}
                        >
                          {s.title}
                        </Chip>
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          )}
        </div>
        <div className="max-h-[60vh] min-h-0 flex-1 overflow-y-auto p-2">
          {error && !idx && <p className="p-4 text-sm text-destructive">Couldn’t load the search index. Close and try again.</p>}
          {!error && !idx && <p className="p-4 text-sm text-muted-foreground">Loading index…</p>}
          {idx && dq && !hits.length && (
            <p className="p-4 text-sm text-muted-foreground">No expectations match “{dq}”{filterCount > 0 && " with these filters"}.</p>
          )}
          {idx && !dq && (
            <p className="p-4 text-sm text-muted-foreground">
              Every word must match. Narrow by grade (<b>gr4</b>), course code (<b>mth1w</b>) or expectation code (<b>b2.1</b>).
              <br />
              <b>↑↓</b> move · <b>Enter</b> open · <b>Shift+Enter</b> add to selection
            </p>
          )}
          {/* A grid, not a listbox: options may not contain the open and add buttons. */}
          {hits.length > 0 && (
            <div id="search-results" role="grid" aria-label="Matching expectations" ref={listRef}>
              {hits.map((h, i) => {
                const on = pickedIds.has(`${h.key}#${h.code}`);
                return (
                  <div
                    key={`${h.key}#${h.code}`}
                    id={`hit-${i}`}
                    role="row"
                    aria-selected={i === active}
                    // Ignore synthetic moves Chromium fires when results re-render under a still pointer.
                    onMouseMove={(e) => (e.movementX || e.movementY) && setActive(i)}
                    className={cn("flex items-start gap-3 rounded-md px-3 py-2", i === active && "bg-muted")}
                  >
                    <div role="gridcell" className="min-w-0 flex-1">
                      <button type="button" onClick={() => go(h)} className="w-full text-left">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="rounded bg-primary/10 px-1.5 font-mono font-medium text-primary">
                            {h.code}
                          </span>
                          <span className="truncate">{h.label}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm">{h.text}</p>
                      </button>
                    </div>
                    <div role="gridcell" className="shrink-0">
                      <button
                        type="button"
                        onClick={() => pick(h)}
                        aria-label={on ? `Remove ${h.code} from selection` : `Add ${h.code} to selection`}
                        aria-pressed={on}
                        className={cn(
                          "mt-1 grid size-7 place-items-center rounded-md border",
                          on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-background",
                        )}
                      >
                        {on ? <Check className="size-4" /> : <Plus className="size-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        {pdfOnly.length > 0 && (
          <div className="max-h-28 shrink-0 overflow-y-auto border-t px-6 py-3 text-sm text-muted-foreground">
            Only published as a PDF, so not searchable here:
            <ul>
              {pdfOnly.map((c) => (
                <li key={c.url + c.label}>
                  <a href={c.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    {c.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
