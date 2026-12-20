// ─────────────────────────────────────────────────────────────
// Demo universe data source.
// ─────────────────────────────────────────────────────────────
import type {
  ActivityLog,
  Analytics,
  AppNotification,
  DateRange,
  DailyPoint,
  Entry,
  EntryStatus,
  EntryType,
  Kpi,
  NamedValue,
  Order,
  OrderStatus,
  Role,
  ServiceHealth,
  SyncEvent,
  SyncStatus,
  SystemHealth,
  User,
  UserStatus,
} from "./types";

const NOW = new Date().toISOString();

const names = [
  "Caelen Voss", "Jorix Morn", "Lys Arryn", "Tamsin Rook", "Devon Hael", "Mirren Sloane",
  "Kaelen Frost", "Sable Quill", "Ren Ishi", "Oria Vale", "Taro Min", "Luna Cruz",
];
const handleOf = (name: string) => name.split(" ")[1].toLowerCase();
const realms = ["Crimson Reach", "Nyx Hollow", "Aurelia", "Ironvale", "Verdant Deep", "Skyward Spire", "Obsidian Coast", "Ember Wastes"];
const entryTypes: EntryType[] = ["Lore", "Character", "Artifact", "Realm", "Quest", "Chronicle"];
const entryStatuses: EntryStatus[] = ["published", "draft", "review", "archived", "flagged"];
const orderStatuses: OrderStatus[] = ["paid", "pending", "shipped", "refunded", "failed"];

let seq = 0;
const id = (kind: string) => `${kind}-${++seq}`;

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(a: T[]) => a[rand(a.length)];
const randInt = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * 86_400_000).toISOString();

const hueOf = (name: string) => name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 360;

function makeUsers(n: number): User[] {
  return Array.from({ length: n }, (_, i) => {
    const name = pick(names);
    const role: Role = pick(["owner", "admin", "editor", "moderator", "viewer"]);
    const status: UserStatus = pick(["active", "active", "active", "invited", "away", "suspended"]);
    const h = hueOf(name);
    return {
      id: id("user"),
      name,
      handle: handleOf(name),
      email: `${handleOf(name)}@mythoria.example.com`,
      initials: name.split(" ").map((w) => w[0]).join("").toUpperCase(),
      hue: h,
      role,
      status,
      universe: pick(realms),
      country: pick(["US", "GB", "CA", "AU", "DE", "NL", "JP", "BR"]),
      joinedAt: iso(-randInt(30, 365)),
      lastActiveAt: iso(-randInt(0, 7)),
      entriesCount: randInt(0, 40),
      ordersCount: randInt(0, 12),
      spent: randInt(0, 99999),
      twoFactor: rand(2) === 0,
    };
  });
}

function makeEntries(n: number, users: User[]): Entry[] {
  return Array.from({ length: n }, (_, i) => {
    const status: EntryStatus = pick(entryStatuses);
    const type: EntryType = pick(entryTypes);
    const author = pick(users);
    const createdAt = iso(-randInt(0, 120));
    const updatedAt = iso(-randInt(0, 14));
    return {
      id: id("entry"),
      title: `${type} of ${pick(realms)} ${randInt(1, 999)}`,
      type,
      status,
      realm: pick(realms),
      authorId: author.id,
      authorName: author.name,
      authorHue: author.hue,
      views: randInt(0, 50_000),
      likes: randInt(0, 2_000),
      rating: randInt(1, 5) + Math.random() * 0.9,
      words: randInt(50, 3000),
      tags: [type.toLowerCase(), pick(realms).toLowerCase()],
      excerpt: `A ${type.toLowerCase()} record set in ${pick(realms)}.`,
      createdAt,
      updatedAt,
    };
  });
}

function makeOrders(n: number, users: User[]): Order[] {
  return Array.from({ length: n }, () => {
    const status: OrderStatus = pick(orderStatuses);
    const customer = pick(users);
    return {
      id: id("order"),
      number: `MY-${randInt(1000, 9999)}`,
      customerId: customer.id,
      customerName: customer.name,
      customerHue: customer.hue,
      email: customer.email,
      product: pick(["Archival Access", "Realm Portal", "Character Slot", "Chronicle Bundle"]),
      plan: pick(["Basic", "Pro", "Legend"]),
      items: randInt(1, 5),
      amount: randInt(500, 50000),
      currency: "MTH",
      status,
      method: pick(["credit", "cod", "wallet"]),
      country: customer.country,
      createdAt: iso(-randInt(0, 60)),
    };
  });
}

