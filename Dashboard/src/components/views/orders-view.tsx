"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { PageHeader, Panel, Avatar, Button, Drawer, Segmented, Skeleton, EmptyState, Kbd, StatusPill } from "@/components/ui/primitives";
import { createBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ArrowRight, Search, Download, ChevronDown } from "lucide-react";

type Order = {
  id: string;
  order_number: string;
  customer_name: string | null;
  phone: string | null;
  district: string | null;
  address: string | null;
  note: string | null;
  items: { id: string; name: string; quantity: number; unitPriceBdt: number }[] | string | null;
  subtotal_bdt: number | null;
  delivery_fee_bdt: number | null;
  total_bdt: number | null;
  payment_method: string | null;
  sender_wallet: string | null;
  transaction_id: string | null;
  status: "payment_pending_verification" | "payment_verified" | "cod_pending" | "shipped" | "delivered" | "cancelled";
  created_at: string;
};

type AuditRow = {
  id: string;
  field: string | null;
  old_value: string | null;
  new_value: string | null;
  changed_by: string | null;
  created_at: string;
};

const STATUS_KEYS = [
  "payment_pending_verification",
  "payment_verified",
  "cod_pending",
  "shipped",
  "delivered",
  "cancelled",
] as const;

type StatusKey = typeof STATUS_KEYS[number];

const STATUS_META: Record<StatusKey, { label: string; tone: string; rank: number }> = {
  payment_pending_verification: { label: "Pending verify", tone: "amber", rank: 0 },
  cod_pending: { label: "COD pending", tone: "blue", rank: 1 },
  payment_verified: { label: "Verified", tone: "green", rank: 2 },
  shipped: { label: "Shipped", tone: "cyan", rank: 3 },
  delivered: { label: "Delivered", tone: "green", rank: 4 },
  cancelled: { label: "Cancelled", tone: "red", rank: 5 },
};

function fmtBdt(n: number | null | undefined): string {
  return `৳${Math.round(Number(n) || 0).toLocaleString("en-US")}`;
}

function paymentLabel(m: string | null): string {
  const k = (m ?? "").toLowerCase();
  if (!k) return "Unknown";
  if (k === "cod") return "Cash on delivery";
  if (k === "bkash") return "bKash";
  if (k === "nagad") return "Nagad";
  return k.charAt(0).toUpperCase() + k.slice(1);
}

