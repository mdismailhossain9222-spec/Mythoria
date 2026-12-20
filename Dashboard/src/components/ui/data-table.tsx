"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, FileJson, FileSpreadsheet, ListFilter, Search, X, type LucideIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { exportRows } from "@/lib/export";
import { isTypingTarget, useMounted } from "@/lib/hooks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Button, Checkbox, EmptyState, Kbd, MenuItem, Popover, Skeleton } from "./primitives";

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  className?: string;
  hideBelow?: "lg" | "xl";
  align?: "left" | "right";
}

export interface FilterDef<T> {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  get: (row: T) => string;
}

export interface BulkAction {
  id: string;
  label: string;
  icon?: LucideIcon;
  tone?: "default" | "danger";
  run: (ids: string[]) => void;
}

interface Props<T extends { id: string }> {
  rows: T[] | undefined;
  loading?: boolean;
  columns: Column<T>[];
  filters?: FilterDef<T>[];
  searchText: (row: T) => string;
  searchPlaceholder?: string;
  bulkActions?: BulkAction[];
  rowActions?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  mobileCard: (row: T) => ReactNode;
  exportName: string;
  exportMap?: (row: T) => Record<string, unknown>;
  initialSort?: { id: string; dir: "asc" | "desc" };
  toolbarExtra?: ReactNode;
}

const hideCls = { lg: "hidden lg:table-cell", xl: "hidden xl:table-cell" } as const;

