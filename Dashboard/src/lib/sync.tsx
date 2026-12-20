"use client";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, MODE } from "./api";
import { getPrefs, usePrefs } from "./prefs";
import { toast } from "./toast";
import type { ActivityLog, AppNotification, Entry, Order, SyncEvent, SyncMode, SyncStatus, SystemHealth, User } from "./types";

export const qk = {
  overview: ["overview"] as const,
  entries: ["entries"] as const,
  orders: ["orders"] as const,
  users: ["users"] as const,
  activity: ["activity"] as const,
  notifications: ["notifications"] as const,
  analytics: ["analytics"] as const,
  health: ["health"] as const,
};

interface SyncState {
  mode: SyncMode;
  status: SyncStatus;
  lastSyncedAt: number | null;
  eventCount: number;
  /** React Query refetch interval — only used when live push isn't available. */
  refetchInterval: number | false;
}

const SyncContext = createContext<SyncState>({ mode: MODE, status: "demo", lastSyncedAt: null, eventCount: 0, refetchInterval: false });
export const useSync = () => useContext(SyncContext);

function prepend<T extends { id: string }>(item: T) {
  return (old: T[] | undefined) => (old ? [item, ...old.filter((x) => x.id !== item.id)] : old);
}
function replace<T extends { id: string }>(item: T) {
  return (old: T[] | undefined) => (old ? old.map((x) => (x.id === item.id ? item : x)) : old);
}

const NOTIF_TITLES: Record<string, string> = { order: "💸", user: "🕷️", entry: "📜", system: "⚙️", security: "🚨" };

function SyncEngine({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const prefs = usePrefs();
  const [status, setStatus] = useState<SyncStatus>(MODE === "demo" ? "demo" : "connecting");
  const [lastSyncedAt, setLast] = useState<number | null>(null);
  const [eventCount, setCount] = useState(0);
  const debounce = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setLast(Date.now());
    const invalidateAggregates = () => {
      clearTimeout(debounce.current);
      debounce.current = setTimeout(() => {
        qc.invalidateQueries({ queryKey: qk.overview });
        qc.invalidateQueries({ queryKey: qk.analytics });
      }, 1500);
    };

    const onEvent = (evt: SyncEvent) => {
      setLast(Date.now());
      setCount((n) => n + 1);
      switch (evt.type) {
        case "activity":
          qc.setQueryData<ActivityLog[]>(qk.activity, (old) => (old ? [evt.payload, ...old].slice(0, 600) : old));
          break;
        case "notification":
          qc.setQueryData<AppNotification[]>(qk.notifications, prepend(evt.payload));
          if (getPrefs().liveToasts) toast.live(`${NOTIF_TITLES[evt.payload.kind] ?? ""} ${evt.payload.title}`, evt.payload.body);
          break;
        case "entry.created":
          qc.setQueryData<Entry[]>(qk.entries, prepend(evt.payload));
          invalidateAggregates();
          break;
        case "entry.updated":
          qc.setQueryData<Entry[]>(qk.entries, replace(evt.payload));
          break;
        case "order.created":
          qc.setQueryData<Order[]>(qk.orders, prepend(evt.payload));
          invalidateAggregates();
          break;
        case "order.updated":
          qc.setQueryData<Order[]>(qk.orders, replace(evt.payload));
          break;
        case "user.created":
          qc.setQueryData<User[]>(qk.users, (old) => (old ? [old[0], evt.payload, ...old.slice(1)] : old));
          invalidateAggregates();
          break;
        case "user.updated":
          qc.setQueryData<User[]>(qk.users, replace(evt.payload));
          break;
        case "heartbeat":
          qc.setQueryData<SystemHealth>(qk.health, (old) =>
            old ? { ...old, latencyMs: evt.payload.latencyMs, history: [...old.history.slice(-39), evt.payload.latencyMs], checkedAt: evt.payload.at } : old,
          );
          break;
      }
    };

    const unsub = api.subscribe(onEvent, setStatus);
    const offline = () => setStatus("offline");
    const online = () => {
      setStatus(MODE === "demo" ? "demo" : "reconnecting");
      qc.invalidateQueries();
    };
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      unsub();
      clearTimeout(debounce.current);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
    };
  }, [qc]);

  const value = useMemo<SyncState>(
    () => ({
      mode: MODE,
      status,
      lastSyncedAt,
      eventCount,
      refetchInterval: MODE === "live" && status !== "live" && status !== "offline" ? prefs.pollMs : false,
    }),
    [status, lastSyncedAt, eventCount, prefs.pollMs],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: MODE === "demo" ? Infinity : 10_000,
            refetchOnWindowFocus: MODE === "live",
            retry: MODE === "live" ? 2 : 0,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <SyncEngine>{children}</SyncEngine>
    </QueryClientProvider>
  );
}
