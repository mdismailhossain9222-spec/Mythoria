"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createBrowserClient } from "@/lib/supabase/client";

type StatusKey = "payment_pending_verification" | "payment_verified" | "cod_pending" | "shipped" | "delivered" | "cancelled";
type PayFilter = "all" | "bkash" | "nagad" | "cod";
type SortKey = "created_at" | "order_number" | "customer_name" | "total_bdt" | "status";
type SortDir = "asc" | "desc";

type OrderItem = { id?: string; name?: string; quantity?: number; unitPriceBdt?: number };
type OrderRow = {
  id: string;
  order_number: string;
  customer_name: string | null;
  phone: string | null;
  district: string | null;
  address: string | null;
  note: string | null;
  items: unknown;
  subtotal_bdt: number | null;
  delivery_fee_bdt: number | null;
  total_bdt: number | null;
  payment_method: string | null;
  sender_wallet: string | null;
  transaction_id: string | null;
  status: string;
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
type StatusMeta = {
  label: string;
  next: StatusKey | null;
  nextLabel: string | null;
  pill: string;
  dot: string;
};

const TAKA = "\u09F3";
const STATUS_KEYS: StatusKey[] = [
  "payment_pending_verification",
  "payment_verified",
  "cod_pending",
  "shipped",
  "delivered",
  "cancelled",
];
const STATUS_META: Record<StatusKey, StatusMeta> = {
  payment_pending_verification: {
    label: "Pending verify",
    next: "payment_verified",
    nextLabel: "Verify payment",
    pill: "border-amber-400/30 bg-amber-400/10 text-amber-200",
    dot: "bg-amber-300",
  },
  payment_verified: {
    label: "Verified",
    next: "shipped",
    nextLabel: "Mark shipped",
    pill: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-300",
  },
  cod_pending: {
    label: "COD pending",
    next: "shipped",
    nextLabel: "Mark shipped",
    pill: "border-fuchsia-400/30 bg-fuchsia-400/10 text-fuchsia-200",
    dot: "bg-fuchsia-300",
  },
  shipped: {
    label: "Shipped",
    next: "delivered",
    nextLabel: "Mark delivered",
    pill: "border-sky-400/30 bg-sky-400/10 text-sky-200",
    dot: "bg-sky-300",
  },
  delivered: {
    label: "Delivered",
    next: null,
    nextLabel: null,
    pill: "border-emerald-400/30 bg-emerald-400/10 text-emerald-200",
    dot: "bg-emerald-300",
  },
  cancelled: {
    label: "Cancelled",
    next: null,
    nextLabel: null,
    pill: "border-red-400/30 bg-red-400/10 text-red-200",
    dot: "bg-red-300",
  },
};
const FALLBACK_META: StatusMeta = {
  label: "Unknown",
  next: null,
  nextLabel: null,
  pill: "border-white/10 bg-white/5 text-white/60",
  dot: "bg-white/30",
};

function metaOf(status: string): StatusMeta {
  return STATUS_META[status as StatusKey] ?? FALLBACK_META;
}
function labelOf(status: string): string {
  return metaOf(status).label;
}
function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
function messageOf(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
}
function fmtBdt(value: unknown): string {
  return `${TAKA}${Math.round(num(value)).toLocaleString("en-US")}`;
}
function paymentLabel(method: string | null | undefined): string {
  const key = String(method ?? "").toLowerCase();
  if (key === "bkash") return "bKash";
  if (key === "nagad") return "Nagad";
  if (key === "cod") return "Cash on delivery";
  return method ? String(method) : "—";
}
function payPill(method: string | null | undefined): string {
  const key = String(method ?? "").toLowerCase();
  if (key === "bkash") return "border-pink-400/30 bg-pink-500/10 text-pink-200";
  if (key === "nagad") return "border-orange-400/30 bg-orange-500/10 text-orange-200";
  return "border-white/10 bg-white/5 text-white/55";
}
function fmtKicker(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .toUpperCase();
}
function fmtDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
function fmtShort(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
function dayKey(): string {
  const date = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function initialsOf(name: string | null | undefined): string {
  const parts = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}
function parseItems(input: unknown): OrderItem[] {
  if (Array.isArray(input)) return input as OrderItem[];
  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input);
      return Array.isArray(parsed) ? (parsed as OrderItem[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}
function itemsSummary(input: unknown): string {
  const items = parseItems(input);
  const names = items.map((item) => item.name).filter(Boolean);
  return names.length ? names.join(", ") : "—";
}
function itemCount(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + (Number(item.quantity ?? 1) || 1), 0);
}
function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
function downloadOrdersCsv(rows: OrderRow[]): void {
  const header = [
    "Order Number",
    "Date",
    "Customer",
    "Phone",
    "District",
    "Address",
    "Items",
    "Quantity",
    "Subtotal (BDT)",
    "Delivery (BDT)",
    "Total (BDT)",
    "Payment",
    "Transaction ID",
    "Status",
  ].join(",");
  const body = rows.map((row) => {
    const items = parseItems(row.items);
    return [
      row.order_number,
      row.created_at,
      row.customer_name ?? "",
      row.phone ?? "",
      row.district ?? "",
      row.address ?? "",
      items.map((item) => `${item.name ?? "Item"} x${item.quantity ?? 1}`).join("; "),
      itemCount(items),
      num(row.subtotal_bdt),
      num(row.delivery_fee_bdt),
      num(row.total_bdt),
      paymentLabel(row.payment_method),
      row.transaction_id ?? "",
      labelOf(row.status),
    ]
      .map(csvCell)
      .join(",");
  });
  const csv = "\uFEFF" + [header, ...body].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `mythoria-orders-${dayKey()}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
function orderSummary(order: OrderRow): string {
  const items = parseItems(order.items);
  return [
    `Order ${order.order_number}`,
    `Customer: ${order.customer_name || "—"}`,
    `Phone: ${order.phone || "—"}`,
    `Address: ${[order.address, order.district].filter(Boolean).join(", ") || "—"}`,
    `Items: ${items.map((item) => `${item.name || "Item"} ×${item.quantity ?? 1}`).join(", ") || "—"}`,
    `Total: ${fmtBdt(order.total_bdt)}`,
    `Payment: ${paymentLabel(order.payment_method)}`,
    `Status: ${labelOf(order.status)}`,
  ].join("\n");
}
function chipClass(active: boolean): string {
  return `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
    active
      ? "border-[#ffd23f]/60 bg-[#ffd23f]/15 text-[#ffd23f]"
      : "border-white/10 bg-white/5 text-white/50 hover:border-white/20 hover:text-white/80"
  }`;
}

function StatusPill({ status }: { status: string }) {
  const meta = metaOf(status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${meta.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

function Kpi({ label, value, hint, testId }: { label: string; value: string; hint: string; testId: string }) {
  return (
    <div data-testid={testId} className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101016] p-4">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">{label}</div>
      <div className="mt-2 font-display text-3xl leading-none tracking-tight text-white">{value}</div>
      <div className="mt-2 text-[11px] text-white/35">{hint}</div>
    </div>
  );
}

function SortTh({
  label,
  sortField,
  sortKey,
  sortDir,
  onSort,
}: {
  label: string;
  sortField: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onSort: (field: SortKey) => void;
}) {
  const active = sortKey === sortField;
  return (
    <th
      scope="col"
      aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
      className="px-4 py-3 text-left"
    >
      <button
        type="button"
        onClick={() => onSort(sortField)}
        className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 hover:text-white/80"
      >
        {label}
        <span className={active ? "text-[#ffd23f]" : "text-white/20"}>{active ? (sortDir === "asc" ? "▲" : "▼") : "↕"}</span>
      </button>
    </th>
  );
}

export default function OrdersView() {
  const supabase = useMemo(() => createBrowserClient(), []);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | StatusKey>("all");
  const [payFilter, setPayFilter] = useState<PayFilter>("all");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<AuditRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyTick, setHistoryTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<{ row: OrderRow; prevStatus: StatusKey; newStatus: StatusKey } | null>(null);
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const { data, error: loadError } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (loadError) throw loadError;
      setOrders((data ?? []) as OrderRow[]);
      setError(null);
    } catch (loadError) {
      setError(messageOf(loadError, "Could not load orders."));
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const channel = supabase
      .channel("orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void load();
      })
      .subscribe((status) => {
        setLive(status === "SUBSCRIBED");
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase, load]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setHistory([]);
      setHistoryLoading(false);
      return;
    }
    let alive = true;
    setHistoryLoading(true);
    void (async () => {
      try {
        const { data, error: historyError } = await supabase
          .from("admin_audit")
          .select("id,field,old_value,new_value,changed_by,created_at")
          .eq("order_id", selectedId)
          .order("created_at", { ascending: false })
          .limit(20);
        if (!alive) return;
        if (historyError) setHistory([]);
        else setHistory((data ?? []) as AuditRow[]);
      } catch {
        if (alive) setHistory([]);
      } finally {
        if (alive) setHistoryLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [selectedId, historyTick, supabase]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName ?? "";
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(active?.isContentEditable);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (event.key === "Escape") {
        if (selectedId) {
          setSelectedId(null);
          return;
        }
        if (active === searchRef.current) {
          setQuery("");
          searchRef.current?.blur();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedId]);

  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 8000);
    return () => window.clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    setCopied(false);
  }, [selectedId]);

  const counts = useMemo(() => {
    const next: Record<StatusKey, number> = {
      payment_pending_verification: 0,
      payment_verified: 0,
      cod_pending: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of orders) {
      const key = order.status as StatusKey;
      if (key in next) next[key] += 1;
    }
    return next;
  }, [orders]);

  const revenue = useMemo(
    () => orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + num(order.total_bdt), 0),
    [orders]
  );
  const activeCount = orders.filter((order) => order.status !== "cancelled").length;
  const pendingCount = orders.filter((order) => order.status === "payment_pending_verification").length;
  const avgOrder = activeCount > 0 ? Math.round(revenue / activeCount) : 0;

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (payFilter !== "all" && String(order.payment_method ?? "").toLowerCase() !== payFilter) return false;
      if (!needle) return true;
      const itemNames = parseItems(order.items)
        .map((item) => item.name ?? "")
        .join(" ");
      return [order.order_number, order.customer_name, order.phone, order.district, order.transaction_id, itemNames]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
    const dir = sortDir === "asc" ? 1 : -1;
    list = [...list].sort((a, b) => {
      if (sortKey === "total_bdt") return (num(a.total_bdt) - num(b.total_bdt)) * dir;
      const av =
        sortKey === "created_at"
          ? a.created_at
          : sortKey === "status"
            ? labelOf(a.status)
            : sortKey === "customer_name"
              ? a.customer_name ?? ""
              : a.order_number ?? "";
      const bv =
        sortKey === "created_at"
          ? b.created_at
          : sortKey === "status"
            ? labelOf(b.status)
            : sortKey === "customer_name"
              ? b.customer_name ?? ""
              : b.order_number ?? "";
      return av.localeCompare(bv) * dir;
    });
    return list;
  }, [orders, statusFilter, payFilter, query, sortKey, sortDir]);

  const filteredValue = visible.reduce((sum, order) => sum + (order.status === "cancelled" ? 0 : num(order.total_bdt)), 0);
  const selected = selectedId ? orders.find((order) => order.id === selectedId) ?? null : null;
  const selItems = selected ? parseItems(selected.items) : [];
  const selMeta = selected ? metaOf(selected.status) : null;
  const nextKey = selMeta?.next ?? null;

  async function applyStatus(row: OrderRow, nextStatus: StatusKey, auditOld: string, auditNew: string): Promise<boolean> {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      const { error: updateError } = await supabase.from("orders").update({ status: nextStatus }).eq("id", row.id);
      if (updateError) throw updateError;
      let changedBy = "admin";
      try {
        const { data } = await supabase.auth.getUser();
        const email = data?.user?.email;
        if (email) changedBy = email;
      } catch {
        // keep fallback actor
      }
      const { error: auditError } = await supabase
        .from("admin_audit")
        .insert({ order_id: row.id, field: "status", old_value: auditOld, new_value: auditNew, changed_by: changedBy });
      if (auditError) throw auditError;
      setOrders((current) => current.map((item) => (item.id === row.id ? { ...item, status: nextStatus } : item)));
      setHistoryTick((tick) => tick + 1);
      return true;
    } catch (updateError) {
      setError(messageOf(updateError, "Could not update order status."));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(row: OrderRow, nextStatus: StatusKey) {
    if (busy || row.status === nextStatus) return;
    const prev = row.status as StatusKey;
    const ok = await applyStatus(row, nextStatus, prev, nextStatus);
    if (ok) setUndo({ row, prevStatus: prev, newStatus: nextStatus });
  }

  async function handleUndo() {
    if (!undo || busy) return;
    const current = undo;
    const ok = await applyStatus(current.row, current.prevStatus, current.newStatus, current.prevStatus);
    if (ok) setUndo(null);
  }

  async function handleCopy() {
    if (!selected) return;
    const ok = await copyToClipboard(orderSummary(selected));
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    }
  }

  function clearFilters() {
    setStatusFilter("all");
    setPayFilter("all");
    setQuery("");
  }

  function handleSort(field: SortKey) {
    if (sortKey === field) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(field);
    setSortDir(field === "created_at" || field === "total_bdt" ? "desc" : "asc");
  }

  return (
    <>
      <div className="space-y-5 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="kicker text-[10px] text-white/35">Issue #03 · Orders</div>
            <h1 className="mt-1 font-display text-4xl leading-none tracking-wide text-white sm:text-5xl">Cash Register</h1>
            <p className="mt-2 max-w-xl text-sm text-white/40">Verify payments, move orders through fulfillment, and export clean ledgers.</p>
          </div>
          <span
            data-testid="orders-live"
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
              live
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                : "border-white/10 bg-white/5 text-white/40"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-emerald-400" : "bg-white/30"}`} />
            {live ? "LIVE" : "OFFLINE"}
          </span>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        ) : null}

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Total orders" value={String(orders.length)} hint="All time" testId="kpi-total-orders" />
          <Kpi label="Total value" value={fmtBdt(revenue)} hint="Excluding cancelled" testId="kpi-total-value" />
          <Kpi label="Awaiting action" value={String(pendingCount)} hint="Payment verification pending" testId="kpi-awaiting" />
          <Kpi label="Average order" value={fmtBdt(avgOrder)} hint="Non-cancelled orders" testId="kpi-average" />
        </section>

        <div data-testid="orders-chips" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="orders-chip-all"
            aria-pressed={statusFilter === "all"}
            onClick={() => setStatusFilter("all")}
            className={chipClass(statusFilter === "all")}
          >
            All <span className="font-mono text-[10px] opacity-60">{orders.length}</span>
          </button>
          {STATUS_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              data-testid={`orders-chip-${key}`}
              aria-pressed={statusFilter === key}
              onClick={() => setStatusFilter(key)}
              className={chipClass(statusFilter === key)}
            >
              {STATUS_META[key].label}
              <span className="font-mono text-[10px] opacity-60">{counts[key]}</span>
            </button>
          ))}
        </div>

        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d13]">
          <div className="flex flex-col gap-3 border-b border-white/10 p-4 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={searchRef}
                data-testid="orders-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search orders, customers, phone..."
                autoComplete="off"
                className="h-10 w-full rounded-xl border border-white/10 bg-black/30 pl-9 pr-12 text-sm text-white placeholder:text-white/25 outline-none focus:border-[#ffd23f]/50"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:flex">
                <kbd className="rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-white/35">/</kbd>
              </span>
            </div>
            <select
              aria-label="Filter by payment method"
              value={payFilter}
              onChange={(event) => setPayFilter(event.target.value as PayFilter)}
              className="h-10 rounded-xl border border-white/10 bg-black/30 px-3 text-sm text-white/80 outline-none focus:border-[#ffd23f]/50"
            >
              <option value="all">All payments</option>
              <option value="bkash">bKash</option>
              <option value="nagad">Nagad</option>
              <option value="cod">Cash on delivery</option>
            </select>
            <button
              type="button"
              data-testid="orders-export"
              onClick={() => downloadOrdersCsv(orders)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-white/80 hover:bg-white/10"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-white/10 bg-transparent px-4 text-sm text-white/50 hover:border-white/20 hover:text-white/80"
            >
              Clear
            </button>
          </div>

          <div className="overflow-x-auto">
            <table data-testid="orders-table" className="w-full min-w-[900px] border-collapse text-left">
              <thead className="bg-black/20">
                <tr>
                  <SortTh label="Order" sortField="order_number" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                  <SortTh label="Customer" sortField="customer_name" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                  <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Items</th>
                  <th scope="col" className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Payment</th>
                  <SortTh label="Total" sortField="total_bdt" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                  <SortTh label="Status" sortField="status" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <tr key={`skeleton-${index}`}>
                      <td colSpan={6} className="border-t border-white/5 px-4 py-4">
                        <div className="h-5 animate-pulse rounded bg-white/5" />
                      </td>
                    </tr>
                  ))
                ) : visible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border-t border-white/5 px-4 py-14 text-center">
                      <div className="font-display text-2xl text-white/70">No orders match</div>
                      <div className="mt-1 text-sm text-white/35">Try a different search or clear filters.</div>
                    </td>
                  </tr>
                ) : (
                  visible.map((order) => (
                    <tr
                      key={order.id}
                      data-testid="order-row"
                      tabIndex={0}
                      onClick={() => setSelectedId(order.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedId(order.id);
                        }
                      }}
                      className="cursor-pointer border-t border-white/5 transition hover:bg-white/5"
                    >
                      <td className="px-4 py-3 font-mono text-[11px] text-white/70">{order.order_number}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e62429] font-display text-[11px] text-white">
                            {initialsOf(order.customer_name)}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm text-white/85">{order.customer_name || "—"}</div>
                            <div className="truncate text-[11px] text-white/35">
                              {[order.phone, order.district].filter(Boolean).join(" · ") || "—"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="block max-w-[180px] truncate text-xs text-white/55" title={itemsSummary(order.items)}>
                          {itemsSummary(order.items)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] ${payPill(order.payment_method)}`}>
                          {paymentLabel(order.payment_method)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-white/75">{fmtBdt(order.total_bdt)}</td>
                      <td className="px-4 py-3">
                        <StatusPill status={order.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-[11px] text-white/40">
            <span>
              Showing {visible.length} of {orders.length} orders
            </span>
            <span>
              Filtered value{" "}
              <strong className="font-mono text-white/70">{fmtBdt(filteredValue)}</strong>
            </span>
          </div>
        </section>
      </div>

      {undo ? (
        <div className="fixed bottom-5 left-1/2 z-[130] w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#17171f] px-4 py-3 shadow-2xl">
            <div className="min-w-0">
              <div className="truncate text-sm text-white/80">Status set to {labelOf(undo.newStatus)}</div>
              <div className="truncate text-[11px] text-white/35">{undo.row.order_number}</div>
            </div>
            <button
              type="button"
              data-testid="undo-button"
              onClick={() => void handleUndo()}
              disabled={busy}
              className="shrink-0 rounded-lg border border-[#ffd23f]/40 bg-[#ffd23f]/10 px-3 py-1.5 text-xs font-semibold text-[#ffd23f] hover:bg-[#ffd23f]/20 disabled:opacity-50"
            >
              Undo
            </button>
          </div>
        </div>
      ) : null}

      {mounted && selected
        ? createPortal(
            <div className="fixed inset-0 z-[120]">
              <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={() => setSelectedId(null)}
                aria-hidden="true"
              />
              <aside
                role="dialog"
                aria-modal="true"
                aria-label={selected.order_number}
                className="relative ml-auto flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-white/10 bg-[#0a0a0f] shadow-2xl"
              >
                <div data-testid="orders-drawer" className="flex min-h-0 flex-1 flex-col">
                  <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <div className="kicker text-[10px] text-white/35">ORDER · {fmtKicker(selected.created_at)}</div>
                      <h2 className="mt-1 truncate font-display text-2xl tracking-wide text-white sm:text-3xl">
                        {selected.order_number}
                      </h2>
                    </div>
                    <button
                      type="button"
                      aria-label="Close"
                      onClick={() => setSelectedId(null)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/50 hover:text-white"
                    >
                      ✕
                    </button>
                  </header>

                  <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111118] p-5">
                      <div className="halftone pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
                      <div className="relative flex items-start justify-between gap-3">
                        <StatusPill status={selected.status} />
                        <span className="sfx -rotate-3 text-2xl tracking-wide text-[#ffd23f]">
                          {selected.status === "cancelled" ? "VOID!" : "KA-CHING!"}
                        </span>
                      </div>
                      <div className="relative mt-3 font-display text-[52px] leading-none tracking-tight text-white">
                        {fmtBdt(selected.total_bdt)}
                      </div>
                      <div className="relative mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/45">
                        <span>BDT</span>
                        <span>·</span>
                        <span>{paymentLabel(selected.payment_method)}</span>
                        {selected.transaction_id ? (
                          <>
                            <span>·</span>
                            <span>{selected.transaction_id}</span>
                          </>
                        ) : null}
                        {selected.sender_wallet ? (
                          <>
                            <span>·</span>
                            <span>{selected.sender_wallet}</span>
                          </>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e62429] font-display text-sm text-white">
                          {initialsOf(selected.customer_name)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">{selected.customer_name || "—"}</div>
                          <div className="truncate text-[11px] text-white/40">
                            {[selected.phone, selected.district].filter(Boolean).join(" · ") || "—"}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="drawer-copy"
                        onClick={() => void handleCopy()}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/10 bg-black/20 px-3 text-xs text-white/70 hover:bg-white/10 hover:text-white"
                      >
                        {copied ? "Copied" : "Copy summary"}
                      </button>
                    </div>

                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#101016]">
                      {[
                        [
                          "Product",
                          selItems.length
                            ? selItems
                                .map((item) => item.name ?? "Item")
                                .join(", ")
                            : "—",
                        ],
                        ["Payment", paymentLabel(selected.payment_method)],
                        ["Quantity", selItems.length ? `×${itemCount(selItems)}` : "—"],
                        ["Subtotal", fmtBdt(selected.subtotal_bdt)],
                        ["Delivery", fmtBdt(selected.delivery_fee_bdt)],
                        ["Placed", fmtDateTime(selected.created_at)],
                        ["Order ID", selected.id],
                        ["Address", [selected.address, selected.district].filter(Boolean).join(", ") || "—"],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 border-b border-white/5 px-4 py-2.5 last:border-b-0"
                        >
                          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">{label}</div>
                          <div className="break-words text-sm text-white/75">{value}</div>
                        </div>
                      ))}
                    </div>

                    {selected.note ? (
                      <div className="relative overflow-hidden rounded-2xl border border-[#ffd23f]/25 bg-[#ffd23f]/5 p-4">
                        <div className="halftone pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
                        <div className="relative flex items-center gap-2">
                          <span className="sfx text-lg text-[#ffd23f]">NOTE!</span>
                          <span className="text-[10px] uppercase tracking-[0.16em] text-white/30">Customer note</span>
                        </div>
                        <p className="relative mt-2 whitespace-pre-wrap text-sm text-white/75">{selected.note}</p>
                      </div>
                    ) : null}

                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Line items</h3>
                        <span className="font-mono text-[10px] text-white/30">{itemCount(selItems)} pcs</span>
                      </div>
                      <div className="overflow-hidden rounded-2xl border border-white/10">
                        {selItems.length === 0 ? (
                          <div className="px-4 py-5 text-sm text-white/35">No line items.</div>
                        ) : (
                          selItems.map((item, index) => {
                            const qty = Number(item.quantity ?? 1) || 1;
                            const unit = num(item.unitPriceBdt);
                            return (
                              <div
                                key={item.id ?? `${item.name ?? "item"}-${index}`}
                                className="flex items-center justify-between gap-3 border-b border-white/5 px-4 py-3 last:border-b-0"
                              >
                                <div className="min-w-0">
                                  <div className="truncate text-sm text-white/80">{item.name ?? "Item"}</div>
                                  <div className="text-[10px] text-white/35">
                                    ×{qty} · {fmtBdt(unit)}
                                  </div>
                                </div>
                                <div className="shrink-0 font-mono text-xs text-white/60">{fmtBdt(unit * qty)}</div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Change status</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {STATUS_KEYS.map((key) => {
                          const active = selected.status === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              data-testid={`drawer-status-${key}`}
                              aria-pressed={active}
                              disabled={busy}
                              onClick={() => void changeStatus(selected, key)}
                              className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs transition disabled:opacity-50 ${
                                active
                                  ? "border-[#ffd23f]/60 bg-[#ffd23f]/10 text-[#ffd23f]"
                                  : "border-white/10 bg-white/5 text-white/55 hover:border-white/20 hover:text-white/85"
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_META[key].dot}`} />
                              <span className="truncate">{STATUS_META[key].label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">History</h3>
                      {historyLoading ? (
                        <div className="h-12 animate-pulse rounded-xl bg-white/5" />
                      ) : history.length === 0 ? (
                        <div className="rounded-xl border border-white/10 px-4 py-3 text-xs text-white/35">No history yet.</div>
                      ) : (
                        <div className="space-y-2">
                          {history.map((entry) => (
                            <div key={entry.id} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5">
                              <div className="font-mono text-[11px] text-white/65">
                                {entry.field ?? "field"}: {entry.old_value ?? "—"} → {entry.new_value ?? "—"}
                              </div>
                              <div className="mt-1 text-[10px] text-white/35">
                                {fmtShort(entry.created_at)} · {entry.changed_by || "system"}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <footer className="border-t border-white/10 bg-[#0a0a0f]/95 p-4 sm:px-6">
                    <div className="flex flex-wrap items-center gap-2">
                      {nextKey && selMeta?.nextLabel ? (
                        <button
                          type="button"
                          data-testid="drawer-next"
                          disabled={busy}
                          onClick={() => {
                            if (nextKey) void changeStatus(selected, nextKey);
                          }}
                          className="inline-flex h-10 flex-1 items-center justify-center rounded-xl bg-[#ffd23f] px-4 text-sm font-semibold text-black hover:bg-[#ffe27a] disabled:opacity-50"
                        >
                          {selMeta.nextLabel}
                        </button>
                      ) : null}
                      {selected.status !== "delivered" && selected.status !== "cancelled" ? (
                        <button
                          type="button"
                          data-testid="drawer-cancel"
                          disabled={busy}
                          onClick={() => void changeStatus(selected, "cancelled")}
                          className="inline-flex h-10 items-center justify-center rounded-xl border border-red-400/40 bg-red-500/10 px-4 text-sm font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                        >
                          Cancel order
                        </button>
                      ) : null}
                    </div>
                    <div className="mt-2 text-[10px] text-white/30">Every change is logged in the audit trail.</div>
                  </footer>
                </div>
              </aside>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
