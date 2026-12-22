// ─────────────────────────────────────────────────────────────
// Centralized Mythoria API adapter.
//
//   live → Cloudflare Mythoria API via /api/mythoria proxy
// ─────────────────────────────────────────────────────────────
import { LIVE_ENDPOINTS, PROXY_BASE } from "./config";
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

export const api: MythoriaDataSource = {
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

    // Server-Sent Events (default)
    if (typeof EventSource === "undefined") {
      onStatus("polling");
      return () => {};
    }
    onStatus("connecting");
    const es = new EventSource(`${PROXY_BASE}${LIVE_ENDPOINTS.stream}`);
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
