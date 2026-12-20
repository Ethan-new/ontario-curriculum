"use client";
import { useSyncExternalStore } from "react";
import type { Picked } from "./export";

// Picked expectations persist in localStorage, so a teacher can collect across courses and tabs.
const KEY = "oc:selection";
const EVENT = "oc:selection";
const EMPTY: Picked[] = [];
let cacheRaw: string | null = null;
let cacheVal: Picked[] = EMPTY;

function read(): Picked[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      cacheVal = raw ? (JSON.parse(raw) as Picked[]) : EMPTY;
    } catch {
      cacheVal = EMPTY;
    }
  }
  return cacheVal;
}

function write(next: Picked[]) {
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export const useSelection = () => useSyncExternalStore(subscribe, read, () => EMPTY);

export const selection = {
  toggle(p: Picked) {
    const cur = read();
    write(cur.some((x) => x.id === p.id) ? cur.filter((x) => x.id !== p.id) : [...cur, p]);
  },
  add(items: Picked[]) {
    const cur = read();
    const have = new Set(cur.map((x) => x.id));
    write([...cur, ...items.filter((x) => !have.has(x.id))]);
  },
  remove(id: string) {
    write(read().filter((x) => x.id !== id));
  },
  clear() {
    write([]);
  },
};
