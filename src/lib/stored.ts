"use client";
import { useSyncExternalStore } from "react";

export function stored<T>(key: string, fallback: T, valid: (v: unknown) => boolean) {
  let cacheRaw: string | null = null;
  let cacheVal = fallback;

  const read = (): T => {
    const raw = localStorage.getItem(key);
    if (raw !== cacheRaw) {
      cacheRaw = raw;
      try {
        const v: unknown = raw ? JSON.parse(raw) : fallback;
        cacheVal = valid(v) ? (v as T) : fallback;
      } catch {
        cacheVal = fallback;
      }
    }
    return cacheVal;
  };

  const write = (next: T) => {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event(key));
  };

  const subscribe = (cb: () => void) => {
    window.addEventListener(key, cb);
    window.addEventListener("storage", cb);
    return () => {
      window.removeEventListener(key, cb);
      window.removeEventListener("storage", cb);
    };
  };

  const useValue = () => useSyncExternalStore(subscribe, read, () => fallback);
  return { read, write, useValue };
}

export const storedList = <T>(key: string) => stored<T[]>(key, [], Array.isArray);
