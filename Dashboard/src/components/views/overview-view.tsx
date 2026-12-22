"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/primitives";
import { Panel, StatusPill, EmptyState } from "@/components/ui/primitives";
import { createBrowserClient } from "@/lib/supabase/client";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  status: string;
  total_bdt: number;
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

function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export default function OverviewView() {
  const supabase = createBrowserClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, status, total_bdt, created_at")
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

  // 14-day chart data
  const dayMap = new Map<string, number>();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, 0);
  }
  for (const o of orders) {
    const day = o.created_at.slice(0, 10);
    if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const chartDays = Array.from(dayMap.entries());
  const maxCount = Math.max(1, ...chartDays.map(([, c]) => c));

  const recent = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader issue="Issue #01 · Dashboard" title="Overview" description="Mission control for Mythoria orders." />

      {error && (
        <Panel className="mb-4 notch cut p-4 bg-warn/10 border border-warn/30">
          <div className="text-sm text-warn">{error}</div>
        </Panel>
      )}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Panel className="notch cut p-5">
          <div className="kicker">Total Orders</div>
          <div className="mt-1 font-display text-4xl tracking-wide">{total}</div>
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
      </div>

      {/* 14-day chart */}
      <Panel className="notch cut p-5">
        <div className="kicker">Orders (last 14 days)</div>
        <div className="mt-4 flex items-end gap-2 h-40">
          {chartDays.map(([day, count], i) => {
            const h = Math.max(4, (count / maxCount) * 90);
            return (
              <div key={day} className="flex-1 flex flex-col items-center gap-1.5" title={`${day}: ${count}`}>
                <div className="w-full transition-all duration-300 bg-accent/70 rounded-t-[2px]" style={{ height: `${h}%` }} />
                <span className="text-[9px] text-muted font-mono">{formatDay(day + "T00:00:00")}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted">
          {total === 0 ? "No orders in the last 14 days." : `Last 14 days: ${total} orders`}
        </p>
      </Panel>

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
