"use client";
import type { Picked } from "./export";
import { storedList } from "./stored";

// Picked expectations persist in localStorage, so a teacher can collect across courses and tabs.
const { read, write, useValue } = storedList<Picked>("oc:selection");

export const useSelection = useValue;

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