function makeActivity(n: number, users: User[], entries: Entry[], orders: Order[]): ActivityLog[] {
  return Array.from({ length: n }, () => {
    const actor = pick(users);
    const action = pick(["created entry", "updated order", "suspended user", "flagged entry", "reviewed realm"]);
    const targetType: ActivityLog["targetType"] = pick(["entry", "order", "user", "session", "system", "report"]);
    const severity: Severity = pick(["info", "success", "warning", "danger"]);
    return {
      id: id("activity"),
      actorId: actor.id,
      actorName: actor.name,
      actorHue: actor.hue,
      action,
      targetType,
      targetLabel: pick([pick(entries).title, pick(orders).number, actor.name, pick(realms)]),
      severity,
      ip: `${randInt(1, 223)}.${randInt(1, 254)}.${randInt(1, 254)}.${randInt(1, 254)}`,
      location: pick(realms),
      createdAt: iso(-randInt(0, 7)),
    };
  });
}

function makeNotifications(n: number, users: User[]): AppNotification[] {
  return Array.from({ length: n }, () => {
    const kind: NotificationKind = pick(["order", "user", "entry", "system", "security"]);
    return {
      id: id("notif"),
      kind,
      title: `${kind} alert`,
      body: `A ${kind} event requires your attention.`,
      createdAt: iso(-randInt(0, 3)),
      read: rand(2) === 0,
      href: `/${kind}s`,
    };
  });
}

type Severity = "info" | "success" | "warning" | "danger";
type NotificationKind = "order" | "user" | "entry" | "system" | "security";

function makeKpis(users: User[], entries: Entry[], orders: Order[]): Kpi[] {
  const revenue = orders.reduce((a, o) => a + o.amount, 0);
  return [
    { key: "entries", label: "Entries", value: entries.length, previous: entries.length - 12, format: "number", spark: [10, 14, 12, 18, 20, 24], caption: "Total catalogue entries" },
    { key: "orders", label: "Orders", value: orders.length, previous: orders.length - 5, format: "number", spark: [4, 6, 5, 8, 7, 9], caption: "Placed in the last cycle" },
    { key: "users", label: "Users", value: users.length, previous: users.length - 2, format: "number", spark: [2, 3, 4, 4, 5, 6], caption: "Registered accounts" },
    { key: "revenue", label: "Revenue", value: revenue, previous: revenue * 0.9, format: "currency", spark: [800, 950, 900, 1100, 1050, 1200], caption: "MTH across all orders" },
  ];
}

function quickStats(users: User[], entries: Entry[], orders: Order[]) {
  return {
    conversion: 4.2,
    aov: orders.length ? Math.round(orders.reduce((a, o) => a + o.amount, 0) / orders.length) : 0,
    pendingReview: entries.filter((e) => e.status === "review").length,
    flagged: entries.filter((e) => e.status === "flagged").length,
    onlineNow: users.filter((u) => u.status === "active").length,
    avgRating: 4.6,
  };
}

function makeTraffic(days: number): DailyPoint[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.now() - (days - 1 - i) * 86_400_000);
    const date = d.toISOString().slice(0, 10);
    return { date, users: randInt(50, 300), newUsers: randInt(5, 40), sessions: randInt(60, 400), views: randInt(200, 1500), entries: randInt(0, 12), orders: randInt(0, 8), revenue: randInt(0, 5000) };
  });
}

function makeAnalytics(range: DateRange): Analytics {
  const days = 14;
  const series = makeTraffic(days);
  const totals = series.reduce(
    (a, p) => ({ users: a.users + p.users, newUsers: a.newUsers + p.newUsers, sessions: a.sessions + p.sessions, views: a.views + p.views, entries: a.entries + p.entries, orders: a.orders + p.orders, revenue: a.revenue + p.revenue }),
    { users: 0, newUsers: 0, sessions: 0, views: 0, entries: 0, orders: 0, revenue: 0 },
  );
  const prevTotals = { ...totals, users: Math.round(totals.users * 0.9), newUsers: Math.round(totals.newUsers * 0.85), sessions: Math.round(totals.sessions * 0.9), views: Math.round(totals.views * 0.88), entries: Math.round(totals.entries * 0.92), orders: Math.round(totals.orders * 0.9), revenue: Math.round(totals.revenue * 0.9) };
  return {
    range,
    series,
    totals,
    previous: prevTotals,
    byType: entryTypes.map((t) => ({ name: t, value: randInt(10, 60) })),
    byRealm: realms.map((r) => ({ name: r, value: randInt(10, 80) })),
    byStatus: entryStatuses.map((s) => ({ name: s, value: randInt(5, 40) })),
    byChannel: ["direct", "referral", "search"].map((c) => ({ name: c, value: randInt(20, 100) })),
  };
}

