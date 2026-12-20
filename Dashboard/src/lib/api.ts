// ─────────────────────────────────────────────────────────────
// Centralized Mythoria API adapter.
//
//   demo (default) → in-browser living mock store (src/lib/mock-data.ts)
//   live           → Cloudflare Mythoria API via /api/mythoria proxy
//
// Mode is chosen automatically in src/lib/config.ts. Both sources
// implement the same `MythoriaDataSource` contract, so the UI never
// knows (or cares) which one is active.
// ─────────────────────────────────────────────────────────────
import { LIVE_ENDPOINTS, MODE, PROXY_BASE, publicConfig } from "./config";
import { getPrefs } from "./prefs";
import type {
  ActivityLog,
  Analytics,
  AppNotification,
  DateRange,
  Entry,
  Order,
  Overview,
  SyncEvent,
  SyncStatus,
  SystemHealth,
  User,
} from "./types";

export interface MythoriaDataSource {
  mode: "demo" | "live";
  getOverview(): Promise<Overview>;
  listEntries(): Promise<Entry[]>;
  updateEntries(ids: string[], patch: Partial<Entry>): Promise<Entry[]>;
  deleteEntries(ids: string[]): Promise<void>;
  listOrders(): Promise<Order[]>;
  updateOrders(ids: string[], patch: Partial<Order>): Promise<Order[]>;
  listUsers(): Promise<User[]>;
  updateUsers(ids: string[], patch: Partial<User>): Promise<User[]>;
  deleteUsers(ids: string[]): Promise<void>;
  listActivity(): Promise<ActivityLog[]>;
  listNotifications(): Promise<AppNotification[]>;
  markNotifications(ids: string[] | "all", read?: boolean): Promise<void>;
  clearNotifications(): Promise<void>;
  getAnalytics(range: DateRange): Promise<Analytics>;
  getHealth(): Promise<SystemHealth>;
  /** Push channel. Returns an unsubscribe fn. */
  subscribe(onEvent: (e: SyncEvent) => void, onStatus: (s: SyncStatus) => void): () => void;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// ── DEMO SOURCE ───────────────────────────────────────────────
const store = () => import("./mock-data").then((m) => m.getDemoStore());
let warmed = false;
const latency = async () => {
  // first load shows off skeletons; afterwards stays snappy
  const ms = warmed ? 90 + Math.random() * 120 : 550 + Math.random() * 450;
  await new Promise((r) => setTimeout(r, ms));
};
async function demo<T>(fn: (s: Awaited<ReturnType<typeof store>>) => T): Promise<T> {
  const s = await store();
  await latency();
  return fn(s);
}
if (typeof window !== "undefined") setTimeout(() => (warmed = true), 2500);

const demoSource: MythoriaDataSource = {
  mode: "demo",
  getOverview: () => demo((s) => s.getOverview()),
  listEntries: () => demo((s) => s.listEntries()),
  updateEntries: (ids, patch) => demo((s) => s.updateEntries(ids, patch)),
  deleteEntries: (ids) => demo((s) => s.deleteEntries(ids)),
  listOrders: () => demo((s) => s.listOrders()),
  updateOrders: (ids, patch) => demo((s) => s.updateOrders(ids, patch)),
  listUsers: () => demo((s) => s.listUsers()),
  updateUsers: (ids, patch) => demo((s) => s.updateUsers(ids, patch)),
  deleteUsers: (ids) => demo((s) => s.deleteUsers(ids)),
  listActivity: () => demo((s) => s.listActivity()),
  listNotifications: () => demo((s) => s.listNotifications()),
  markNotifications: (ids, read = true) => demo((s) => s.markNotifications(ids, read)),
  clearNotifications: () => demo((s) => s.clearNotifications()),
  getAnalytics: (range) => demo((s) => s.getAnalytics(range)),
  getHealth: async () => (await store()).getHealth(),
  subscribe(onEvent, onStatus) {
    onStatus("demo");
    let unsub: (() => void) | null = null;
    let cancelled = false;
    store().then((s) => {
      if (!cancelled) unsub = s.subscribe(onEvent, onStatus);
    });
    return () => {
      cancelled = true;
      unsub?.();
    };
  },
};

// ── LIVE SOURCE (dormant until NEXT_PUBLIC_MYTHORIA_API_URL is set) ──
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${PROXY_BASE}${path}`, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new ApiError(res.status, (await res.text().catch(() => "")) || res.statusText);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
const body = (data: unknown) => JSON.stringify(data);

const liveSource: MythoriaDataSource = {
  mode: "live",
  getOverview: () => request<Overview>(LIVE_ENDPOINTS.overview),
  listEntries: () => request<Entry[]>(LIVE_ENDPOINTS.entries),
  updateEntries: (ids, patch) => request<Entry[]>(LIVE_ENDPOINTS.entries, { method: "PATCH", body: body({ ids, patch }) }),
  deleteEntries: (ids) => request<void>(LIVE_ENDPOINTS.entries, { method: "DELETE", body: body({ ids }) }),
  listOrders: () => request<Order[]>(LIVE_ENDPOINTS.orders),
  updateOrders: (ids, patch) => request<Order[]>(LIVE_ENDPOINTS.orders, { method: "PATCH", body: body({ ids, patch }) }),
  listUsers: () => request<User[]>(LIVE_ENDPOINTS.users),
  updateUsers: (ids, patch) => request<User[]>(LIVE_ENDPOINTS.users, { method: "PATCH", body: body({ ids, patch }) }),
  deleteUsers: (ids) => request<void>(LIVE_ENDPOINTS.users, { method: "DELETE", body: body({ ids }) }),
  listActivity: () => request<ActivityLog[]>(LIVE_ENDPOINTS.activity),
  listNotifications: () => request<AppNotification[]>(LIVE_ENDPOINTS.notifications),
  markNotifications: (ids, read = true) => request<void>(LIVE_ENDPOINTS.notificationsRead, { method: "POST", body: body({ ids, read }) }),
  clearNotifications: () => request<void>(LIVE_ENDPOINTS.notifications, { method: "DELETE" }),
  getAnalytics: (r) => request<Analytics>(`${LIVE_ENDPOINTS.analytics}?from=${r.from}&to=${r.to}`),
  getHealth: () => request<SystemHealth>(LIVE_ENDPOINTS.health),
  subscribe(onEvent, onStatus) {
    const transport = getPrefs().transport;
    const parse = (raw: string) => {
      try {
        onEvent(JSON.parse(raw) as SyncEvent);
      } catch {
        /* ignore malformed frames */
      }
    };

    // Polling only → React Query refetchInterval does the work.
    if (transport === "polling") {
      onStatus("polling");
      return () => {};
    }

    // WebSocket (if configured & preferred)
    if ((transport === "websocket" || (transport === "auto" && publicConfig.wsUrl)) && publicConfig.wsUrl && typeof WebSocket !== "undefined") {
      let ws: WebSocket | null = null;
      let retries = 0;
      let closed = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const connect = () => {
        onStatus(retries ? "reconnecting" : "connecting");
        ws = new WebSocket(publicConfig.wsUrl);
        ws.onopen = () => {
          retries = 0;
          onStatus("live");
        };
        ws.onmessage = (m) => parse(String(m.data));
        ws.onclose = () => {
          if (closed) return;
          retries += 1;
          if (retries > 5) return onStatus("polling");
          onStatus("reconnecting");
          timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retries));
        };
      };
      connect();
      return () => {
        closed = true;
        clearTimeout(timer);
        ws?.close();
      };
    }

    // Server-Sent Events (default)
    if (typeof EventSource === "undefined") {
      onStatus("polling");
      return () => {};
    }
    onStatus("connecting");
    const url = publicConfig.streamUrl || `${PROXY_BASE}${LIVE_ENDPOINTS.stream}`;
    const es = new EventSource(url);
    let failures = 0;
    es.onopen = () => {
      failures = 0;
      onStatus("live");
    };
    es.onmessage = (m) => parse(m.data);
    es.onerror = () => {
      failures += 1;
      if (failures > 3) {
        es.close();
        onStatus("polling"); // graceful fallback: smart polling
      } else onStatus("reconnecting");
    };
    return () => es.close();
  },
};

export const api: MythoriaDataSource = MODE === "live" ? liveSource : demoSource;
export { MODE };
