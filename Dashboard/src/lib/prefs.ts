"use client";
import { useSyncExternalStore } from "react";

export type Accent = "classic" | "miles" | "gwen" | "2099" | "noir";
export type Transport = "auto" | "sse" | "websocket" | "polling";

export interface Prefs {
  accent: Accent;
  halftone: boolean;
  motion: "full" | "reduced";
  density: "comfortable" | "compact";
  liveToasts: boolean;
  transport: Transport;
  pollMs: number;
  sidebarCollapsed: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  accent: "classic",
  halftone: true,
  motion: "full",
  density: "comfortable",
  liveToasts: true,
  transport: "auto",
  pollMs: 15000,
  sidebarCollapsed: false,
};

const KEY = "mythoria.prefs.v1";
let current: Prefs = DEFAULT_PREFS;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) current = { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    /* ignore */
  }
}

export function getPrefs(): Prefs {
  load();
  return current;
}

export function setPrefs(patch: Partial<Prefs>) {
  load();
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* ignore */
  }
  applyPrefsToDom(current);
  listeners.forEach((l) => l());
}

export function applyPrefsToDom(p: Prefs) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.dataset.accent = p.accent;
  el.dataset.halftone = String(p.halftone);
  el.dataset.motion = p.motion;
  el.dataset.density = p.density;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, getPrefs, () => DEFAULT_PREFS);
}

/** Inline script (runs before paint) so the chosen theme never flashes. */
export const PREFS_BOOT_SCRIPT = `(function(){try{var p=JSON.parse(localStorage.getItem('${KEY}')||'{}');var e=document.documentElement;e.dataset.accent=p.accent||'classic';e.dataset.halftone=String(p.halftone!==false);e.dataset.motion=p.motion||'full';e.dataset.density=p.density||'comfortable';}catch(_){}})();`;
