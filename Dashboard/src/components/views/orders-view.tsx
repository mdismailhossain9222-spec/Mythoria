"use client";
import { CreditCard, MoreHorizontal, Package, Undo2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { DataTable, type BulkAction, type Column, type FilterDef } from "@/components/ui/data-table";
import { Avatar, Button, Drawer, MenuItem, PageHeader, Popover, StatusPill } from "@/components/ui/primitives";
import { useNow } from "@/lib/hooks";
import { useOrders, useUpdateOrders } from "@/lib/queries";
import type { Order, OrderStatus } from "@/lib/types";
import { fmtCurrency, fmtDateTime, timeAgo } from "@/lib/utils";

const STATUSES: OrderStatus[] = ["paid", "shipped", "pending", "refunded", "failed"];

export function OrdersView() {
  const { data, isLoading } = useOrders();
  const update = useUpdateOrders();
  const [open, setOpen] = useState<Order | null>(null);
  const now = useNow(30000);
  const current = open ? data?.find((o) => o.id === open.id) ?? open : null;
  const setStatus = useCallback((ids: string[], status: OrderStatus) => update.mutate({ ids, patch: { status } }), [update]);

  const stats = useMemo(() => {
    const list = data ?? [];
    const paid = list.filter((o) => o.status === "paid" || o.status === "shipped");
    const gross = paid.reduce((a, o) => a + o.amount, 0);
    return [
      { k: "Gross (paid)", v: fmtCurrency(gross, true) },
      { k: "Orders", v: String(list.length) },
      { k: "Avg order", v: fmtCurrency(gross / Math.max(1, paid.length)) },
      { k: "Refund rate", v: `${((list.filter((o) => o.status === "refunded").length / Math.max(1, list.length)) * 100).toFixed(1)}%` },
    ];
  }, [data]);

  const products = useMemo(() => Array.from(new Set((data ?? []).map((o) => o.product))).sort(), [data]);

  const columns = useMemo<Column<Order>[]>(
    () => [
      { id: "number", header: "Order", sort: (o) => o.number, cell: (o) => <span className="font-mono text-[13px] font-semibold text-web">{o.number}</span> },
      {
        id: "customer",
        header: "Customer",
        sort: (o) => o.customerName,
        cell: (o) => (
          <div className="flex min-w-[180px] items-center gap-2.5">
            <Avatar name={o.customerName} hue={o.customerHue} size={28} />
            <div className="min-w-0">
              <div className="truncate text-[13px] font-medium">{o.customerName}</div>
              <div className="truncate font-mono text-[10.5px] text-dim">{o.email}</div>
            </div>
          </div>
        ),
      },
      {
        id: "product",
        header: "Product",
        sort: (o) => o.product,
        hideBelow: "lg",
        cell: (o) => (
          <div>
            <div className="text-[13px]">{o.product}</div>
            <div className="font-mono text-[10.5px] text-dim">
              {o.plan} · ×{o.items}
            </div>
          </div>
        ),
      },
      { id: "status", header: "Status", sort: (o) => o.status, cell: (o) => <StatusPill value={o.status} /> },
      { id: "method", header: "Method", hideBelow: "xl", cell: (o) => <span className="font-mono text-[11.5px] text-muted">{o.method}</span> },
      { id: "amount", header: "Amount", align: "right", sort: (o) => o.amount, cell: (o) => <span className="font-mono text-[13px] font-semibold">{fmtCurrency(o.amount)}</span> },
      { id: "date", header: "Placed", sort: (o) => o.createdAt, hideBelow: "lg", cell: (o) => <span className="whitespace-nowrap font-mono text-[11.5px] text-muted">{timeAgo(o.createdAt, now)}</span> },
    ],
    [now],
  );

  const filters = useMemo<FilterDef<Order>[]>(
    () => [
      { id: "status", label: "Status", get: (o) => o.status, options: STATUSES.map((s) => ({ value: s, label: s })) },
      { id: "product", label: "Product", get: (o) => o.product, options: products.map((s) => ({ value: s, label: s })) },
      { id: "plan", label: "Plan", get: (o) => o.plan, options: ["Monthly", "Annual", "One-time"].map((s) => ({ value: s, label: s })) },
    ],
    [products],
  );

  const bulk = useMemo<BulkAction[]>(
    () => [
      { id: "ship", label: "Mark shipped", icon: Package, run: (ids) => setStatus(ids, "shipped") },
      { id: "paid", label: "Mark paid", icon: CreditCard, run: (ids) => setStatus(ids, "paid") },
      { id: "refund", label: "Refund", icon: Undo2, tone: "danger", run: (ids) => setStatus(ids, "refunded") },
    ],
    [setStatus],
  );

  const searchText = useCallback((o: Order) => `${o.number} ${o.customerName} ${o.email} ${o.product} ${o.method}`, []);

  return (
    <>
      <PageHeader issue="Issue #03 · Orders" title="Cash Register" description="Every purchase across the Mythoria multiverse — streaming in live. Refund, fulfil and export in a couple of clicks." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.k} className="panel cut p-4" style={{ transform: `rotate(${i % 2 ? 0.25 : -0.25}deg)` }}>
            <div className="kicker text-[9.5px]">{s.k}</div>
            <div className="mt-1 font-display text-3xl tracking-wide tabular-nums">{data ? s.v : "—"}</div>
          </div>
        ))}
      </div>
      <DataTable
        rows={data}
        loading={isLoading}
        columns={columns}
        filters={filters}
        searchText={searchText}
        searchPlaceholder="Search order #, customer, product…"
        bulkActions={bulk}
        onRowClick={setOpen}
        exportName="orders"
        initialSort={{ id: "date", dir: "desc" }}
        rowActions={(o) => (
          <Popover
            align="right"
            trigger={({ toggle }) => (
              <Button size="icon" variant="ghost" onClick={toggle} aria-label="Row actions">
                <MoreHorizontal className="size-4" />
              </Button>
            )}
          >
            {(close) => (
              <>
                <MenuItem icon={<Package className="size-4" />} onClick={() => (setStatus([o.id], "shipped"), close())}>
                  Mark shipped
                </MenuItem>
                <MenuItem danger icon={<Undo2 className="size-4" />} onClick={() => (setStatus([o.id], "refunded"), close())}>
                  Refund
                </MenuItem>
              </>
            )}
          </Popover>
        )}
        mobileCard={(o) => (
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold">{o.number}</span>
              <span className="font-mono text-sm font-semibold">{fmtCurrency(o.amount)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="truncate text-xs text-muted">
                {o.customerName} · {o.product}
              </span>
              <StatusPill value={o.status} />
            </div>
          </div>
        )}
      />

      <Drawer
        open={Boolean(current)}
        onClose={() => setOpen(null)}
        kicker={current ? `Order · ${fmtDateTime(current.createdAt)}` : ""}
        title={current?.number}
        width="max-w-md"
        footer={
          current && (
            <>
              <Button size="sm" variant="primary" onClick={() => setStatus([current.id], "shipped")} disabled={current.status === "shipped"}>
                <Package className="size-3.5" /> Mark shipped
              </Button>
              <Button size="sm" variant="danger" className="ml-auto" onClick={() => setStatus([current.id], "refunded")} disabled={current.status === "refunded"}>
                <Undo2 className="size-3.5" /> Refund
              </Button>
            </>
          )
        }
      >
        {current && (
          <div className="space-y-5">
            <div className="halftone relative overflow-hidden rounded-[4px] bg-white/[0.03] p-5 ring-1 ring-inset ring-white/[0.06]">
              <div className="flex items-center justify-between">
                <StatusPill value={current.status} />
                <span className="sfx rotate-6 text-xl">KA-CHING!</span>
              </div>
              <div className="mt-4 font-display text-5xl tracking-wide">{fmtCurrency(current.amount)}</div>
              <div className="mt-1 font-mono text-[11px] text-dim">
                {current.currency} · {current.method}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={current.customerName} hue={current.customerHue} size={40} />
              <div>
                <div className="font-semibold">{current.customerName}</div>
                <div className="font-mono text-[11px] text-dim">
                  {current.email} · {current.country}
                </div>
              </div>
            </div>
            <div className="divide-y divide-dashed divide-white/10 rounded-[4px] ring-1 ring-inset ring-white/[0.06]">
              {[
                ["Product", current.product],
                ["Plan", current.plan],
                ["Quantity", `×${current.items}`],
                ["Placed", fmtDateTime(current.createdAt)],
                ["Order ID", current.id],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                  <span className="text-muted">{k}</span>
                  <span className="text-right font-mono text-[13px]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Drawer>
    </>
  );
}
