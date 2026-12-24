"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import {
  CHART_COLORS,
  ChartTooltip,
  axisProps,
  fmtMoney,
  gridProps,
  tickCompact,
  tickDate,
  tickMoney,
} from "@/components/charts/chart-kit";
import { Button, PageHeader, Panel, PanelHeader, Segmented, Skeleton } from "@/components/ui/primitives";

const TrafficChart = dynamic(() => import("@/components/charts/traffic-chart"), {
  ssr: false,
  loading: () => <Skeleton className="h-[260px] w-full" />,
});

export type AnalyticsOrder = {
  id: string;
  order_number: string;
  customer_name: string | null;
  status: string;
  total_bdt: number | null;
  payment_method: string | null;
  district: string | null;
  created_at: string;
};

type SeriesPoint = { date: string; revenue: number; orders: number; avg: number };
type NameCount = { name: string; value: number };
type RangeDays = "7" | "30" | "90";

type WindowTotals = {
  revenue: number;
  orders: number;
  customers: number;
  avg: number;
  pendingVerify: number;
  codPending: number;
};

type AnalyticsModel = {
  series: SeriesPoint[];
  totals: WindowTotals;
  prev: WindowTotals;
  byPayment: NameCount[];
  byStatus: NameCount[];
  byDistrict: NameCount[];
  byTier: NameCount[];
  fromKey: string;
  toKey: string;
};

const STATUS_LABEL: Record<string, string> = {
  payment_pending_verification: "Verification",
  payment_verified: "Verified",
  cod_pending: "COD pending",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_LABEL: Record<string, string> = {
  bkash: "bKash",
  nagad: "Nagad",
  cod: "Cash on delivery",
};

const TIER_LABELS = ["Under ৳500", "৳500–৳999", "৳1,000–৳2,499", "৳2,500+"];

function dayKeyOf(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function keyList(days: number, endOffset: number) {
  const today = new Date();
  const out: string[] = [];
  for (let i = days - 1 + endOffset; i >= endOffset; i--) {
    out.push(dayKeyOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)));
  }
  return out;
}

function paymentName(m: string | null) {
  const k = (m ?? "").toLowerCase();
  if (PAYMENT_LABEL[k]) return PAYMENT_LABEL[k];
  if (!k) return "Unknown";
  return k.charAt(0).toUpperCase() + k.slice(1);
}

function tierOf(total: number) {
  if (total < 500) return 0;
  if (total < 1000) return 1;
  if (total < 2500) return 2;
  return 3;
}

function sortDesc(map: Map<string, number>): NameCount[] {
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
}

type Acc = { revenue: number; orders: number; customers: Set<string>; pendingVerify: number; codPending: number };

function blankAcc(): Acc {
  return { revenue: 0, orders: 0, customers: new Set<string>(), pendingVerify: 0, codPending: 0 };
}

function addTo(acc: Acc, o: AnalyticsOrder, total: number) {
  acc.revenue += total;
  acc.orders += 1;
  const ck = (o.customer_name ?? "").trim().toLowerCase();
  if (ck) acc.customers.add(ck);
  if (o.status === "payment_pending_verification") acc.pendingVerify += 1;
  if (o.status === "cod_pending") acc.codPending += 1;
}

function finalize(acc: Acc): WindowTotals {
  return {
    revenue: acc.revenue,
    orders: acc.orders,
    customers: acc.customers.size,
    avg: acc.orders > 0 ? acc.revenue / acc.orders : 0,
    pendingVerify: acc.pendingVerify,
    codPending: acc.codPending,
  };
}

