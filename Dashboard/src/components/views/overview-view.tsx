"use client";

import { useEffect, useState, useRef } from "react";
import { PageHeader } from "@/components/ui/primitives";
import { Panel, StatusPill, EmptyState } from "@/components/ui/primitives";
import { createBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { KpiCard } from "@/components/widgets/kpi-card";
import { SpiderSense } from "@/components/widgets/spider-sense";
import { ActivityFeed } from "@/components/widgets/activity-feed";
import { Sparkline } from "@/components/widgets/sparkline";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  status: string;
  total_bdt: number;
  payment_method: string;
  district: string;
  created_at: string;
};

type AuditRow = {
  id: string;
  order_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  created_at: string;
};

function formatBdt(n: number): string {
  return "৳" + n.toLocaleString("en-US");
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sparklineSVG(points: number[], width = 64, height = 20, color = "currentColor"): string {
  if (!points.length || points.every((p) => p === 0)) return "";
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const stepX = width / (points.length - 1 || 1);
  const path = points
    .map((p, i) => {
      const x = i * stepX;
      const y = height - ((p - min) / range) * (height - 4) - 2;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${path}" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.6"/></svg>`;
}

function areaChartSVG(points: number[], width: number, height: number, color: string): string {
  if (!points.length) return "";
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const stepX = width / (points.length - 1 || 1);
  const line = points
    .map((p, i) => {
      const x = i * stepX;
      const y = height - 4 - ((p - min) / range) * (height - 10);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${line} L${width},${height} L0,${height} Z" fill="url(#area-fill)"/><path d="${line}" fill="none" stroke="${color}" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><defs><linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="${color}" stopOpacity="0.45"/><stop offset="100%" stopColor="${color}" stopOpacity="0"/></linearGradient></defs></svg>`;
}

export default function OverviewView() {
  const supabase = createBrowserClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      const { data: oData, error: oErr } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, status, total_bdt, payment_method, district, created_at")
        .order("created_at", { ascending: false });
      const { data: aData, error: aErr } = await supabase
        .from("admin_audit")
        .select("id, order_id, field, old_value, new_value, changed_by, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      if (!mounted) return;
      if (oErr) {
        setError(oErr.message);
        setOrders([]);
      } else {
        setOrders(oData ?? []);
      }
      if (aErr) {
        setAudit([]);
      } else {
        setAudit(aData ?? []);
      }
      setLoading(false);
    }
    load();

    const channel = supabase.channel("overview-orders").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "orders" },
      () => load()
    );
    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  // ---- Derived from real orders ----
  const total = orders.length;
  const needVerification = orders.filter((o) => o.status === "payment_pending_verification").length;
  const codPending = orders.filter((o) => o.status === "cod_pending").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;
  const orderValue = orders.reduce((sum, o) => sum + o.total_bdt, 0);

  // 14-day chart data - local date keys only
  const dayMap = new Map<string, number>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dayMap.set(formatDayKey(d), 0);
  }
  for (const o of orders) {
    const day = o.created_at.slice(0, 10);
    if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const chartDays = Array.from(dayMap.entries());
  const chartTotal = chartDays.reduce((sum, [, c]) => sum + c, 0);
  const maxCount = Math.max(1, ...chartDays.map(([, c]) => c));

  // Status distribution for spider-sense (6 real statuses)
  const statusOrder = ["payment_pending_verification", "payment_verified", "cod_pending", "shipped", "delivered", "cancelled"];
  const statusCounts: Record<string, number> = {};
  for (const s of statusOrder) statusCounts[s] = 0;
  for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;

  const axes = [
    { label: "PENDING VERIF", value: total ? statusCounts.payment_pending_verification / total : 0, display: String(statusCounts.payment_pending_verification) },
    { label: "VERIFIED", value: total ? statusCounts.payment_verified / total : 0, display: String(statusCounts.payment_verified) },
    { label: "COD", value: total ? statusCounts.cod_pending / total : 0, display: String(statusCounts.cod_pending) },
    { label: "SHIPPED", value: total ? statusCounts.shipped / total : 0, display: String(statusCounts.shipped) },
    { label: "DELIVERED", value: total ? statusCounts.delivered / total : 0, display: String(statusCounts.delivered) },
    { label: "CANCELLED", value: total ? statusCounts.cancelled / total : 0, display: String(statusCounts.cancelled) },
  ];

  // Payment split
  const paymentMethods: Record<string, number> = {};
  for (const o of orders) paymentMethods[o.payment_method] = (paymentMethods[o.payment_method] ?? 0) + 1;
  const paymentEntries = Object.entries(paymentMethods).sort((a, b) => b[1] - a[1]);

  // Top districts (top 5)
  const districtCounts: Record<string, number> = {};
  for (const o of orders) districtCounts[o.district] = (districtCounts[o.district] ?? 0) + 1;
  const topDistricts = Object.entries(districtCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Recent orders (last 5)
  const recent = orders.slice(0, 5);

  // Activity feed (latest 8 audit joined to order_number)
  const orderMap = new Map<string, string>();
  for (const o of orders) orderMap.set(o.id, o.order_number);
  const activity = audit
    .map((a) => ({
      id: a.id,
      actorName: a.changed_by ?? "Admin",
      action: "changed status",
      targetLabel: orderMap.get(a.order_id) ?? a.order_id.slice(0, 8),
      createdAt: a.created_at,
      severity: "info" as const,
      location: a.field,
    }))
    .slice(0, 8);

  // 14-day series for sparklines
  const totalSeries = chartDays.map(([, c]) => c);

  // Order value series (same counts * avg, approximated by count since value not per-day tracked here; use counts)
  const valueSeries = chartDays.map(([, c]) => c);

  return (
    <div className="space-y-6">
      <PageHeader
        issue="Issue #01 · Dashboard"
        title="Overview"
        description="Mission control for Mythoria orders."
      />

      {error && (
        <Panel className="mb-4 notch cut p-4 bg-warn/10 border border-warn/30">
          <div className="text-sm text-warn">{error}</div>
        </Panel>
      )}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Panel className="notch cut p-5">
          <div className="kicker">Total Orders</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-web">{total}</div>
          {total > 0 && (
            <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
              <span dangerouslySetInnerHTML={{ __html: sparklineSVG(totalSeries.slice(-7), 64, 20, "var(--accent)") }} />
              <span className="font-mono">7d: +{totalSeries.slice(-7).reduce((a, b) => a + b, 0)}</span>
            </div>
          )}
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">Need Verification</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-warn">{needVerification}</div>
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">COD Pending</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-volt">{codPending}</div>
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">Delivered</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-ok">{delivered}</div>
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">Order Value</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-accent">{formatBdt(orderValue)}</div>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
            <span dangerouslySetInnerHTML={{ __html: sparklineSVG(valueSeries.slice(-7), 64, 20, "var(--accent-2)") }} />
            <span className="font-mono">7d: {chartDays.length} days</span>
          </div>
        </Panel>
      </div>

      {/* Orders — last 14 days panel */}
      <Panel className="notch cut p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="kicker">Orders (last 14 days)</div>
          <span className="font-mono text-sm text-accent">{chartTotal} orders</span>
        </div>
        <div className="relative h-44">
          <div className="absolute inset-0 flex items-end">
            {[0, 0.25, 0.5, 0.75, 1].map((frac, i) => (
              <div key={i} className="absolute left-0 right-0 border-t border-white/[0.04]" style={{ bottom: `${frac * 100}%` }} />
            ))}
          </div>
          <div className="absolute bottom-8 left-0 right-0 flex items-end gap-2 h-36" role="img" aria-label={`14-day order chart, total ${chartTotal} orders`}>
            {chartDays.map(([day, count], i) => {
              const h = count > 0 ? Math.max(4, (count / maxCount) * 90) : 0;
              const date = new Date(day + "T00:00:00");
              return (
                <div
                  ref={(el) => { barsRef.current[i] = el; }}
                  key={day}
                  className="flex-1 flex flex-col items-center gap-1.5"
                  title={`${count} order${count !== 1 ? "s" : ""} on ${day}`}
                  style={{ height: "100%" }}
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-[2px] bg-gradient-to-t from-[#ff1f3d] to-[#ff1f3d]/50"
                      style={{ height: h ? `${h}%` : "2px" }}
                    />
                  </div>
                  {count > 0 && (
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-[#ff1f3d]/80 whitespace-nowrap">
                      {count}
                    </span>
                  )}
                  <span className="mt-1.5 text-[8px] text-muted font-mono whitespace-nowrap">
                    {day.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
          <span className="absolute top-2 right-2 text-[8px] font-mono text-dim">max {maxCount}</span>
        </div>
        <p className="mt-3 text-xs text-muted">
          {total === 0 ? "No orders in the last 14 days." : `Last 14 days: ${chartTotal} orders`}
        </p>
      </Panel>

      {/* Spider-Sense panel */}
      <Panel className="notch cut p-5">
        <div className="kicker">Spider-Sense</div>
        <div className="flex flex-1 items-center justify-center px-4 py-2">
          <SpiderSense axes={axes} size={320} />
        </div>
        <div className="border-t border-white/[0.06] px-5 py-3 font-mono text-[10.5px] text-dim">
          Composite of the 6 real status counts from live orders.
        </div>
      </Panel>

      {/* Payment Split + Top Districts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="notch cut p-5">
          <div className="kicker">Payment Split</div>
          <div className="mt-4 space-y-3">
            {paymentEntries.length > 0 ? (
              paymentEntries.map(([method, count]) => {
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={method} className="flex items-center gap-3">
                    <span className="w-20 text-sm text-muted capitalize">{method}</span>
                    <div className="flex-1 h-3 bg-white/[0.04] rounded-[2px] overflow-hidden">
                      <div className="h-full rounded-[2px] bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-16 text-right text-sm font-mono text-white">{count} ({pct}%)</span>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-sm text-muted py-4">No payment data</div>
            )}
          </div>
        </Panel>

        <Panel className="notch cut p-5">
          <div className="kicker">Top Districts</div>
          <div className="mt-4 space-y-3">
            {topDistricts.length > 0 ? (
              topDistricts.map(([district, count]) => (
                <div key={district} className="flex items-center justify-between">
                  <span className="text-sm text-web">{district}</span>
                  <span className="font-display text-lg tracking-wide text-accent">{count}</span>
                </div>
              ))
            ) : (
              <div className="text-center text-sm text-muted py-4">No district data</div>
            )}
          </div>
        </Panel>
      </div>

      {/* Recent Orders + Activity Feed */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="notch cut">
          <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
            <div className="kicker">Recent Orders</div>
            <a href="/orders" className="text-sm text-accent hover:underline">
              View all →
            </a>
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-muted">Loading overview…</div>
          ) : recent.length === 0 ? (
            <EmptyState title="No orders yet." body="No orders in the database." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.06] text-left text-muted font-mono text-[10.5px] uppercase tracking-[0.14em]">
                    <th className="px-3 py-3">Order #</th>
                    <th className="px-3 py-3">Customer</th>
                    <th className="px-3 py-3 text-right">Total</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((row) => (
                    <tr key={row.id} className="border-b border-white/[0.04]">
                      <td className="px-3 py-3 font-mono text-white">
                        <a href={`/orders`} className="hover:text-accent">
                          {row.order_number}
                        </a>
                      </td>
                      <td className="px-3 py-3">{row.customer_name}</td>
                      <td className="px-3 py-3 text-right font-mono text-white">{formatBdt(row.total_bdt)}</td>
                      <td className="px-3 py-3"><StatusPill value={row.status} /></td>
                      <td className="px-3 py-3 text-muted">{formatDate(row.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel className="notch cut">
          <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
            <div className="kicker">Activity Feed</div>
          </div>
          <div className="p-4">
            {loading ? (
              <div className="h-32 flex items-center justify-center text-sm text-muted">Loading activity…</div>
            ) : activity.length === 0 ? (
              <div className="text-center text-sm text-muted py-8">No activity yet</div>
            ) : (
              <div className="space-y-3">
                {activity.map((a) => (
                  <div key={a.id} className="flex gap-3 py-2">
                    <div className="text-xs font-mono text-muted">{new Date(a.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                    <div className="flex-1 text-sm">
                      <span className="font-medium text-web">{a.actorName}</span>{" "}
                      <span className="text-muted">{a.action}</span>{" "}
                      <span className="font-mono text-dim">{a.targetLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
