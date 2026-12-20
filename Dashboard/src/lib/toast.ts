"use client";
import { useSyncExternalStore } from "react";

export type ToastTone = "default" | "success" | "error" | "warning" | "live";
export interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

let items: ToastItem[] = [];
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

function push(tone: ToastTone, title: string, description?: string, duration = 4200) {
  const id = ++seq;
  items = [...items.slice(-3), { id, title, description, tone }];
  emit();
  setTimeout(() => dismissToast(id), duration);
  return id;
}

export const toast = Object.assign((title: string, description?: string) => push("default", title, description), {
  success: (t: string, d?: string) => push("success", t, d),
  error: (t: string, d?: string) => push("error", t, d, 6000),
  warning: (t: string, d?: string) => push("warning", t, d),
  live: (t: string, d?: string) => push("live", t, d, 5000),
});

const EMPTY: ToastItem[] = [];
export function useToasts() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => items,
    () => EMPTY,
  );
}