function buildAnalytics(orders: AnalyticsOrder[], days: number): AnalyticsModel {
  const curKeys = keyList(days, 0);
  const prevKeys = keyList(days, days);
  const curSet = new Set(curKeys);
  const prevSet = new Set(prevKeys);

  const bucket = new Map<string, { revenue: number; orders: number }>();
  for (const k of curKeys) bucket.set(k, { revenue: 0, orders: 0 });

  const curAcc = blankAcc();
  const prevAcc = blankAcc();
  const paymentMap = new Map<string, number>();
  const statusMap = new Map<string, number>();
  const districtMap = new Map<string, number>();
  const tierCounts = [0, 0, 0, 0];

  for (const o of orders) {
    const t = new Date(o.created_at);
    if (Number.isNaN(t.getTime())) continue;
    const k = dayKeyOf(t);
    const total = Number(o.total_bdt) || 0;

    if (curSet.has(k)) {
      addTo(curAcc, o, total);
      const b = bucket.get(k);
      if (b) {
        b.revenue += total;
        b.orders += 1;
      }
      const pm = paymentName(o.payment_method);
      paymentMap.set(pm, (paymentMap.get(pm) ?? 0) + 1);
      const sl = STATUS_LABEL[o.status] ?? o.status;
      statusMap.set(sl, (statusMap.get(sl) ?? 0) + 1);
      const dn = (o.district ?? "").trim() || "Unknown";
      districtMap.set(dn, (districtMap.get(dn) ?? 0) + 1);
      tierCounts[tierOf(total)] += 1;
    } else if (prevSet.has(k)) {
      addTo(prevAcc, o, total);
    }
  }

  const series: SeriesPoint[] = curKeys.map((k) => {
    const b = bucket.get(k) ?? { revenue: 0, orders: 0 };
    return {
      date: k,
      revenue: b.revenue,
      orders: b.orders,
      avg: b.orders > 0 ? b.revenue / b.orders : 0,
    };
  });

  return {
    series,
    totals: finalize(curAcc),
    prev: finalize(prevAcc),
    byPayment: sortDesc(paymentMap),
    byStatus: sortDesc(statusMap),
    byDistrict: sortDesc(districtMap).slice(0, 6),
    byTier: TIER_LABELS.map((name, i) => ({ name, value: tierCounts[i] })).filter((x) => x.value > 0),
    fromKey: curKeys[0] ?? "",
    toKey: curKeys[curKeys.length - 1] ?? "",
  };
}

function deltaPct(cur: number, prev: number): number | null {
  if (prev <= 0) return null;
  return ((cur - prev) / prev) * 100;
}

function MetricTile({ label, value, delta }: { label: string; value: string; delta: number | null }) {
  return (
    <Panel cut className="p-4">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-dim)]">{label}</p>
      <p className="mt-2 font-display text-[30px] leading-none text-[var(--color-web)]">{value}</p>
      <p className="mt-2">
        {delta === null ? (
          <span className="font-mono text-[10px] text-[var(--color-dim)]">— no prior data</span>
        ) : (
          <span
            className="inline-flex items-center gap-0.5 font-mono text-[10px]"
            style={{ color: delta >= 0 ? "#2ee6a6" : "#ff4d6d" }}
          >
            {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(delta).toFixed(1)}% vs prev
          </span>
        )}
      </p>
    </Panel>
  );
}

function ChartCard({
  kicker,
  title,
  className,
  children,
}: {
  kicker: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Panel cut notch className={`p-5 ${className ?? ""}`}>
      <PanelHeader kicker={kicker} title={title} />
      <div className="mt-4">{children}</div>
    </Panel>
  );
}

