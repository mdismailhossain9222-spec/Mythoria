// ─────────────────────────────────────────────────────────────
// Mythoria domain types — shared by demo + live data sources.
// When wiring the real Cloudflare API, make the API return these
// shapes (or map them inside src/lib/api.ts → liveSource).
// ─────────────────────────────────────────────────────────────

export type SyncMode = "demo" | "live";
export type SyncStatus = "demo" | "connecting" | "live" | "polling" | "reconnecting" | "offline";

export type Role = "owner" | "admin" | "editor" | "moderator" | "viewer";
export type UserStatus = "active" | "invited" | "suspended" | "away";

export interface User {
  id: string;
  name: string;
  handle: string;
  email: string;
  initials: string;
  hue: number;
  role: Role;
  status: UserStatus;
  universe: string;
  country: string;
  joinedAt: string;
  lastActiveAt: string;
  entriesCount: number;
  ordersCount: number;
  spent: number;
  twoFactor: boolean;
}

export type EntryStatus = "published" | "draft" | "review" | "archived" | "flagged";
export type EntryType = "Lore" | "Character" | "Artifact" | "Realm" | "Quest" | "Chronicle";

export interface Entry {
  id: string;
  title: string;
  type: EntryType;
  status: EntryStatus;
  realm: string;
  authorId: string;
  authorName: string;
  authorHue: number;
  views: number;
  likes: number;
  rating: number;
  words: number;
  tags: string[];
  excerpt: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus = "paid" | "pending" | "shipped" | "refunded" | "failed";

export interface Order {
  id: string;
  number: string;
  customerId: string;
  customerName: string;
  customerHue: number;
  email: string;
  product: string;
  plan: string;
  items: number;
  amount: number;
  currency: string;
  status: OrderStatus;
  method: string;
  country: string;
  createdAt: string;
}

export type Severity = "info" | "success" | "warning" | "danger";

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorHue: number;
  action: string;
  targetType: "entry" | "order" | "user" | "session" | "system" | "report";
  targetLabel: string;
  severity: Severity;
  ip: string;
  location: string;
  createdAt: string;
}

export type NotificationKind = "order" | "user" | "entry" | "system" | "security";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  href?: string;
}

export interface Kpi {
  key: string;
  label: string;
  value: number;
  previous: number;
  format: "number" | "currency" | "percent";
  spark: number[];
  caption: string;
}

export interface Overview {
  kpis: Kpi[];
  quick: {
    conversion: number;
    aov: number;
    pendingReview: number;
    flagged: number;
    onlineNow: number;
    avgRating: number;
  };
  traffic: DailyPoint[];
  topEntries: Entry[];
  recentOrders: Order[];
}

export interface DailyPoint {
  date: string; // YYYY-MM-DD
  users: number;
  newUsers: number;
  sessions: number;
  views: number;
  entries: number;
  orders: number;
  revenue: number;
}

export interface NamedValue {
  name: string;
  value: number;
}

export interface Analytics {
  range: DateRange;
  series: DailyPoint[];
  totals: Omit<DailyPoint, "date">;
  previous: Omit<DailyPoint, "date">;
  byType: NamedValue[];
  byRealm: NamedValue[];
  byStatus: NamedValue[];
  byChannel: NamedValue[];
}

export interface ServiceHealth {
  name: string;
  status: "operational" | "degraded" | "down";
  latencyMs: number;
}

export interface SystemHealth {
  latencyMs: number;
  history: number[];
  uptime: number;
  errorRate: number;
  rps: number;
  queueDepth: number;
  services: ServiceHealth[];
  checkedAt: string;
}

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export type SyncEvent =
  | { type: "activity"; payload: ActivityLog }
  | { type: "notification"; payload: AppNotification }
  | { type: "entry.created" | "entry.updated"; payload: Entry }
  | { type: "order.created" | "order.updated"; payload: Order }
  | { type: "user.created" | "user.updated"; payload: User }
  | { type: "heartbeat"; payload: { at: string; latencyMs: number } };