function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}, ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function parseItems(items: Order["items"]): { id: string; name: string; quantity: number; unitPriceBdt: number }[] {
  if (Array.isArray(items)) return items;
  if (typeof items === "string") {
    try {
      const parsed = JSON.parse(items);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function itemsSummary(items: { name: string; quantity: number }[]): string {
  if (!items?.length) return "—";
  return items.map((it) => `${it.name ?? "(item)"} ×${it.quantity}`).join(", ");
}

function csvCell(v: unknown): string {
  return `"${String(v ?? "").replace(/"/g, '""')}"`;
}

function downloadOrdersCsv(rows: Order[]): void {
  const head = ["order_number", "created_at", "customer_name", "phone", "district", "address", "items", "payment_method", "transaction_id", "subtotal_bdt", "delivery_fee_bdt", "total_bdt", "status"];
  const lines = [head.join(",")];
  for (const o of rows) {
    const itemsTxt = parseItems(o.items).map((it) => `${it.name ?? "item"} x${it.quantity}`).join("; ");
    lines.push([o.order_number, o.created_at, o.customer_name, o.phone, o.district, o.address, itemsTxt, o.payment_method, o.transaction_id, o.subtotal_bdt, o.delivery_fee_bdt, o.total_bdt, o.status].map(csvCell).join(","));
  }
  const now = new Date();
  const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `mythoria-orders-${stamp}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function OrdersView() {
  const supabase = createBrowserClient();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [undoBar, setUndoBar] = useState<{ orderId: string; orderNumber: string; oldStatus: string; newStatus: string } | null>(null);
  const [openDrawer, setOpenDrawer] = useState<Order | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [history, setHistory] = useState<AuditRow[] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
  }, []);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      const { data, error: err } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (mounted) {
        if (err) setError(err.message);
        setOrders((data as Order[] | null) ?? []);
        setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [supabase]);

  useEffect(() => {
    const channel = supabase.channel("orders-live").on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
      if (payload.eventType === "UPDATE") setOrders((prev) => prev.map((o) => (o.id === payload.new.id ? (payload.new as Order) : o)));
      else if (payload.eventType === "INSERT") setOrders((prev) => [payload.new as Order, ...prev]);
      else if (payload.eventType === "DELETE") setOrders((prev) => prev.filter((o) => o.id !== payload.old.id));
    }).subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => { supabase.removeChannel(channel); };
  }, [supabase]);

  const filteredByStatus = useMemo(() => {
    const s = search.toLowerCase();
    return orders.filter((o) => {
      const matchesSearch = o.order_number.toLowerCase().includes(s) || (o.customer_name?.toLowerCase().includes(s) ?? false) || (o.phone?.toLowerCase().includes(s) ?? false);
      const matchesFilter = activeFilter === "all" || o.status === activeFilter;
      return matchesSearch && matchesFilter;
    });
  }, [orders, search, activeFilter]);

  async function handleStatusChange(row: Order, newStatus: Order["status"]) {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", row.id);
    if (!error) {
      await supabase.from("admin_audit").insert({ order_id: row.id, field: "status", old_value: row.status, new_value: newStatus, changed_by: user?.email ?? "admin" });
      setOrders((prev) => prev.map((o) => (o.id === row.id ? { ...o, status: newStatus } : o)));
      setUndoBar({ orderId: row.id, orderNumber: row.order_number, oldStatus: row.status, newStatus });
    }
  }

  const hueOf = (name: string) => {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return h % 360;
  };

  return (
    <div className="space-y-6">
      <PageHeader issue="Issue #03 · Orders" title="Cash Register" description="Every purchase across Mythoria — live. Verify payments, run the fulfilment pipeline and export a clean ledger." actions={<span className={cn("flex items-center gap-1.5 px-2 py-1 rounded-[3px] text-xs font-mono", live ? "bg-ok/15 text-ok" : "bg-warn/15 text-warn")}>{live ? "LIVE" : "OFFLINE"}</span>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="notch cut p-4"><div className="kicker text-[9.5px]">Total Orders</div><div className="mt-1 font-display text-3xl tabular-nums">{loading ? "—" : filteredByStatus.length}</div></Panel>
        <Panel className="notch cut p-4"><div className="kicker text-[9.5px]">Total Value</div><div className="mt-1 font-display text-3xl tabular-nums">{loading ? "—" : fmtBdt(filteredByStatus.reduce((s, o) => s + (o.total_bdt || 0), 0))}</div></Panel>
        <Panel className="notch cut p-4"><div className="kicker text-[9.5px]">Avg Order</div><div className="mt-1 font-display text-3xl tabular-nums">{loading ? "—" : fmtBdt((filteredByStatus.reduce((s, o) => s + (o.total_bdt || 0), 0)) / (filteredByStatus.length || 1))}</div></Panel>
        <Panel className="notch cut p-4"><div className="kicker text-[9.5px]">Needs Action</div><div className="mt-1 font-display text-3xl tabular-nums text-warn">{loading ? "—" : filteredByStatus.filter(o => o.status === "payment_pending_verification").length}</div></Panel>
      </div>

      <Panel className="notch cut p-2">
        <div className="flex flex-wrap gap-1" data-testid="orders-chips">
          {["all", ...STATUS_KEYS].map(s => (
            <button key={s} data-testid={`orders-chip-${s}`} onClick={() => setActiveFilter(s)} className={cn("px-3 py-1.5 text-xs font-medium uppercase tracking-wider rounded-[3px]", activeFilter === s ? "bg-accent/10 text-accent ring-1 ring-accent/30" : "text-muted hover:text-web")}>
              {s === "all" ? "ALL" : STATUS_META[s as StatusKey].label}
            </button>
          ))}
        </div>
      </Panel>

      <Panel className="notch cut">
        <div className="p-4 border-b border-white/10 flex justify-between">
          <div className="flex gap-2">
            <input data-testid="orders-search" ref={searchRef} placeholder="Search orders..." value={search} onChange={e => setSearch(e.target.value)} className="h-9 w-64 bg-white/5 border border-white/10 px-3 rounded text-sm"/>
          </div>
          <Button data-testid="orders-export" variant="outline" size="sm" onClick={() => downloadOrdersCsv(filteredByStatus)}>Download</Button>
        </div>
        
        {loading ? <div className="p-10 text-center">Loading…</div> : filteredByStatus.length === 0 ? <EmptyState title="No orders match filters" /> : (
          <table className="w-full text-sm" data-testid="orders-table">
            <thead>
              <tr className="text-muted text-[10px] uppercase font-mono tracking-widest border-b border-white/5">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredByStatus.map(row => (
                <tr key={row.id} className="border-b border-white/5 hover:bg-white/5 cursor-pointer" onClick={() => setOpenDrawer(row)}>
                  <td className="px-4 py-3 font-mono">{row.order_number}</td>
                  <td className="px-4 py-3 flex items-center gap-2"><Avatar name={row.customer_name ?? "Guest"} hue={hueOf(row.customer_name ?? "Guest")} size={24} /> {row.customer_name}</td>
                  <td className="px-4 py-3 font-mono">{fmtBdt(row.total_bdt)}</td>
                  <td className="px-4 py-3"><StatusPill value={row.status} /></td>
                  <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                    <select className="bg-transparent text-xs outline-none" onChange={e => handleStatusChange(row, e.target.value as any)}>
                      {STATUS_KEYS.map(s => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>

      <Drawer open={!!openDrawer} onClose={() => setOpenDrawer(null)} title={openDrawer?.order_number ?? ""} kicker="Order Detail">
        <div className="p-4">
          {openDrawer && (
            <div>
              <h2 className="font-display text-[26px] leading-none text-[var(--color-web)]">{openDrawer.order_number}</h2>
              <p className="font-mono text-[10px] text-[var(--color-dim)]">
                {fmtDateTime(openDrawer.created_at)} · {timeAgo(openDrawer.created_at)}
              </p>
              <p className="mt-2 text-[12px] text-[var(--color-muted)]">
                Customer: {openDrawer.customer_name ?? "Guest"} | Phone: {openDrawer.phone ?? "—"}
              </p>
              <p className="mt-2 text-[12px] text-[var(--color-muted)]">
                District: {openDrawer.district ?? "—"} | Address: {openDrawer.address ?? "—"}
              </p>
            </div>
          )}
        </div>
      </Drawer>
    </div>
  );
}
