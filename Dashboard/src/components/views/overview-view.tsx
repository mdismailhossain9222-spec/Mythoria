"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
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
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Sparkline } from "@/components/ui/sparkline";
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

function DeltaChip({ delta }: { delta: number | null }) {
  if (delta === null) {
    return <span className="mb-0.5 font-mono text-[10px] text-[var(--color-dim)]">— no prior data</span>;
  }
  return (
    <span
      className="mb-0.5 inline-flex items-center gap-0.5 font-mono text-[10px]"
      style={{ color: delta >= 0 ? "#2ee6a6" : "#ff4d6d" }}
    >
      {delta >= 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
      {Math.abs(delta).toFixed(1)}%
    </span>
  );
}

function HeroCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-white/10 bg-white/[0.03] px-3 py-2.5">
      <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--color-dim)]">{label}</p>
      <p className="mt-1 font-display text-[18px] leading-none text-[var(--color-web)]">{value}</p>
    </div>
  );
}

function StatCard({
  index,
  label,
  value,
  format,
  caption,
  series,
  barPct,
  delta,
}: {
  index: string;
  label: string;
  value: number;
  format: (n: number) => string;
  caption: string;
  series?: number[];
  barPct?: number;
  delta?: number | null;
}) {
  return (
    <Panel cut notch halftone className="relative p-5">
      <span className="pointer-events-none absolute right-3 top-2 font-display text-[44px] leading-none text-white/5">
        {index}
      </span>
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-dim)]">{label}</p>
      <div className="mt-2 flex items-end gap-2">
        <span className="font-display text-[26px] leading-none text-[var(--color-web)]">
          <AnimatedNumber value={value} format={format} />
        </span>
        {delta !== undefined && <DeltaChip delta={delta} />}
      </div>
      {series && series.length > 0 ? (
        <div className="mt-3">
          <Sparkline data={series} className="h-11 w-full" />
        </div>
      ) : barPct !== undefined ? (
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.max(0, Math.min(100, barPct * 100)).toFixed(1)}%`, background: "var(--accent)" }}
          />
        </div>
      ) : null}
      <p className="mt-2 font-mono text-[10px] text-[var(--color-dim)]">{caption}</p>
    </Panel>
  );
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

  const orderValue = useMemo(
    () => orders.reduce((sum, o) => sum + (Number(o.total_bdt) || 0), 0),
    [orders]
  );

  const series30 = useMemo(() => buildSeries(orders, 30), [orders]);
  const series60 = useMemo(() => buildSeries(orders, 60), [orders]);
  const last7 = series30.slice(-7);
  const prev7 = series60.slice(-14, -7);
  const last7Orders = last7.reduce((s, p) => s + p.orders, 0);
  const last7Revenue = last7.reduce((s, p) => s + p.revenue, 0);
  const prev7Orders = prev7.reduce((s, p) => s + p.orders, 0);
  const prev7Revenue = prev7.reduce((s, p) => s + p.revenue, 0);
  const last7Avg = last7Orders > 0 ? last7Revenue / last7Orders : 0;

  const districts = useMemo(
    () => new Set(orders.map((o) => (o.district ?? "").trim()).filter(Boolean)).size,
    [orders]
  );

  const statusCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const o of orders) m[o.status] = (m[o.status] ?? 0) + 1;
    return m;
  }, [orders]);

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

  const pct = (cur: number, prev: number) => (prev > 0 ? ((cur - prev) / prev) * 100 : null);
  const pctOf = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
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

  if (view === "analytics") {
    return <AnalyticsPanel orders={orders} loading={loading} viewTabs={viewTabs} />;
  }

  return (
    <>
      <PageHeader
        issue="Issue #01 · Overview"
        title="Mission control"
        description="Live operations for the Mythoria storefront — every number below is computed from the orders table."
        actions={viewTabs}
      />

      <div className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-12">
          <Panel cut notch halftone className="relative p-6 sm:p-8 xl:col-span-8">
            <span className="sfx font-comic absolute right-5 top-5 rotate-[-6deg] text-sm" style={{ color: "var(--accent)" }}>
              THWIP!
            </span>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-dim)]">
              Issue #01 · Mythoria · {clock}
            </p>
            <h1 className="masked-heading mt-3 font-display text-[36px] leading-[0.95] sm:text-[44px]">
              {greeting(hour)}, Admin.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--color-muted)]">
              {needVerification > 0
                ? `${needVerification} payment${needVerification === 1 ? "" : "s"} ${
                    needVerification === 1 ? "is" : "are"
                  } waiting for verification and ${codPending} COD order${codPending === 1 ? "" : "s"} sit in the dispatch queue. Orders worth ${formatBdt(
                    orderValue
                  )} are on the board right now.`
                : `Nothing is waiting for payment verification. ${codPending} COD order${
                    codPending === 1 ? "" : "s"
                  } sit in the dispatch queue — orders worth ${formatBdt(orderValue)} are on the board right now.`}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button variant="primary" size="md" onClick={() => router.push("/orders")}>
                Review queue
              </Button>
              <Button variant="outline" size="md" onClick={() => goView("analytics")}>
                Open analytics
              </Button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <HeroCell label="Orders · 7d" value={last7Orders.toLocaleString("en-US")} />
              <HeroCell label="Revenue · 7d" value={formatBdt(last7Revenue)} />
              <HeroCell label="Avg order value · 7d" value={formatBdt(last7Avg)} />
              <HeroCell label="Districts" value={districts.toLocaleString("en-US")} />
            </div>
          </Panel>

          <Panel cut notch className="p-5 xl:col-span-4">
            <PanelHeader
              kicker="Realtime radar"
              title="Spider-Sense"
              action={
                <span className="sfx font-comic text-xs" style={{ color: "var(--accent-2)" }}>
                  TINGLE
                </span>
              }
            />
            <SpiderSense
              axes={STATUS_ORDER.map((s) => ({ label: STATUS_LABEL[s] ?? s, value: total > 0 ? (statusCounts[s] ?? 0) / total : 0, display: String(statusCounts[s] ?? 0) }))}
            />
            <p className="mt-3 font-mono text-[10px] text-[var(--color-dim)]">
              Live order statuses only — no synthetic traffic.
            </p>
          </Panel>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard
            index="01"
            label="Total Orders"
            value={total}
            format={(n) => Math.round(n).toLocaleString("en-US")}
            caption={`7d: ${last7Orders} orders`}
            series={last7.map((p) => p.orders)}
            delta={pct(last7Orders, prev7Orders)}
          />
          <StatCard
            index="02"
            label="Order Value"
            value={orderValue}
            format={(n) => `৳${Math.round(n).toLocaleString("en-US")}`}
            caption={`7d: ${formatBdt(last7Revenue)}`}
            series={last7.map((p) => p.revenue)}
            delta={pct(last7Revenue, prev7Revenue)}
          />
          <StatCard
            index="03"
            label="Need Verification"
            value={needVerification}
            format={(n) => String(Math.round(n))}
            caption={`${pctOf(needVerification, total)}% of live orders`}
            barPct={total > 0 ? needVerification / total : 0}
          />
          <StatCard
            index="04"
            label="COD Pending"
            value={codPending}
            format={(n) => String(Math.round(n))}
            caption={`${pctOf(codPending, total)}% of live orders`}
            barPct={total > 0 ? codPending / total : 0}
          />
          <StatCard
            index="05"
            label="Delivered"
            value={delivered}
            format={(n) => String(Math.round(n))}
            caption={`${pctOf(delivered, total)}% of live orders`}
            barPct={total > 0 ? delivered / total : 0}
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <Panel cut notch halftone className="p-5 sm:p-6 xl:col-span-8">
            <PanelHeader
              kicker="30-day trajectory"
              title="Daily Performance"
              action={
                <Segmented<MetricKey>
                  value={metric}
                  onChange={(v) => setMetric(v)}
                  layoutId="ov-metric"
                  options={[
                    { value: "revenue", label: "Revenue" },
                    { value: "orders", label: "Orders" },
                    { value: "avg", label: "Avg value" },
                  ]}
                />
              }
            />
            <div className="mt-4 h-[320px] w-full">
              {loading ? (
                <Skeleton className="h-full w-full" />
              ) : orders.length === 0 ? (
                <EmptyState
                  title="No live orders yet"
                  body="Place a test order from the storefront and this chart will light up with real numbers."
                />
              ) : (
                <TrafficChart data={series30} metric={metric} />
              )}
            </div>
          </Panel>

          <Panel cut notch className="p-5 xl:col-span-4">
            <PanelHeader
              kicker="Live wire"
              title="Activity Feed"
              action={
                <Link
                  href="/audit"
                  className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)] transition-colors hover:text-[var(--color-web)]"
                >
                  Audit →
                </Link>
              }
            />
            <div className="mt-3 max-h-[340px] space-y-2.5 overflow-hidden [mask-image:linear-gradient(to_bottom,black_82%,transparent)]">
              {wire.length === 0 ? (
                <EmptyState title="No activity yet" body="Status changes on orders will appear here in real time." />
              ) : (
                wire.map((w) => (
                  <div key={w.id} className="flex items-start gap-2.5">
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

        <div className="grid gap-5 xl:grid-cols-12">
          <Panel cut notch className="p-5 xl:col-span-4">
            <PanelHeader kicker="Payment routes" title="Payment Split" />
            <div className="mt-4 space-y-3">
              {paymentRows.length === 0 ? (
                <p className="font-mono text-[11px] text-[var(--color-dim)]">No payments recorded yet.</p>
              ) : (
                paymentRows.map((p, i) => {
                  const share = total > 0 ? p.count / total : 0;
                  return (
                    <div key={p.method}>
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[var(--color-muted)]">{paymentLabel(p.method)}</span>
                        <span className="text-[var(--color-web)]">
                          {p.count} · {Math.round(share * 100)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(2, share * 100).toFixed(1)}%`,
                            background: i === 0 ? "var(--accent)" : `rgba(238,241,248,${0.45 - Math.min(0.25, i * 0.08)})`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>

          <Panel cut notch className="p-5 xl:col-span-4">
            <PanelHeader kicker="Leaderboard" title="Top Districts" />
            <div className="mt-4 space-y-3">
              {districtRows.length === 0 ? (
                <p className="font-mono text-[11px] text-[var(--color-dim)]">No districts on record yet.</p>
              ) : (
                districtRows.map((d, i) => {
                  const share = d.count / Math.max(1, districtRows[0].count);
                  return (
                    <div key={d.name} className="flex items-center gap-3">
                      <span className="font-display w-5 text-right text-[16px] text-[var(--color-dim)]">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-[11px] text-[var(--color-muted)]">{d.name}</span>
                          <span className="font-mono text-[11px] text-[var(--color-web)]">{d.count}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.max(3, share * 100).toFixed(1)}%`,
                              background: i === 0 ? "var(--accent)" : i < 3 ? "var(--accent-2)" : "rgba(238,241,248,0.25)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>

          <Panel cut notch className="p-5 xl:col-span-4">
            <PanelHeader
              kicker="Latest drops"
              title="Recent Orders"
              action={
                <Link
                  href="/orders"
                  className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-muted)] transition-colors hover:text-[var(--color-web)]"
                >
                  All →
                </Link>
              }
            />
            <div className="mt-3 space-y-2.5">
              {recent.length === 0 ? (
                <p className="font-mono text-[11px] text-[var(--color-dim)]">
                  {loading ? "Loading orders…" : "No orders on record yet."}
                </p>
              ) : (
                recent.map((o) => {
                  const name = o.customer_name?.trim() || "Guest";
                  return (
                    <div
                      key={o.id}
                      className="flex items-center gap-2.5 rounded-[10px] border border-white/5 bg-white/[0.02] px-3 py-2.5"
                    >
                      <span
                        className="font-comic flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-black"
                        style={{ background: hueOf(name) }}
                      >
                        {initialsOf(name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] text-[var(--color-web)]">{name}</p>
                        <p className="truncate font-mono text-[10px] text-[var(--color-dim)]">
                          {o.order_number} · {timeAgo(o.created_at, nowMs)}
                          {o.district ? ` · ${o.district}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="font-display text-[14px] leading-none text-[var(--color-web)]">
                          {formatBdt(o.total_bdt)}
                        </span>
                        <StatusChip status={o.status} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>
        </div>

        <p className="pt-1 text-center font-mono text-[10px] tracking-[0.16em] text-[var(--color-dim)]">
          With great data comes great responsibility.
        </p>
      </div>
    </>
  );
}