function makeHealth(): SystemHealth {
  const services: ServiceHealth[] = [
    { name: "api", status: "operational", latencyMs: 45 },
    { name: "realtime", status: "operational", latencyMs: 22 },
    { name: "storage", status: "degraded", latencyMs: 120 },
    { name: "auth", status: "operational", latencyMs: 60 },
  ];
  return {
    latencyMs: 62,
    history: [45, 48, 44, 46, 62, 55, 58],
    uptime: 99.8,
    errorRate: 0.4,
    rps: 120,
    queueDepth: 3,
    services,
    checkedAt: NOW,
  };
}

type DemoStore = {
  getOverview: () => { kpis: Kpi[]; quick: any; traffic: DailyPoint[]; topEntries: Entry[]; recentOrders: Order[] };
  listEntries: () => Entry[];
  updateEntries: (ids: string[], patch: Partial<Entry>) => Entry[];
  deleteEntries: (ids: string[]) => void;
  listOrders: () => Order[];
  updateOrders: (ids: string[], patch: Partial<Order>) => Order[];
  listUsers: () => User[];
  updateUsers: (ids: string[], patch: Partial<User>) => User[];
  deleteUsers: (ids: string[]) => void;
  listActivity: () => ActivityLog[];
  listNotifications: () => AppNotification[];
  markNotifications: (ids: string[] | "all", read?: boolean) => void;
  clearNotifications: () => void;
  getAnalytics: (range: DateRange) => Analytics;
  getHealth: () => SystemHealth;
  subscribe: (onEvent: (e: SyncEvent) => void, onStatus: (s: SyncStatus) => void) => () => void;
};

let storeState: DemoStore | null = null;

export function buildDemoStore(): DemoStore {
  const users = makeUsers(18);
  const entries = makeEntries(42, users);
  const orders = makeOrders(26, users);
  const activity = makeActivity(30, users, entries, orders);
  const notifications = makeNotifications(12, users);
  const analyticsCache = new Map<string, Analytics>();

  const set = <T,>(arr: T[], ids: string[], patch: Partial<T>): T[] => {
    const setIds = new Set(ids);
    return arr.map((item) => (setIds.has(String((item as any).id)) ? { ...item, ...patch } as T : item));
  };

  storeState = {
    getOverview: () => ({
      kpis: makeKpis(users, entries, orders),
      quick: quickStats(users, entries, orders),
      traffic: makeTraffic(14),
      topEntries: entries.slice(0, 6),
      recentOrders: orders.slice(0, 6),
    }),
    listEntries: () => [...entries],
    updateEntries: (ids, patch) => {
      const next = set(entries, ids, patch);
      entries.length = 0;
      entries.push(...next);
      return [...next];
    },
    deleteEntries: (ids) => {
      const setIds = new Set(ids);
      entries.length = 0;
      entries.push(...entries.filter((e) => !setIds.has(e.id)));
    },
    listOrders: () => [...orders],
    updateOrders: (ids, patch) => {
      const next = set(orders, ids, patch);
      orders.length = 0;
      orders.push(...next);
      return [...next];
    },
    listUsers: () => [...users],
    updateUsers: (ids, patch) => {
      const next = set(users, ids, patch);
      users.length = 0;
      users.push(...next);
      return [...next];
    },
    deleteUsers: (ids) => {
      const setIds = new Set(ids);
      users.length = 0;
      users.push(...users.filter((u) => !setIds.has(u.id)));
    },
    listActivity: () => [...activity],
    listNotifications: () => [...notifications],
    markNotifications: (ids, read = true) => {
      const target = ids === "all" ? notifications : notifications.filter((n) => ids.includes(n.id));
      target.forEach((n) => { n.read = read; });
    },
    clearNotifications: () => {
      notifications.length = 0;
    },
    getAnalytics: (range) => {
      const key = `${range.from}|${range.to}`;
      let cached = analyticsCache.get(key);
      if (!cached) { cached = makeAnalytics(range); analyticsCache.set(key, cached); }
      return cached;
    },
    getHealth: () => makeHealth(),
    subscribe: () => {
      // Demo mode has no live push channel; callers report status "demo" themselves.
      return () => {};
    },
  };
  return storeState;
}

export function getDemoStore(): DemoStore {
  if (!storeState) buildDemoStore();
  return storeState!;
}

export function resetDemoStore(): void {
  storeState = null;
  getDemoStore();
}
