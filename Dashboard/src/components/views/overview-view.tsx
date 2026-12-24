"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Command, Eye, Flag, MapPin, PackageCheck, Package } from "lucide-react";
import { createBrowserClient } from "@/lib/supabase/client";
import {
  Button,
  EmptyState,
  PageHeader,
  Panel,
  PanelHeader,
  Pill,
  Segmented,
  Skeleton,
} from "@/components/ui/primitives";
import { Avatar } from "@/components/ui/primitives";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Sparkline } from "@/components/ui/sparkline";
import { WebEmblem } from "@/components/brand/web-emblem";
import { SpiderSense } from "@/components/widgets/spider-sense";

const TrafficChart = dynamic(() => import("@/components/charts/traffic-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

const AnalyticsPanel = dynamic(() => import("@/components/views/analytics-panel"), {
  ssr: false,
  loading: () => (
    <div className="space-y-4">
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>
  ),
});

type OrderRow = {
  id: string;
  order_number: string;
  customer_name: string | null;
  status: string;
  total_bdt: number | null;
  payment_method: string | null;
  district: string | null;
  created_at: string;
};

type AuditRow = {
  id: string;
  order_id: string | null;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by: string | null;
  created_at: string;
};

type ViewMode = "overview" | "analytics";
type MetricKey = "revenue" | "orders" | "avg";
type SeriesPoint = { date: string; revenue: number; orders: number; avg: number };

const STATUS_ORDER = [
  "payment_pending_verification",
  "payment_verified",
  "cod_pending",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const STATUS_LABEL: Record<string, string> = {
  payment_pending_verification: "Verify",
  payment_verified: "Verified",
  cod_pending: "COD",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_TONE: Record<string, string> = {
  payment_pending_verification: "amber",
  payment_verified: "green",
  cod_pending: "blue",
  shipped: "cyan",
  delivered: "green",
  cancelled: "red",
};

const AVATAR_HUES = ["#ff1f3d", "#2d8cff", "#ffb020", "#22e3ff", "#2ee6a6", "#ff3ea5", "#8d92ab"];

function formatBdt(n: number | null | undefined) {
  return `৳${Math.round(Number(n) || 0).toLocaleString("en-US")}`;
}

function dayKeyOf(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function buildSeries(orders: OrderRow[], days: number): SeriesPoint[] {
  const today = new Date();
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(dayKeyOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)));
  }
  const bucket = new Map<string, { revenue: number; orders: number }>();
  for (const k of keys) bucket.set(k, { revenue: 0, orders: 0 });
  for (const o of orders) {
    const t = new Date(o.created_at);
    if (Number.isNaN(t.getTime())) continue;
    const b = bucket.get(dayKeyOf(t));
    if (!b) continue;
    b.revenue += Number(o.total_bdt) || 0;
    b.orders += 1;
  }
  return keys.map((k) => {
    const b = bucket.get(k) ?? { revenue: 0, orders: 0 };
    return { date: k, revenue: b.revenue, orders: b.orders, avg: b.orders > 0 ? b.revenue / b.orders : 0 };
  });
}

function timeAgo(iso: string, now: number) {
  if (!now) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const s = Math.max(0, Math.floor((now - t) / 1000));
  if (s < 60) return "JUST NOW";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}M AGO`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}H AGO`;
  return `${Math.floor(h / 24)}D AGO`;
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hueOf(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_HUES[h % AVATAR_HUES.length];
}

function hueNum(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h % 360;
}

function greeting(hour: number) {
  if (hour < 5) return "Late watch";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function paymentLabel(m: string | null) {
  const k = (m ?? "").toLowerCase();
  if (!k) return "Unknown";
  if (k === "cod") return "Cash on delivery";
  if (k === "bkash") return "bKash";
  if (k === "nagad") return "Nagad";
  return k.charAt(0).toUpperCase() + k.slice(1);
}

function StatusChip({ status }: { status: string }) {
  return (
    <Pill tone={(STATUS_TONE[status] ?? "gray") as any} dot>
      {STATUS_LABEL[status] ?? status}
    </Pill>
  );
}

function Clock() {
  const [t, setT] = useState<string>("");
  useEffect(() => {
    const tick = () => setT(new Date().toLocaleTimeString("en-US", { hour12: false }));
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);
  return <span className="font-mono tabular-nums">{t || "--:--:--"}</span>;
}

export default function OverviewView() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(0);
  const [view, setView] = useState<ViewMode>("overview");
  const [metric, setMetric] = useState<MetricKey>("revenue");

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "analytics") setView("analytics");
  }, []);

  useEffect(() => {
    const supabase = createBrowserClient();
    let active = true;

    const loadOrders = async () => {
      const { data } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, status, total_bdt, payment_method, district, created_at")
        .order("created_at", { ascending: false });
      if (active) {
        setOrders((data as OrderRow[] | null) ?? []);
        setLoading(false);
      }
    };

    const loadAudit = async () => {
      const { data } = await supabase
        .from("admin_audit")
        .select("id, order_id, field, old_value, new_value, changed_by, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (active) setAudit((data as AuditRow[] | null) ?? []);
    };

    void loadOrders();
    void loadAudit();

    const channel = supabase
      .channel("overview-orders")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void loadOrders();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "admin_audit" }, () => {
        void loadAudit();
      })
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const goView = useCallback((next: ViewMode) => {
    setView(next);
    window.history.replaceState(null, "", next === "analytics" ? "/?view=analytics" : "/");
  }, []);

  const total = orders.length;
  const needVerification = useMemo(
    () => orders.filter((o) => o.status === "payment_pending_verification").length,
    [orders]
  );
  const codPending = useMemo(() => orders.filter((o) => o.status === "cod_pending").length, [orders]);
  const delivered = useMemo(() => orders.filter((o) => o.status === "delivered").length, [orders]);
  const shipped = useMemo(() => orders.filter((o) => o.status === "shipped").length, [orders]);
  const verified = useMemo(() => orders.filter((o) => o.status === "payment_verified").length, [orders]);
  const cancelled = useMemo(() => orders.filter((o) => o.status === "cancelled").length, [orders]);

  const orderValue = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total_bdt) || 0), 0),
    [orders]
  );

  const districts = useMemo(
    () => new Set(orders.map((o) => (o.district ?? "").trim()).filter(Boolean)).size,
    [orders]
  );

  const uniqueCustomers = useMemo(() => new Set(orders.map((o) => (o.customer_name ?? "").trim().toLowerCase()).filter(Boolean)).size, [orders]);

  const statusCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const o of orders) m[o.status] = (m[o.status] ?? 0) + 1;
    return m;
  }, [orders]);

  const axes = useMemo(() => {
    const safe = (n: number) => (total > 0 ? n / total : 0);
    const paymentMethods = new Set(orders.map((o) => o.payment_method).filter(Boolean)).size;
    return [
      { label: "Verify", value: safe(needVerification), display: String(needVerification) },
      { label: "COD", value: safe(codPending), display: String(codPending) },
      { label: "Delivered", value: safe(delivered), display: String(delivered) },
      { label: "Shipped", value: safe(shipped), display: String(shipped) },
      { label: "Verified", value: safe(verified), display: String(verified) },
      { label: "Cancelled", value: safe(cancelled), display: String(cancelled) },
      { label: "Districts", value: Math.min(1, districts / 64), display: String(districts) },
      { label: "Pay Methods", value: Math.min(1, paymentMethods / 3), display: String(paymentMethods) },
    ];
  }, [total, needVerification, codPending, delivered, shipped, verified, cancelled, districts, orders]);

  const series30 = useMemo(() => buildSeries(orders, 30), [orders]);
  const series60 = useMemo(() => buildSeries(orders, 60), [orders]);
  const last7 = series30.slice(-7);
  const prev7 = series60.slice(-14, -7);
  const last30 = series60.slice(0, 30);
  const prev30 = series60.slice(0, 30);
  const last7Orders = last7.reduce((s, p) => s + p.orders, 0);
  const last7Revenue = last7.reduce((s, p) => s + p.revenue, 0);
  const prev7Orders = prev7.reduce((s, p) => s + p.orders, 0);
  const prev7Revenue = prev7.reduce((s, p) => s + p.revenue, 0);
  const last7Avg = last7Orders > 0 ? last7Revenue / last7Orders : 0;

  const paymentRows = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of orders) {
      const k = o.payment_method ?? "unknown";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return Array.from(m.entries())
      .map(([method, count]) => ({ method, count }))
      .sort((a, b) => b.count - a.count);
  }, [orders]);

  const districtRows = useMemo(() => {
    const m = new Map<string, number>();
    for (const o of orders) {
      const k = (o.district ?? "").trim() || "Unknown";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return Array.from(m.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [orders]);

  const recent = orders.slice(0, 5);

  const orderById = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);

  const wire = useMemo(() => {
    return audit.slice(0, 8).map((a) => {
      const rawActor = a.changed_by ?? "";
      const actor = (rawActor.includes("@") ? rawActor.split("@")[0] : rawActor) || "Admin";
      const order = a.order_id ? orderById.get(a.order_id) : undefined;
      const ref = order?.order_number ?? (a.order_id ? `#${a.order_id.slice(0, 6)}` : "an order");
      const action = a.field === "status" ? `changed status of ${ref}` : `updated ${a.field ?? "a field"} on ${ref}`;
      return {
        id: a.id,
        actor,
        action,
        detail: `${timeAgo(a.created_at, nowMs)} · ${order?.district ?? "—"}`,
        hue: hueOf(actor),
      };
    });
  }, [audit, orderById, nowMs]);

  const hour = nowMs ? new Date(nowMs).getHours() : 9;
  const clock = nowMs ? new Date(nowMs).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "—";

  const viewTabs = (
    <Segmented<ViewMode>
      value={view}
      onChange={(v) => goView(v)}
      layoutId="ov-view"
      options={[
        { value: "overview", label: "Overview" },
        { value: "analytics", label: "Analytics" },
      ]}
    />
  );

  const strip = [
    { icon: Eye, label: "NEED VERIFY", value: needVerification, tone: "text-warn" },
    { icon: Flag, label: "COD PENDING", value: codPending, tone: "text-volt" },
    { icon: PackageCheck, label: "DELIVERED", value: delivered, tone: "text-ok" },
    { icon: MapPin, label: "DISTRICTS", value: districts, tone: "text-cyan" },
  ];

  if (view === "analytics") {
    return <AnalyticsPanel orders={orders} loading={loading} viewTabs={viewTabs} />;
  }

  return (
    <div className="space-y-6">
      {/* Hero row */}
      <div className="grid gap-6 xl:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24 }}
          className="panel cut notch halftone relative overflow-hidden p-6 sm:p-8 xl:col-span-8"
        >
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-24 size-[420px] opacity-[0.07]">
              <WebEmblem className="size-full text-web" spider={false} />
            </div>
            <div className="absolute inset-y-0 right-[28%] w-px rotate-[14deg] bg-white/[0.06]" />
            <div className="absolute bottom-0 left-0 h-1/2 w-full bg-[repeating-linear-gradient(115deg,transparent_0,transparent_14px,rgba(255,255,255,0.018)_14px,rgba(255,255,255,0.018)_15px)]" />
            <div className="scanline absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,var(--accent)_7%,transparent),transparent)]" />
          </div>

          <div className="relative">
            <div className="flex flex-wrap items-center gap-3">
              <span className="kicker">Issue #01 · Mythoria · <Clock /></span>
              <span className="rounded-[3px] bg-ok/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ok ring-1 ring-ok/30">Live data</span>
            </div>
            <motion.div
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: -8 }}
              transition={{ delay: 0.35, type: "spring", stiffness: 300, damping: 12 }}
              className="sfx absolute -top-2 right-0 hidden text-4xl sm:block md:text-5xl"
            >
              THWIP!
            </motion.div>
            <h1 className="masked-heading mt-4 font-display text-[44px] leading-[0.88] tracking-wide sm:text-[68px] lg:text-[80px]">
              {greeting(hour)},<br />
              Admin.
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
              {needVerification > 0
                ? `${needVerification} payment${needVerification === 1 ? "" : "s"} ${needVerification === 1 ? "is" : "are"} waiting for verification and ${codPending} COD order${codPending === 1 ? "" : "s"} sit in the dispatch queue. Orders worth ${formatBdt(orderValue)} are on the board right now.`
                : `Nothing is waiting for payment verification. ${codPending} COD order${codPending === 1 ? "" : "s"} sit in the dispatch queue — orders worth ${formatBdt(orderValue)} are on the board right now.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => router.push("/orders")}>
                Review queue <ArrowRight className="size-4" />
              </Button>
              <Button onClick={() => goView("analytics")}>Open analytics</Button>
              <Button variant="ghost" onClick={() => {
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }));
              }}>
                <Command className="size-3.5" /> K
              </Button>
            </div>

            {/* comic strip quick stats */}
            <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[3px] bg-white/[0.07] sm:grid-cols-4">
              {strip.map((s, i) => (
                <motion.div
                  key={s.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + i * 0.07 }}
                  className="bg-ink-2/90 p-4"
                >
                  <div className="flex items-center gap-1.5">
                    <s.icon className={`size-3.5 ${s.tone}`} />
                    <span className="kicker text-[9.5px]">{s.label}</span>
                  </div>
                  <div className="mt-1.5 font-display text-3xl tabular-nums tracking-wide">{s.value}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, type: "spring", stiffness: 200, damping: 24 }}
          className="panel cut relative flex flex-col overflow-hidden xl:col-span-4"
        >
          <PanelHeader
            kicker="Realtime radar"
            title="Spider-Sense"
            action={<span className="sfx rotate-6 text-lg">TINGLE</span>}
          />
          <div className="flex flex-1 items-center justify-center px-4 py-2">
            <SpiderSense axes={axes} size={320} />
          </div>
          <div className="border-t border-white/[0.06] px-5 py-3 font-mono text-[10.5px] text-dim">
            Composite of order statuses, payment mix and district spread.
          </div>
        </motion.section>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel cut notch halftone relative overflow-hidden p-5">
          <span className="absolute -right-6 -top-6 font-display text-[110px] leading-none text-white/[0.025]">01</span>
          <div className="flex items-center justify-between">
            <span className="kicker">Order Value</span>
          </div>
          <AnimatedNumber value={orderValue} format={(n) => `৳${Math.round(n).toLocaleString("en-US")}`} className="mt-3 block font-display text-[38px] leading-none tracking-wide text-web tabular-nums" />
          <div className="mt-1 font-mono text-[10.5px] text-dim">Last 30 days · prev ৳0</div>
          <Sparkline data={series30.map((p) => p.revenue)} className="mt-4 h-11 w-full" color="var(--accent)" />
        </div>
        <div className="panel cut notch halftone relative overflow-hidden p-5">
          <span className="absolute -right-6 -top-6 font-display text-[110px] leading-none text-white/[0.025]">02</span>
          <div className="flex items-center justify-between">
            <span className="kicker">Total Orders</span>
          </div>
          <AnimatedNumber value={total} format={(n) => Math.round(n).toLocaleString("en-US")} className="mt-3 block font-display text-[38px] leading-none tracking-wide text-web tabular-nums" />
          <div className="mt-1 font-mono text-[10.5px] text-dim">Last 30 days · prev 0</div>
          <Sparkline data={series30.map((p) => p.orders)} className="mt-4 h-11 w-full" color="var(--accent-2)" />
        </div>
        <div className="panel cut notch halftone relative overflow-hidden p-5">
          <span className="absolute -right-6 -top-6 font-display text-[110px] leading-none text-white/[0.025]">03</span>
          <div className="flex items-center justify-between">
            <span className="kicker">Customers</span>
          </div>
          <AnimatedNumber value={uniqueCustomers} format={(n) => Math.round(n).toLocaleString("en-US")} className="mt-3 block font-display text-[38px] leading-none tracking-wide text-web tabular-nums" />
          <div className="mt-1 font-mono text-[10.5px] text-dim">Last 30 days · prev 0</div>
          <Sparkline data={series30.map((p) => 0)} className="mt-4 h-11 w-full" color="var(--accent)" />
        </div>
        <div className="panel cut notch halftone relative overflow-hidden p-5">
          <span className="absolute -right-6 -top-6 font-display text-[110px] leading-none text-white/[0.025]">04</span>
          <div className="flex items-center justify-between">
            <span className="kicker">Avg order value</span>
          </div>
          <AnimatedNumber value={total > 0 ? orderValue / total : 0} format={(n) => `৳${Math.round(n).toLocaleString("en-US")}`} className="mt-3 block font-display text-[38px] leading-none tracking-wide text-web tabular-nums" />
          <div className="mt-1 font-mono text-[10.5px] text-dim">Last 30 days · prev ৳0</div>
          <Sparkline data={series30.map((p) => p.avg)} className="mt-4 h-11 w-full" color="var(--accent-2)" />
        </div>
      </div>

      {/* Traffic + Wire */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel notch className="xl:col-span-8">
          <PanelHeader
            kicker="30-day trajectory"
            title="Daily Performance"
            action={
              <Segmented<MetricKey>
                layoutId="ov-metric"
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "revenue", label: "Revenue" },
                  { value: "orders", label: "Orders" },
                  { value: "avg", label: "Avg value" },
                ]}
              />
            }
          />
          <div className="h-[320px] px-3 pb-4 pt-4">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : orders.length === 0 ? (
              <EmptyState title="No live orders yet" body="Place a test order from the storefront and this chart will light up with real numbers." />
            ) : (
              <TrafficChart data={series30} metric={metric} />
            )}
          </div>
        </Panel>

        <Panel className="flex flex-col xl:col-span-4">
          <PanelHeader
            kicker="Live wire"
            title={
              <span className="flex items-center gap-2">
                Activity Feed
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping-slow rounded-full bg-accent opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-accent" />
                </span>
              </span>
            }
            action={
              <Link href="/audit" className="font-mono text-[10.5px] uppercase tracking-wider text-muted hover:text-accent">
                ALL →
              </Link>
            }
          />
          <div className="max-h-[340px] flex-1 overflow-hidden px-5 pb-3 pt-2 [mask-image:linear-gradient(180deg,black_80%,transparent)]">
            {wire.length === 0 ? (
              <EmptyState title="No activity yet" body="Status changes on orders will appear here in real time." />
            ) : (
              wire.map((w) => (
                <div key={w.id} className="flex items-start gap-2.5 py-2">
                  <span
                    className="font-comic mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-black"
                    style={{ background: w.hue }}
                  >
                    {initialsOf(w.actor)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-[var(--color-web)]">
                      <span className="font-medium">{w.actor}</span>{" "}
                      <span className="text-[var(--color-muted)]">{w.action}</span>
                    </p>
                    <p className="font-mono text-[10px] text-[var(--color-dim)]">{w.detail}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>

      {/* Leaderboards */}
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-12">
        <Panel notch className="xl:col-span-4">
          <PanelHeader kicker="Payment routes" title="Payment Split" />
          <div className="mt-4 space-y-3 px-5 pb-4">
            {paymentRows.length === 0 ? (
              <p className="font-mono text-[11px] text-[var(--color-dim)]">No payments recorded yet.</p>
            ) : (
              paymentRows.map((p, i) => {
                const max = paymentRows[0].count;
                const share = total > 0 ? p.count / total : 0;
                return (
                  <div key={p.method} className="flex items-center gap-3">
                    <span className="w-7 font-display text-2xl text-white/15">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{paymentLabel(p.method)}</span>
                        <span className="font-mono text-xs text-web">{p.count} ({Math.round(share * 100)}%)</span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(p.count / max) * 100}%` }}
                          transition={{ delay: 0.1 * i, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full bg-[linear-gradient(90deg,var(--accent),var(--accent-2))]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Panel>

        <Panel notch className="xl:col-span-4">
          <PanelHeader kicker="Leaderboard" title="Top Districts" />
          <div className="mt-4 space-y-3 px-5 pb-4">
            {districtRows.length === 0 ? (
              <p className="font-mono text-[11px] text-[var(--color-dim)]">No districts on record yet.</p>
            ) : (
              districtRows.map((d, i) => {
                const max = districtRows[0].count;
                return (
                  <div key={d.name} className="flex items-center gap-3">
                    <span className="w-7 font-display text-2xl text-white/15">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{d.name}</span>
                        <span className="font-mono text-xs text-web">{d.count}</span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(d.count / max) * 100}%` }}
                          transition={{ delay: 0.1 * i, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full bg-[linear-gradient(90deg,var(--accent),var(--accent-2))]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Panel>

        <Panel notch className="xl:col-span-4">
          <PanelHeader
            kicker="Latest drops"
            title="Recent Orders"
            action={
              <Link href="/orders" className="font-mono text-[10.5px] uppercase tracking-wider text-muted hover:text-accent">
                ALL →
              </Link>
            }
          />
          <ul className="mt-3 px-5 pb-4">
            {recent.length === 0 ? (
              <p className="font-mono text-[11px] text-[var(--color-dim)]">
                {loading ? "Loading orders…" : "No orders on record yet."}
              </p>
            ) : (
              recent.map((o) => {
                const name = o.customer_name?.trim() || "Guest";
                return (
                  <li key={o.id} className="flex items-center gap-3 border-b border-white/[0.04] py-2.5 last:border-0">
                    <Avatar name={name} hue={hueNum(name)} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{name}</div>
                      <div className="truncate font-mono text-[10px] text-dim">
                        {o.order_number} · {timeAgo(o.created_at, nowMs)}
                        {o.district ? ` · ${o.district}` : ""}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="font-mono text-sm font-semibold">{formatBdt(o.total_bdt)}</span>
                      <StatusChip status={o.status} />
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </Panel>
      </div>

      <div className="flex items-center justify-center gap-2 pt-2 font-mono text-[10px] uppercase tracking-[0.3em] text-dim">
        With great data comes great responsibility
      </div>
    </div>
  );
}
