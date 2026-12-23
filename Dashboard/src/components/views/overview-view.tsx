"use client";

import { useEffect, useState, useRef } from "react";
import { PageHeader } from "@/components/ui/primitives";
import { Panel, StatusPill, EmptyState } from "@/components/ui/primitives";
import { createBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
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

function formatDayLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatShortDay(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "short", day: "numeric" });
}

function sparklineSVG(points: number[], width = 64, height = 20, color = "currentColor"): string {
  if (!points.length || points.every(p => p === 0)) return "";
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const stepX = width / (points.length - 1 || 1);
  const path = points.map((p, i) => {
    const x = i * stepX;
    const y = height - ((p - min) / range) * (height - 4) - 2;
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${path}" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.6"/></svg>`;
}

export default function OverviewView() {
  const supabase = createBrowserClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mql.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, status, total_bdt, payment_method, district, created_at")
        .order("created_at", { ascending: false });
      if (!mounted) return;
      if (err) {
        setError(err.message);
        setOrders([]);
      } else {
        setOrders(data ?? []);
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

  // Stats
  const total = orders.length;
  const needVerification = orders.filter((o) => o.status === "payment_pending_verification").length;
  const codPending = orders.filter((o) => o.status === "cod_pending").length;
  const delivered = orders.filter((o) => o.status === "delivered").length;

  // 14-day chart data - local date keys
  const dayMap = new Map<string, number>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = formatDayKey(d);
    dayMap.set(key, 0);
  }
  for (const o of orders) {
    const day = o.created_at.slice(0, 10);
    if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const chartDays = Array.from(dayMap.entries());
  const maxCount = Math.max(1, ...chartDays.map(([, c]) => c));
  const chartTotal = chartDays.reduce((sum, [, c]) => sum + c, 0);

  // Status distribution
  const statusOrder = ["payment_pending_verification", "payment_verified", "cod_pending", "shipped", "delivered", "cancelled"];
  const statusCounts: Record<string, number> = {};
  for (const s of statusOrder) statusCounts[s] = 0;
  for (const o of orders) statusCounts[o.status] = (statusCounts[o.status] ?? 0) + 1;
  const statusColors: Record<string, string> = {
    payment_pending_verification: "text-warn",
    payment_verified: "text-volt",
    cod_pending: "text-volt",
    shipped: "text-cyan",
    delivered: "text-ok",
    cancelled: "text-bad",
  };
  const statusLabels: Record<string, string> = {
    payment_pending_verification: "Need Verify",
    payment_verified: "Verified",
    cod_pending: "COD Pending",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  // Payment split
  const paymentMethods: Record<string, number> = {};
  for (const o of orders) paymentMethods[o.payment_method] = (paymentMethods[o.payment_method] ?? 0) + 1;

  // Top districts
  const districtCounts: Record<string, number> = {};
  for (const o of orders) districtCounts[o.district] = (districtCounts[o.district] ?? 0) + 1;
  const topDistricts = Object.entries(districtCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);

  // 14-day series for sparklines (Total)
  const totalSeries = chartDays.map(([, c]) => c);
  // Need verification series
  const needVerifySeries = chartDays.map(([day]) => orders.filter(o => o.status === "payment_pending_verification" && o.created_at.slice(0, 10) === day).length);
  // COD pending series
  const codSeries = chartDays.map(([day]) => orders.filter(o => o.status === "cod_pending" && o.created_at.slice(0, 10) === day).length);
  // Delivered series
  const deliveredSeries = chartDays.map(([day]) => orders.filter(o => o.status === "delivered" && o.created_at.slice(0, 10) === day).length);

  const recent = orders.slice(0, 5);

  // Chart bar animation refs
  useEffect(() => {
    if (prefersReducedMotion) return;
    barsRef.current.forEach((el, i) => {
      if (el) {
        el.style.transformOrigin = "bottom";
        el.style.transform = "scaleY(0)";
        el.style.transition = "transform 400ms ease-out";
        setTimeout(() => {
          el.style.transform = "scaleY(1)";
        }, i * 30);
      }
    });
  }, [chartDays, prefersReducedMotion]);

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

      {/* Stat cards with sparklines */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Panel className="notch cut p-5">
          <div className="kicker">Total Orders</div>
          <div className="mt-1 font-display text-4xl tracking-wide">{total}</div>
          {total > 0 && (
            <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
              <span dangerouslySetInnerHTML={{ __html: sparklineSVG(totalSeries, 64, 20, "var(--accent)") }} />
              <span className="font-mono">7d: +{totalSeries.slice(-7).reduce((a,b)=>a+b,0)}</span>
            </div>
          )}
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">Need Verification</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-warn">{needVerification}</div>
          {needVerification > 0 && (
            <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
              <span dangerouslySetInnerHTML={{ __html: sparklineSVG(needVerifySeries, 64, 20, "rgb(255, 180, 0)") }} />
              <span className="font-mono">7d: +{needVerifySeries.slice(-7).reduce((a,b)=>a+b,0)}</span>
            </div>
          )}
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">COD Pending</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-volt">{codPending}</div>
          {codPending > 0 && (
            <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
              <span dangerouslySetInnerHTML={{ __html: sparklineSVG(codSeries, 64, 20, "rgb(124, 192, 255)") }} />
              <span className="font-mono">7d: +{codSeries.slice(-7).reduce((a,b)=>a+b,0)}</span>
            </div>
          )}
        </Panel>
        <Panel className="notch cut p-5">
          <div className="kicker">Delivered</div>
          <div className="mt-1 font-display text-4xl tracking-wide text-ok">{delivered}</div>
          {delivered > 0 && (
            <div className="mt-2 flex items-center gap-2 text-[11px] text-muted">
              <span dangerouslySetInnerHTML={{ __html: sparklineSVG(deliveredSeries, 64, 20, "rgb(34, 197, 94)") }} />
              <span className="font-mono">7d: +{deliveredSeries.slice(-7).reduce((a,b)=>a+b,0)}</span>
            </div>
          )}
        </Panel>
      </div>

      {/* 14-day chart */}
      <Panel className="notch cut p-5">
        <div className="kicker">Orders (last 14 days)</div>
        <div className="mt-4 relative h-44">
          {/* Grid lines */}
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
                  title={`${formatDayLabel(date)}: ${count} order${count !== 1 ? "s" : ""}`}
                  style={{ height: "100%" }}
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className={cn(
                        "w-full rounded-t-[2px] bg-gradient-to-t from-accent to-accent/50",
                        count > 0 ? "" : "h-[2px] opacity-30 bg-muted"
                      )}
                      style={{ height: prefersReducedMotion ? (h ? `${h}%` : "2px") : (h ? "0" : "2px") }}
                    />
                  </div>
                  {count > 0 && (
                    <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-accent/80 whitespace-nowrap">
                      {count}
                    </span>
                  )}
                  <span className="mt-1.5 text-[8px] text-muted font-mono whitespace-nowrap">
                    {formatShortDay(new Date(day + "T00:00:00"))}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Max scale label */}
          <span className="absolute top-2 right-2 text-[8px] font-mono text-dim">max {maxCount}</span>
        </div>
        <p className="mt-3 text-xs text-muted">
          {total === 0 ? "No orders in the last 14 days." : `Last 14 days: ${chartTotal} orders`}
        </p>
      </Panel>

      {/* Status distribution */}
      <Panel className="notch cut p-5">
        <div className="kicker">Status Distribution</div>
        <div className="mt-4 space-y-3">
          {statusOrder.map((s) => {
            const c = statusCounts[s] ?? 0;
            const pct = total > 0 ? Math.round((c / total) * 100) : 0;
            return (
              <div key={s} className="flex items-center gap-3">
                <span className="w-28 text-sm text-muted font-mono">{statusLabels[s]}</span>
                <div className="flex-1 h-3 bg-white/[0.04] rounded-[2px] overflow-hidden">
                  <div
                    className={cn("h-full rounded-[2px] transition-all duration-500", statusColors[s])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-16 text-right text-sm font-mono text-white">{c} ({pct}%)</span>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Payment split + Top districts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="notch cut p-5">
          <div className="kicker">Payment Methods</div>
          <div className="mt-4 space-y-3">
            {Object.entries(paymentMethods).map(([method, count]) => {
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
            })}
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

      {/* Recent orders */}
      <Panel className="notch cut">
        <div className="p-4 border-b border-white/[0.06] flex items-center justify-between">
          <div className="kicker">Recent Orders</div>
          <a href="/orders" className="text-sm text-accent hover:underline">View all →</a>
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
                      <a href={`/orders`} className="hover:text-accent">{row.order_number}</a>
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
    </div>
  );
}