function Donut({ data }: { data: NameCount[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) {
    return (
      <div className="flex h-[190px] items-center justify-center text-center font-mono text-[11px] text-[var(--color-dim)]">
        No orders in this window.
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-[190px] w-[190px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none">
              {data.map((d, i) => (
                <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl leading-none">{total.toLocaleString("en-US")}</span>
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--color-dim)]">orders</span>
        </div>
      </div>
      <ul className="w-full min-w-0 space-y-1.5">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 font-mono text-[11px]">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
            <span className="min-w-0 flex-1 truncate text-[var(--color-muted)]">{d.name}</span>
            <span className="text-[var(--color-web)]">{d.value}</span>
            <span className="w-10 text-right text-[var(--color-dim)]">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AnalyticsPanel({
  orders,
  loading,
  viewTabs,
}: {
  orders: AnalyticsOrder[];
  loading: boolean;
  viewTabs?: ReactNode;
}) {
  const [days, setDays] = useState<RangeDays>("30");
  const a = useMemo(() => buildAnalytics(orders, Number(days)), [orders, days]);

  const handleCsv = () => {
    const rows: (string | number)[][] = [["date", "revenue_bdt", "orders", "avg_order_value_bdt"]];
    for (const p of a.series) rows.push([p.date, Math.round(p.revenue), p.orders, Math.round(p.avg)]);
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `mythoria-analytics-${days}d-${a.toKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHeader
        issue="Issue #04 · Analytics"
        title="Pattern Recognition"
        description="Multi-day trends across orders, revenue and districts — computed live from the orders table."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {viewTabs}
            <Segmented<RangeDays>
              value={days}
              onChange={(v) => setDays(v)}
              layoutId="an-range"
              options={[
                { value: "7", label: "7D" },
                { value: "30", label: "30D" },
                { value: "90", label: "90D" },
              ]}
            />
            <Button variant="outline" size="sm" onClick={handleCsv}>
              <Download size={14} />
              <span className="ml-1.5">CSV</span>
            </Button>
          </div>
        }
      />

      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--color-dim)]">
          <span>
            Window {a.fromKey} → {a.toKey}
          </span>
          <span>·</span>
          <span>{a.totals.orders} orders in window</span>
          <span>·</span>
          <span>{orders.length} orders on record</span>
        </div>

        {!loading && a.totals.orders === 0 && (
          <Panel cut className="p-4">
            <p className="font-mono text-[12px] leading-relaxed text-[var(--color-muted)]">
              No orders landed in this {days}-day window. Every tile and chart below shows zeros because the live orders
              table has nothing in this range — nothing is mocked.
            </p>
          </Panel>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <MetricTile label="Revenue" value={fmtMoney(a.totals.revenue)} delta={deltaPct(a.totals.revenue, a.prev.revenue)} />
          <MetricTile label="Orders" value={a.totals.orders.toLocaleString("en-US")} delta={deltaPct(a.totals.orders, a.prev.orders)} />
          <MetricTile label="Customers" value={a.totals.customers.toLocaleString("en-US")} delta={deltaPct(a.totals.customers, a.prev.customers)} />
          <MetricTile label="Avg order value" value={fmtMoney(a.totals.avg)} delta={deltaPct(a.totals.avg, a.prev.avg)} />
          <MetricTile label="Need verification" value={a.totals.pendingVerify.toLocaleString("en-US")} delta={deltaPct(a.totals.pendingVerify, a.prev.pendingVerify)} />
          <MetricTile label="COD pending" value={a.totals.codPending.toLocaleString("en-US")} delta={deltaPct(a.totals.codPending, a.prev.codPending)} />
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <ChartCard kicker="Daily revenue" title="Revenue Flow" className="xl:col-span-8">
            <div className="h-[260px] w-full">
              <TrafficChart data={a.series} metric="revenue" />
            </div>
          </ChartCard>
          <ChartCard kicker="Share of orders" title="Payment Mix" className="xl:col-span-4">
            <Donut data={a.byPayment} />
          </ChartCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <ChartCard kicker="Ticket size trend" title="Avg Order Value per Day" className="xl:col-span-6">
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={a.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={24} />
                  <YAxis width={54} {...axisProps} tickFormatter={tickMoney} />
                  <Tooltip
                    cursor={{ stroke: "rgba(255,255,255,0.14)", strokeDasharray: "3 3" }}
                    content={(p: any) => <ChartTooltip {...p} dateLabel currency valueName="Avg value" />}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg"
                    name="Avg value"
                    stroke="var(--accent-2)"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 3.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
          <ChartCard kicker="Daily volume" title="Orders per Day" className="xl:col-span-6">
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={a.series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={24} />
                  <YAxis width={36} {...axisProps} tickFormatter={tickCompact} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    content={(p: any) => <ChartTooltip {...p} dateLabel valueName="Orders" />}
                  />
                  <Bar dataKey="orders" name="Orders" fill="var(--accent)" radius={3} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="grid gap-5 xl:grid-cols-12">
          <ChartCard kicker="Order pipeline" title="Status Mix" className="xl:col-span-4">
            <Donut data={a.byStatus} />
          </ChartCard>
          <ChartCard kicker="Ticket bands" title="Order Value Tiers" className="xl:col-span-4">
            <Donut data={a.byTier} />
          </ChartCard>
          <ChartCard kicker="Where orders land" title="Top Districts" className="xl:col-span-4">
            {a.byDistrict.length === 0 ? (
              <p className="py-10 text-center font-mono text-[11px] text-[var(--color-dim)]">No districts in this window.</p>
            ) : (
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={a.byDistrict} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 8 }}>
                    <CartesianGrid {...gridProps} horizontal={false} vertical />
                    <XAxis type="number" {...axisProps} tickFormatter={tickCompact} allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={92}
                      {...axisProps}
                      tickFormatter={(v: string) => (v.length > 13 ? `${v.slice(0, 12)}…` : v)}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.04)" }}
                      content={(p: any) => <ChartTooltip {...p} valueName="Orders" />}
                    />
                    <Bar dataKey="value" name="Orders" radius={3} maxBarSize={16}>
                      {a.byDistrict.map((d, i) => (
                        <Cell key={d.name} fill={i === 0 ? "var(--accent)" : i < 3 ? "var(--accent-2)" : "rgba(238,241,248,0.25)"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </ChartCard>
        </div>
      </div>
    </>
  );
}
