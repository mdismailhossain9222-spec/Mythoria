"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { PageHeader } from "@/components/ui/primitives";
import { Button, Drawer, Panel, StatusPill, EmptyState } from "@/components/ui/primitives";
import { createBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  district: string;
  address: string;
  note: string;
  items: { id: string; name: string; quantity: number; unitPriceBdt: number }[];
  subtotal_bdt: number;
  delivery_fee_bdt: number;
  total_bdt: number;
  payment_method: string;
  sender_wallet: string;
  transaction_id: string;
  status: "payment_pending_verification" | "payment_verified" | "cod_pending" | "shipped" | "delivered" | "cancelled";
  created_at: string;
};

const ALLOWED_STATUSES: Order["status"][] = [
  "payment_pending_verification",
  "payment_verified",
  "cod_pending",
  "shipped",
  "delivered",
  "cancelled",
];

const STATUS_LABELS: Record<Order["status"], string> = {
  payment_pending_verification: "Pending Verification",
  payment_verified: "Verified",
  cod_pending: "COD Pending",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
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

function itemsSummary(items: Order["items"]): string {
  if (!items?.length) return "—";
  return items
    .map((it) => `${it.name ?? "(item)"} ×${typeof it.quantity === "number" ? it.quantity : 1}`)
    .join(", ");
}

export default function OrdersView() {
  const supabase = createBrowserClient();

  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [undoBar, setUndoBar] = useState<{ orderId: string; orderNumber: string; oldStatus: Order["status"]; newStatus: Order["status"] } | null>(null);
  const [openDrawer, setOpenDrawer] = useState<Order | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  // /orders?q= support
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
  }, []);

  // Load orders
  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      const { data, error: err } = await supabase
        .from("orders")
        .select("*")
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
    return () => { mounted = false; };
  }, [supabase]);

  // Realtime
  useEffect(() => {
    const channel = supabase.channel("orders-live").on(
      "postgres_changes",
      { event: "*", schema: "public", table: "orders" },
      (payload) => {
        if (payload.eventType === "UPDATE" && payload.new) {
          setOrders((prev) => prev.map((o) => (o.id === payload.new.id ? (payload.new as Order) : o)));
        } else if (payload.eventType === "INSERT" && payload.new) {
          setOrders((prev) => [payload.new as Order, ...prev]);
        } else if (payload.eventType === "DELETE" && payload.old) {
          setOrders((prev) => prev.filter((o) => o.id !== payload.old.id));
        }
      }
    );
    channelRef.current = channel;
    channel.subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [supabase]);

  const filtered = orders.filter(
    (o) =>
      o.order_number.toLowerCase().includes(search.toLowerCase()) ||
      o.customer_name.toLowerCase().includes(search.toLowerCase()) ||
      o.phone.toLowerCase().includes(search.toLowerCase())
  );

  // Status change handler
  async function handleStatusChange(row: Order, newStatus: Order["status"]) {
    const old = row.status;
    if (newStatus === old) return;

    const { data: { user } } = await supabase.auth.getUser();
    const email = user?.email ?? "unknown";

    // 1. Update order
    const { error: updErr } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", row.id);

    if (updErr) {
      setError(`Failed to update status: ${updErr.message}`);
      return;
    }

    // 2. Insert audit
    const { error: auditErr } = await supabase.from("admin_audit").insert({
      order_id: row.id,
      field: "status",
      old_value: old,
      new_value: newStatus,
      changed_by: email,
    });

    if (auditErr) {
      setError(`Status saved but audit insert failed: ${auditErr.message}`);
    }

    // 3. Local update + undo bar
    setOrders((prev) => prev.map((o) => (o.id === row.id ? { ...o, status: newStatus } : o)));
    setUndoBar({ orderId: row.id, orderNumber: row.order_number, oldStatus: old, newStatus });
  }

  // Undo handler
  async function handleUndo() {
    if (!undoBar) return;
    const { orderId, oldStatus, newStatus, orderNumber } = undoBar;

    const { data: { user } } = await supabase.auth.getUser();
    const email = user?.email ?? "unknown";

    const { error: updErr } = await supabase
      .from("orders")
      .update({ status: oldStatus })
      .eq("id", orderId);

    if (updErr) {
      setError(`Undo failed: ${updErr.message}`);
      return;
    }

    const { error: auditErr } = await supabase.from("admin_audit").insert({
      order_id: orderId,
      field: "status",
      old_value: newStatus,
      new_value: oldStatus,
      changed_by: email,
    });

    if (auditErr) {
      setError(`Undo saved but audit insert failed: ${auditErr.message}`);
    }

    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: oldStatus } : o)));
    setUndoBar(null);
  }

  // Summary tiles from real data
  const totalOrders = orders.length;
  const totalValue = orders.reduce((s, o) => s + o.total_bdt, 0);
  const avgOrder = totalOrders > 0 ? totalValue / totalOrders : 0;
  const needsAction = orders.filter((o) => o.status === "payment_pending_verification").length;

  return (
    <div className="space-y-6">
      <PageHeader
        issue="Issue #03 · Orders"
        title="Cash Register"
        description="Every purchase across Mythoria — live. Refund, fulfil and export in a couple of clicks."
        actions={
          <div className="flex items-center gap-2">
            <span className={cn("flex items-center gap-1.5 px-2 py-1 rounded-[3px] text-xs font-mono", live ? "bg-ok/15 text-ok" : "bg-warn/15 text-warn")}>
              {live ? <span className="size-1.5 rounded-full bg-ok" /> : <span className="size-1.5 rounded-full bg-warn" />}
              {live ? "LIVE" : "OFFLINE"}
            </span>
          </div>
        }
      />

      {error && (
        <Panel className="mb-4 notch cut p-4 bg-warn/10 border border-warn/30">
          <div className="text-sm text-warn">{error}</div>
        </Panel>
      )}

      {/* Summary tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="notch cut p-4">
          <div className="kicker text-[9.5px]">Total Orders</div>
          <div className="mt-1 font-display text-3xl tracking-wide tabular-nums">{loading ? "—" : totalOrders}</div>
        </Panel>
        <Panel className="notch cut p-4">
          <div className="kicker text-[9.5px]">Total Value</div>
          <div className="mt-1 font-display text-3xl tracking-wide tabular-nums">{loading ? "—" : formatBdt(totalValue)}</div>
        </Panel>
        <Panel className="notch cut p-4">
          <div className="kicker text-[9.5px]">Avg Order</div>
          <div className="mt-1 font-display text-3xl tracking-wide tabular-nums">{loading ? "—" : formatBdt(avgOrder)}</div>
        </Panel>
        <Panel className="notch cut p-4">
          <div className="kicker text-[9.5px]">Needs Action</div>
          <div className="mt-1 font-display text-3xl tracking-wide tabular-nums text-warn">{loading ? "—" : needsAction}</div>
        </Panel>
      </div>

      {/* Orders table with per-row status select */}
      <Panel className="notch cut">
        <div className="p-4 border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
          <div className="kicker">Orders</div>
          <input
            placeholder="Search order number or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full max-w-sm rounded-[4px] bg-white/[0.04] px-3 text-sm outline-none ring-1 ring-inset ring-white/[0.08] placeholder:text-dim focus:ring-accent/60"
            aria-label="Search orders"
          />
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-muted">Loading orders…</div>
        ) : filtered.length === 0 ? (
          <EmptyState title="No orders yet." body={search ? "No matching orders." : "No orders in the database."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-left text-muted font-mono text-[10.5px] uppercase tracking-[0.14em]">
                  <th className="px-3 py-3">Order #</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">District / Address</th>
                  <th className="px-3 py-3">Items</th>
                  <th className="px-3 py-3">Payment</th>
                  <th className="px-3 py-3 text-right">Total</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Created</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.id} className="border-b border-white/[0.04] cursor-pointer hover:bg-white/[0.02]" onClick={() => setOpenDrawer(row)}>
                    <td className="px-3 py-3 font-mono text-white">{row.order_number}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{row.customer_name}</div>
                      <div className="text-xs text-muted">{row.phone}</div>
                    </td>
                    <td className="px-3 py-3 max-w-xs truncate" title={`${row.district} — ${row.address}`}>
                      {row.district} — {row.address}
                    </td>
                    <td className="px-3 py-3 max-w-md truncate" title={itemsSummary(row.items)}>
                      {itemsSummary(row.items)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusPill value={row.payment_method} />
                        {row.transaction_id && (
                          <span className="text-xs text-muted font-mono">· {row.transaction_id}</span>
                        )}
                        {row.sender_wallet && (
                          <span className="text-xs text-muted font-mono">· {row.sender_wallet}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-white">{formatBdt(row.total_bdt)}</td>
                    <td className="px-3 py-3">
                      <StatusPill value={row.status} />
                    </td>
                    <td className="px-3 py-3 text-muted">{formatDate(row.created_at)}</td>
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={row.status}
                        onChange={(e) => handleStatusChange(row, e.target.value as Order["status"])}
                        className="h-8 w-full rounded-[4px] bg-white/[0.04] px-2 text-sm outline-none ring-1 ring-inset ring-white/[0.08] focus:ring-accent/60"
                        aria-label="Order status"
                      >
                        {ALLOWED_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {undoBar && (
        <Panel className="notch cut border-accent/50 bg-accent/5">
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="text-sm">
              Status of <span className="font-mono font-semibold">{undoBar.orderNumber}</span> changed to{" "}
              <span className="font-semibold">{STATUS_LABELS[undoBar.newStatus]}</span>
            </div>
            <Button variant="subtle" size="sm" onClick={handleUndo}>
              Undo
            </Button>
          </div>
        </Panel>
      )}

      <Drawer
        open={Boolean(openDrawer)}
        onClose={() => setOpenDrawer(null)}
        kicker={`Order · ${openDrawer ? openDrawer.order_number : ""}`}
        title={openDrawer?.order_number}
        footer={
          openDrawer && (
            <>
              <Button
                size="sm"
                variant="danger"
                onClick={() => handleStatusChange(openDrawer, openDrawer.status === "shipped" ? "delivered" : "shipped")}
                disabled={openDrawer.status === "delivered"}
              >
                <span className="flex items-center gap-1">Mark {openDrawer.status === "shipped" ? "Delivered" : "Shipped"}</span>
              </Button>
            </>
          )
        }
        width="max-w-lg"
      >
        {openDrawer && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/[0.03] rounded-[3px] p-3">
                <div className="kicker text-[9px]">Status</div>
                <div className="font-mono text-sm">{openDrawer.status}</div>
              </div>
              <div className="bg-white/[0.03] rounded-[3px] p-3">
                <div className="kicker text-[9px]">Created</div>
                <div className="font-mono text-sm">{formatDate(openDrawer.created_at)}</div>
              </div>
              <div className="bg-white/[0.03] rounded-[3px] p-3">
                <div className="kicker text-[9px]">Customer</div>
                <div className="font-mono text-sm">{openDrawer.customer_name}</div>
              </div>
              <div className="bg-white/[0.03] rounded-[3px] p-3">
                <div className="kicker text-[9px]">Phone</div>
                <div className="font-mono text-sm">{openDrawer.phone}</div>
              </div>
            </div>
            <div className="bg-white/[0.03] rounded-[3px] p-4">
              <div className="kicker text-[9px] mb-2">Address</div>
              <div className="font-mono text-sm">{openDrawer.district} — {openDrawer.address}</div>
            </div>
            {openDrawer.note && (
              <div className="bg-white/[0.03] rounded-[3px] p-4">
                <div className="kicker text-[9px] mb-2">Note</div>
                <div className="font-mono text-sm">{openDrawer.note}</div>
              </div>
            )}
            <div className="bg-white/[0.03] rounded-[3px] p-4">
              <div className="kicker text-[9px] mb-2">Items</div>
              <ul className="space-y-1 text-sm">
                {openDrawer.items.map((it) => (
                  <li key={it.id} className="flex justify-between border-b border-white/10 py-2">
                    <span>{it.name}</span>
                    <span className="font-mono">{it.quantity} × ৳{it.unitPriceBdt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-white/[0.06] pt-4 flex justify-between gap-4">
              <div>
                <div className="kicker text-[9px]">Subtotal</div>
                <div className="font-mono text-sm">{formatBdt(openDrawer.subtotal_bdt)}</div>
              </div>
              <div>
                <div className="kicker text-[9px]">Delivery</div>
                <div className="font-mono text-sm">{formatBdt(openDrawer.delivery_fee_bdt)}</div>
              </div>
              <div className="font-semibold text-accent">
                <div className="kicker text-[9px]">Total</div>
                <div className="font-display text-sm tracking-wide">{formatBdt(openDrawer.total_bdt)}</div>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
