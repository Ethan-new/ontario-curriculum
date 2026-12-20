"use client";
import { useEffect, useState } from "react";
import { Check, ClipboardCopy, Download, Link2, Printer, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { groupByCourse, toCsv, toHtml, toPlain, type Picked } from "@/lib/export";
import { selection, useSelection } from "@/lib/selection";
import { loadSearch } from "./search-dialog";

/** Restore a shared selection from ?sel=subject/course#code,… using the search index. */
async function restoreShared() {
  const sel = new URLSearchParams(location.search).get("sel");
  if (!sel) return;
  const { idx } = await loadSearch();
  const wanted = new Set(sel.split(","));
  const items: Picked[] = [];
  for (const [ci, code, text] of idx.rows) {
    const [key, label] = idx.courses[ci];
    if (wanted.has(`${key}#${code}`)) items.push({ id: `${key}#${code}`, code, text, course: label });
  }
  selection.add(items);
  const url = new URL(location.href);
  url.searchParams.delete("sel");
  history.replaceState(history.state, "", url);
}

export function SelectionTray() {
  const items = useSelection();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    restoreShared().catch(() => {});
  }, []);

  const flash = (what: string) => {
    setDone(what);
    setTimeout(() => setDone(null), 1500);
  };

  const copy = async () => {
    const plain = toPlain(items);
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/plain": new Blob([plain], { type: "text/plain" }),
          "text/html": new Blob([toHtml(items, location.origin)], { type: "text/html" }),
        }),
      ]);
    } catch {
      await navigator.clipboard.writeText(plain); // Firefox / older Safari without rich clipboard
    }
    flash("copy");
  };

  const csv = () => {
    const url = URL.createObjectURL(new Blob([toCsv(items, location.origin)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "expectations.csv" });
    a.click();
    URL.revokeObjectURL(url);
    flash("csv");
  };

  const share = async () => {
    await navigator.clipboard.writeText(`${location.origin}/?sel=${encodeURIComponent(items.map((p) => p.id).join(","))}`);
    flash("share");
  };

  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.title = "Selected expectations";
    w.document.body.innerHTML = `<style>body{font:14px system-ui;margin:2rem}td{vertical-align:top}</style>${toHtml(items, location.origin)}`;
    w.print();
  };

  if (!items.length) return null;

  const label = (k: string, children: React.ReactNode) =>
    done === k ? (
      <>
        <Check /> Done
      </>
    ) : (
      children
    );

  return (
    <>
      <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 print:hidden">
        <div className="flex items-center gap-2 rounded-full border bg-background/95 py-1.5 pr-1.5 pl-4 shadow-lg backdrop-blur">
          <button type="button" onClick={() => setOpen(true)} className="text-sm font-medium">
            {items.length} selected
          </button>
          <Button size="sm" className="rounded-full" onClick={copy}>
            {label("copy", <><ClipboardCopy /> Copy for lesson plan</>)}
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => setOpen(true)}>
            Review
          </Button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{items.length} selected expectations</SheetTitle>
            <SheetDescription>Copy pastes as a table into Google Docs or Word.</SheetDescription>
          </SheetHeader>
          <div className="flex flex-wrap gap-2 px-4">
            <Button size="sm" onClick={copy}>
              {label("copy", <><ClipboardCopy /> Copy</>)}
            </Button>
            <Button size="sm" variant="outline" onClick={csv}>
              {label("csv", <><Download /> CSV</>)}
            </Button>
            <Button size="sm" variant="outline" onClick={share}>
              {label("share", <><Link2 /> Share link</>)}
            </Button>
            <Button size="sm" variant="outline" onClick={print}>
              <Printer /> Print
            </Button>
            <Button size="sm" variant="ghost" className="ml-auto text-destructive" onClick={() => selection.clear()}>
              <Trash2 /> Clear
            </Button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto px-4 pb-6">
            {groupByCourse(items).map(([course, ps]) => (
              <section key={course}>
                <h3 className="mb-2 text-sm font-semibold">{course}</h3>
                <ul className="space-y-2">
                  {ps.map((p) => (
                    <li key={p.id} className="flex gap-2 text-sm">
                      <a href={`/${p.id}`} className="font-mono text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400">
                        {p.code}
                      </a>
                      <span className="flex-1">{p.text}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${p.code}`}
                        onClick={() => selection.remove(p.id)}
                        className="h-fit rounded p-0.5 text-muted-foreground hover:bg-muted"
                      >
                        <X className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