export function DataTable<T extends { id: string }>(p: Props<T>) {
  const [query, setQuery] = useState("");
  const dq = useDeferredValue(query);
  const [active, setActive] = useState<Record<string, string[]>>({});
  const [sort, setSort] = useState<{ id: string; dir: "asc" | "desc" } | null>(p.initialSort ?? null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(15);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const searchRef = useRef<HTMLInputElement>(null);
  const mounted = useMounted();

  // live-row highlighting
  const seen = useRef<Set<string> | null>(null);
  const fresh = useMemo(() => {
    if (!p.rows) return new Set<string>();
    if (!seen.current) {
      seen.current = new Set(p.rows.map((r) => r.id));
      return new Set<string>();
    }
    const s = new Set<string>();
    for (const r of p.rows) if (!seen.current.has(r.id)) s.add(r.id);
    return s;
  }, [p.rows]);
  useEffect(() => {
    fresh.forEach((id) => seen.current?.add(id));
  }, [fresh]);

  // "/" focuses search
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "/" && !isTypingTarget(e.target)) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  const filtered = useMemo(() => {
    let rows = p.rows ?? [];
    const q = dq.trim().toLowerCase();
    if (q) rows = rows.filter((r) => p.searchText(r).toLowerCase().includes(q));
    for (const f of p.filters ?? []) {
      const vals = active[f.id];
      if (vals?.length) rows = rows.filter((r) => vals.includes(f.get(r)));
    }
    if (sort) {
      const col = p.columns.find((c) => c.id === sort.id);
      if (col?.sort) {
        const get = col.sort;
        const dir = sort.dir === "asc" ? 1 : -1;
        rows = [...rows].sort((a, b) => {
          const va = get(a);
          const vb = get(b);
          return (typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb))) * dir;
        });
      }
    }
    return rows;
  }, [p.rows, dq, active, sort, p.filters, p.columns, p.searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const pageRows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);
  useEffect(() => setPage(0), [dq, active, pageSize]);

  // drop selections that no longer exist
  useEffect(() => {
    if (!p.rows || selected.size === 0) return;
    const ids = new Set(p.rows.map((r) => r.id));
    const next = new Set([...selected].filter((id) => ids.has(id)));
    if (next.size !== selected.size) setSelected(next);
  }, [p.rows, selected]);

  const allOnPage = pageRows.length > 0 && pageRows.every((r) => selected.has(r.id));
  const someOnPage = pageRows.some((r) => selected.has(r.id));
  const toggleAll = (v: boolean) => {
    const next = new Set(selected);
    pageRows.forEach((r) => (v ? next.add(r.id) : next.delete(r.id)));
    setSelected(next);
  };
  const toggle = (id: string, v: boolean) => {
    const next = new Set(selected);
    if (v) next.add(id);
    else next.delete(id);
    setSelected(next);
  };

  const onSort = (c: Column<T>) => {
    if (!c.sort) return;
    setSort((s) => (s?.id !== c.id ? { id: c.id, dir: "desc" } : s.dir === "desc" ? { id: c.id, dir: "asc" } : null));
  };

  const doExport = (format: "csv" | "json") => {
    const src = selected.size ? filtered.filter((r) => selected.has(r.id)) : filtered;
    const rows = src.map((r) => (p.exportMap ? p.exportMap(r) : (r as unknown as Record<string, unknown>)));
    exportRows(rows, p.exportName, format);
    toast.success(`Exported ${rows.length} rows`, `${p.exportName}.${format}`);
  };

  const activeCount = Object.values(active).reduce((a, v) => a + v.length, 0);
  const counts = (f: FilterDef<T>) => {
    const m: Record<string, number> = {};
    for (const r of p.rows ?? []) {
      const v = f.get(r);
      m[v] = (m[v] ?? 0) + 1;
    }
    return m;
  };

  return (
    <div className="panel cut notch overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 xl:flex-row xl:items-center">
        <div className="relative flex-1 xl:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={p.searchPlaceholder ?? "Search…"}
            className="h-10 w-full rounded-[4px] bg-white/[0.04] pl-9 pr-16 text-sm outline-none ring-1 ring-inset ring-white/[0.08] transition-shadow placeholder:text-dim focus:ring-accent/60"
            aria-label="Search table"
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
            {query ? (
              <button onClick={() => setQuery("")} className="text-dim hover:text-web" aria-label="Clear search">
                <X className="size-4" />
              </button>
            ) : (
              <Kbd>/</Kbd>
            )}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {p.filters?.map((f) => {
            const vals = active[f.id] ?? [];
            const c = counts(f);
            return (
              <Popover
                key={f.id}
                trigger={({ toggle, open }) => (
                  <button
                    onClick={toggle}
                    className={cn(
                      "flex h-9 items-center gap-1.5 rounded-[4px] px-3 text-xs font-semibold ring-1 ring-inset transition-colors",
                      vals.length ? "bg-accent/15 text-white ring-accent/50" : "text-muted ring-white/10 hover:text-web",
                      open && "ring-accent/60",
                    )}
                  >
                    <ListFilter className="size-3.5" />
                    {f.label}
                    {vals.length > 0 && <span className="grid h-4 min-w-4 place-items-center rounded-[2px] bg-accent px-1 font-mono text-[10px] text-white">{vals.length}</span>}
                  </button>
                )}
              >
                {() => (
                  <div className="w-56">
                    <div className="kicker px-2 pb-1 pt-1 text-[9.5px]">{f.label}</div>
                    {f.options.map((o) => {
                      const on = vals.includes(o.value);
                      return (
                        <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-[3px] px-2 py-1.5 text-sm hover:bg-white/[0.05]">
                          <Checkbox label={o.label} checked={on} onChange={(v) => setActive((a) => ({ ...a, [f.id]: v ? [...vals, o.value] : vals.filter((x) => x !== o.value) }))} />
                          <span className="flex-1 capitalize">{o.label}</span>
                          <span className="font-mono text-[10px] text-dim">{c[o.value] ?? 0}</span>
                        </label>
                      );
                    })}
                    {vals.length > 0 && (
                      <button onClick={() => setActive((a) => ({ ...a, [f.id]: [] }))} className="mt-1 w-full rounded-[3px] px-2 py-1.5 text-left text-xs text-accent hover:bg-white/[0.05]">
                        Clear filter
                      </button>
                    )}
                  </div>
                )}
              </Popover>
            );
          })}
          {activeCount > 0 && (
            <button onClick={() => setActive({})} className="h-9 px-2 text-xs text-muted underline-offset-2 hover:text-web hover:underline">
              Reset
            </button>
          )}
          <div className="ml-auto flex items-center gap-2 xl:ml-2">
            {p.toolbarExtra}
            <Popover
              align="right"
              trigger={({ toggle }) => (
                <Button size="sm" variant="subtle" onClick={toggle}>
                  <Download className="size-3.5" /> Export
                </Button>
              )}
            >
              {(close) => (
                <>
                  <div className="kicker px-2.5 pb-1 pt-1 text-[9.5px]">{selected.size ? `${selected.size} selected` : `${filtered.length} rows`}</div>
                  <MenuItem icon={<FileSpreadsheet className="size-4 text-ok" />} onClick={() => (doExport("csv"), close())}>
                    Download CSV
                  </MenuItem>
                  <MenuItem icon={<FileJson className="size-4 text-volt" />} onClick={() => (doExport("json"), close())}>
                    Download JSON
                  </MenuItem>
                </>
              )}
            </Popover>
          </div>
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/[0.06] text-left">
              {p.bulkActions && (
                <th className="w-12 pl-5">
                  <Checkbox label="Select all on page" checked={allOnPage} indeterminate={!allOnPage && someOnPage} onChange={toggleAll} />
                </th>
              )}
              {p.columns.map((c) => (
                <th key={c.id} className={cn("whitespace-nowrap px-3 py-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-dim", c.hideBelow && hideCls[c.hideBelow], c.align === "right" && "text-right")}>
                  {c.sort ? (
                    <button onClick={() => onSort(c)} className={cn("inline-flex items-center gap-1 transition-colors hover:text-web", sort?.id === c.id && "text-accent")}>
                      {c.header}
                      {sort?.id === c.id ? sort.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ArrowUpDown className="size-3 opacity-40" />}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
              {p.rowActions && <th className="w-12" />}
            </tr>
          </thead>
          <tbody>
            {p.loading &&
              Array.from({ length: 8 }, (_, i) => (
                <tr key={i} className="border-b border-white/[0.04]">
                  {p.bulkActions && <td className="pl-5" />}
                  {p.columns.map((c) => (
                    <td key={c.id} className={cn("px-3 py-4", c.hideBelow && hideCls[c.hideBelow])}>
                      <Skeleton className="h-4 w-[80%]" />
                    </td>
                  ))}
                  {p.rowActions && <td />}
                </tr>
              ))}
            {!p.loading &&
              pageRows.map((r) => {
                const sel = selected.has(r.id);
                return (
                  <tr
                    key={r.id}
                    onClick={() => p.onRowClick?.(r)}
                    className={cn(
                      "group relative border-b border-white/[0.04] transition-colors",
                      p.onRowClick && "cursor-pointer",
                      sel ? "bg-accent/[0.08]" : "hover:bg-white/[0.025]",
                      fresh.has(r.id) && "animate-flash",
                    )}
                  >
                    {p.bulkActions && (
                      <td className="relative pl-5">
                        <span className={cn("absolute inset-y-0 left-0 w-[3px] bg-accent transition-opacity", sel ? "opacity-100" : "opacity-0 group-hover:opacity-60")} />
                        <Checkbox label="Select row" checked={sel} onChange={(v) => toggle(r.id, v)} />
                      </td>
                    )}
                    {p.columns.map((c) => (
                      <td key={c.id} className={cn("row-py px-3", c.hideBelow && hideCls[c.hideBelow], c.align === "right" && "text-right", c.className)}>
                        {c.cell(r)}
                      </td>
                    ))}
                    {p.rowActions && (
                      <td className="pr-3 text-right" onClick={(e) => e.stopPropagation()}>
                        {p.rowActions(r)}
                      </td>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="divide-y divide-white/[0.05] md:hidden">
        {p.loading && Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="m-4 h-20" />)}
        {!p.loading &&
          pageRows.map((r) => (
            <div key={r.id} onClick={() => p.onRowClick?.(r)} className={cn("flex gap-3 p-4 active:bg-white/[0.03]", selected.has(r.id) && "bg-accent/[0.08]", fresh.has(r.id) && "animate-flash")}>
              {p.bulkActions && (
                <div className="pt-0.5">
                  <Checkbox label="Select row" checked={selected.has(r.id)} onChange={(v) => toggle(r.id, v)} />
                </div>
              )}
              <div className="min-w-0 flex-1">{p.mobileCard(r)}</div>
              {p.rowActions && <div onClick={(e) => e.stopPropagation()}>{p.rowActions(r)}</div>}
            </div>
          ))}
      </div>

      {!p.loading && filtered.length === 0 && <EmptyState title="No records match" body="Try a different search or loosen the filters — the multiverse is big." />}

      {/* Footer / pagination */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3 sm:flex-row">
        <div className="flex items-center gap-3 font-mono text-[11px] text-dim">
          <span>
            {filtered.length ? `${safePage * pageSize + 1}–${Math.min(filtered.length, (safePage + 1) * pageSize)}` : 0} of <span className="text-web">{filtered.length}</span>
          </span>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="h-7 rounded-[3px] bg-white/[0.05] px-1.5 text-[11px] text-web outline-none ring-1 ring-white/10" aria-label="Rows per page">
            {[10, 15, 25, 50, 100].map((n) => (
              <option key={n} value={n} className="bg-panel">
                {n} / page
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" disabled={safePage === 0} onClick={() => setPage(safePage - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" />
          </Button>
          {Array.from({ length: pages }, (_, i) => i)
            .filter((i) => i === 0 || i === pages - 1 || Math.abs(i - safePage) <= 1)
            .map((i, k, arr) => (
              <span key={i} className="flex items-center">
                {k > 0 && arr[k - 1] !== i - 1 && <span className="px-1 text-dim">…</span>}
                <button onClick={() => setPage(i)} className={cn("h-8 min-w-8 rounded-[3px] px-2 font-mono text-xs transition-colors", i === safePage ? "bg-accent text-white" : "text-muted hover:bg-white/[0.06] hover:text-web")}>
                  {i + 1}
                </button>
              </span>
            ))}
          <Button size="icon" variant="ghost" disabled={safePage >= pages - 1} onClick={() => setPage(safePage + 1)} aria-label="Next page">
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      {/* Bulk action bar (portaled so the panel's clip-path/backdrop-filter can't trap it) */}
      {mounted && createPortal(<AnimatePresence>
        {selected.size > 0 && p.bulkActions && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 38 }}
            className="fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-2xl flex-wrap items-center gap-2 rounded-[4px] border border-accent/40 bg-panel-2/95 p-2.5 shadow-[6px_6px_0_0_var(--accent)] backdrop-blur-xl lg:bottom-6"
          >
            <span className="px-2 font-display text-lg tracking-wide">
              {selected.size} <span className="text-muted">selected</span>
            </span>
            <div className="ml-auto flex flex-wrap gap-1.5">
              {p.bulkActions.map((a) => {
                const Icon = a.icon;
                return (
                  <Button
                    key={a.id}
                    size="sm"
                    variant={a.tone === "danger" ? "danger" : "subtle"}
                    onClick={() => {
                      a.run([...selected]);
                      setSelected(new Set());
                    }}
                  >
                    {Icon && <Icon className="size-3.5" />}
                    {a.label}
                  </Button>
                );
              })}
              <Button size="icon" variant="ghost" onClick={() => setSelected(new Set())} aria-label="Clear selection">
                <X className="size-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </div>
  );
}
