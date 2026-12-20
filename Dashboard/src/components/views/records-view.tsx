"use client";
import { Archive, CheckCheck, Eye, Flag, Heart, MoreHorizontal, Send, Star, Trash2, Type } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { DataTable, type BulkAction, type Column, type FilterDef } from "@/components/ui/data-table";
import { Avatar, Button, ConfirmDialog, Drawer, MenuItem, PageHeader, Pill, Popover, StatusPill } from "@/components/ui/primitives";
import { ENTRY_TYPES, REALMS } from "@/lib/mock-data-constants";
import { useNow } from "@/lib/hooks";
import { useDeleteEntries, useEntries, useUpdateEntries } from "@/lib/queries";
import type { Entry, EntryStatus } from "@/lib/types";
import { cn, fmtCompact, fmtDate, fmtNumber, timeAgo } from "@/lib/utils";

const STATUSES: EntryStatus[] = ["published", "review", "draft", "flagged", "archived"];

export function RecordsView() {
  const { data, isLoading } = useEntries();
  const update = useUpdateEntries();
  const del = useDeleteEntries();
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("id");
  const [confirm, setConfirm] = useState<string[] | null>(null);
  const now = useNow(30000);

  const open = useMemo(() => data?.find((e) => e.id === openId) ?? null, [data, openId]);
  const setOpen = useCallback((e: Entry | null) => router.replace(e ? `/records?id=${e.id}` : "/records", { scroll: false }), [router]);
  const setStatus = useCallback((ids: string[], status: EntryStatus) => update.mutate({ ids, patch: { status } }), [update]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    data?.forEach((e) => (m[e.status] = (m[e.status] ?? 0) + 1));
    return m;
  }, [data]);

  const columns = useMemo<Column<Entry>[]>(
    () => [
      {
        id: "title",
        header: "Entry",
        sort: (e) => e.title,
        cell: (e) => (
          <div className="flex min-w-[240px] items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-[4px] bg-white/[0.04] font-display text-xs text-accent ring-1 ring-inset ring-white/[0.07]">{e.type.slice(0, 2).toUpperCase()}</span>
            <div className="min-w-0">
              <div className="truncate font-medium text-web">{e.title}</div>
              <div className="truncate font-mono text-[10.5px] text-dim">
                {e.type} · {e.realm}
              </div>
            </div>
          </div>
        ),
      },
      { id: "status", header: "Status", sort: (e) => e.status, cell: (e) => <StatusPill value={e.status} /> },
      {
        id: "author",
        header: "Author",
        sort: (e) => e.authorName,
        hideBelow: "lg",
        cell: (e) => (
          <div className="flex items-center gap-2">
            <Avatar name={e.authorName} hue={e.authorHue} size={24} />
            <span className="truncate text-[13px] text-web/85">{e.authorName}</span>
          </div>
        ),
      },
      { id: "views", header: "Views", align: "right", sort: (e) => e.views, cell: (e) => <span className="font-mono text-[13px]">{fmtCompact(e.views)}</span> },
      {
        id: "rating",
        header: "Rating",
        align: "right",
        sort: (e) => e.rating,
        hideBelow: "xl",
        cell: (e) => (
          <span className="inline-flex items-center gap-1 font-mono text-[13px]">
            <Star className="size-3 fill-warn text-warn" />
            {e.rating.toFixed(1)}
          </span>
        ),
      },
      { id: "updated", header: "Updated", sort: (e) => e.updatedAt, hideBelow: "lg", cell: (e) => <span className="whitespace-nowrap font-mono text-[11.5px] text-muted">{timeAgo(e.updatedAt, now)}</span> },
    ],
    [now],
  );

  const filters = useMemo<FilterDef<Entry>[]>(
    () => [
      { id: "status", label: "Status", get: (e) => e.status, options: STATUSES.map((s) => ({ value: s, label: s })) },
      { id: "type", label: "Type", get: (e) => e.type, options: ENTRY_TYPES.map((s) => ({ value: s, label: s })) },
      { id: "realm", label: "Realm", get: (e) => e.realm, options: REALMS.map((s) => ({ value: s, label: s })) },
    ],
    [],
  );

  const bulk = useMemo<BulkAction[]>(
    () => [
      { id: "pub", label: "Publish", icon: CheckCheck, run: (ids) => setStatus(ids, "published") },
      { id: "rev", label: "Review", icon: Send, run: (ids) => setStatus(ids, "review") },
      { id: "arc", label: "Archive", icon: Archive, run: (ids) => setStatus(ids, "archived") },
      { id: "del", label: "Delete", icon: Trash2, tone: "danger", run: (ids) => setConfirm(ids) },
    ],
    [setStatus],
  );

  const rowActions = useCallback(
    (e: Entry) => (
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
            <MenuItem icon={<Eye className="size-4" />} onClick={() => (setOpen(e), close())}>
              Open details
            </MenuItem>
            {e.status !== "published" && (
              <MenuItem icon={<CheckCheck className="size-4 text-ok" />} onClick={() => (setStatus([e.id], "published"), close())}>
                Publish
              </MenuItem>
            )}
            {e.status !== "flagged" && (
              <MenuItem icon={<Flag className="size-4 text-warn" />} onClick={() => (setStatus([e.id], "flagged"), close())}>
                Flag
              </MenuItem>
            )}
            <MenuItem icon={<Archive className="size-4" />} onClick={() => (setStatus([e.id], "archived"), close())}>
              Archive
            </MenuItem>
            <MenuItem danger icon={<Trash2 className="size-4" />} onClick={() => (setConfirm([e.id]), close())}>
              Delete
            </MenuItem>
          </>
        )}
      </Popover>
    ),
    [setOpen, setStatus],
  );

  const searchText = useCallback((e: Entry) => `${e.title} ${e.realm} ${e.authorName} ${e.type} ${e.tags.join(" ")}`, []);
  const exportMap = useCallback((e: Entry) => ({ id: e.id, title: e.title, type: e.type, status: e.status, realm: e.realm, author: e.authorName, views: e.views, likes: e.likes, rating: e.rating, words: e.words, tags: e.tags, created: e.createdAt, updated: e.updatedAt }), []);

  return (
    <>
      <PageHeader issue="Issue #02 · Records" title="The Lore Vault" description="Every entry woven into Mythoria. Search instantly, filter by realm, bulk-publish, and inspect any thread of canon." />

      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {STATUSES.map((s) => (
          <div key={s} className="flex shrink-0 items-center gap-2 rounded-[4px] bg-white/[0.03] px-3 py-2 ring-1 ring-inset ring-white/[0.06]">
            <StatusPill value={s} />
            <span className="font-display text-xl tabular-nums">{counts[s] ?? "—"}</span>
          </div>
        ))}
      </div>

      <DataTable
        rows={data}
        loading={isLoading}
        columns={columns}
        filters={filters}
        searchText={searchText}
        searchPlaceholder="Search title, realm, author, tag…"
        bulkActions={bulk}
        rowActions={rowActions}
        onRowClick={setOpen}
        exportName="entries"
        exportMap={exportMap}
        initialSort={{ id: "updated", dir: "desc" }}
        mobileCard={(e) => (
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="font-medium leading-snug">{e.title}</div>
              <StatusPill value={e.status} />
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-dim">
              {e.type} · {e.realm} · {fmtCompact(e.views)} views · {timeAgo(e.updatedAt, now)}
            </div>
          </div>
        )}
      />

      <Drawer
        open={Boolean(open)}
        onClose={() => setOpen(null)}
        kicker={open ? `${open.type} · ${open.id}` : ""}
        title={open?.title}
        footer={
          open && (
            <>
              {open.status !== "published" && (
                <Button variant="primary" size="sm" onClick={() => setStatus([open.id], "published")}>
                  <CheckCheck className="size-3.5" /> Publish
                </Button>
              )}
              {open.status !== "review" && (
                <Button size="sm" onClick={() => setStatus([open.id], "review")}>
                  <Send className="size-3.5" /> Send to review
                </Button>
              )}
              {open.status !== "flagged" && (
                <Button size="sm" variant="subtle" onClick={() => setStatus([open.id], "flagged")}>
                  <Flag className="size-3.5" /> Flag
                </Button>
              )}
              <Button size="sm" variant="danger" className="ml-auto" onClick={() => setConfirm([open.id])}>
                <Trash2 className="size-3.5" /> Delete
              </Button>
            </>
          )
        }
      >
        {open && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill value={open.status} />
              <Pill tone="blue">{open.realm}</Pill>
              {open.tags.map((t) => (
                <Pill key={t}>#{t}</Pill>
              ))}
            </div>
            <div className="halftone relative overflow-hidden rounded-[4px] bg-white/[0.03] p-5 ring-1 ring-inset ring-white/[0.06]">
              <div className="sfx absolute right-3 top-2 rotate-6 text-lg">LORE!</div>
              <p className="pr-12 text-sm leading-relaxed text-web/85">{open.excerpt}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { icon: Eye, k: "Views", v: fmtNumber(open.views) },
                { icon: Heart, k: "Likes", v: fmtNumber(open.likes) },
                { icon: Star, k: "Rating", v: open.rating.toFixed(1) },
                { icon: Type, k: "Words", v: fmtNumber(open.words) },
              ].map((s) => (
                <div key={s.k} className="rounded-[4px] bg-white/[0.03] p-3 ring-1 ring-inset ring-white/[0.05]">
                  <s.icon className="size-3.5 text-accent" />
                  <div className="mt-2 font-display text-2xl tracking-wide">{s.v}</div>
                  <div className="kicker text-[9px]">{s.k}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="kicker mb-3">Change status</div>
              <div className="flex flex-wrap gap-1.5">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setStatus([open.id], s)} className={cn("rounded-[3px] px-2.5 py-1.5 text-xs font-semibold capitalize ring-1 ring-inset transition-colors", open.status === s ? "bg-accent text-white ring-accent" : "text-muted ring-white/10 hover:text-web")}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Author</dt>
                <dd className="flex items-center gap-2">
                  <Avatar name={open.authorName} hue={open.authorHue} size={24} /> {open.authorName}
                </dd>
              </div>
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Type</dt>
                <dd>{open.type}</dd>
              </div>
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Created</dt>
                <dd className="font-mono text-[13px]">{fmtDate(open.createdAt)}</dd>
              </div>
              <div>
                <dt className="kicker mb-1 text-[9.5px]">Last updated</dt>
                <dd className="font-mono text-[13px]">{timeAgo(open.updatedAt, now)}</dd>
              </div>
            </dl>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) del.mutate(confirm);
          if (confirm?.includes(openId ?? "")) setOpen(null);
        }}
        title={`Delete ${confirm?.length === 1 ? "this entry" : `${confirm?.length} entries`}?`}
        body="This removes the record from Mythoria. In live mode this calls DELETE on the Mythoria API."
        confirmLabel="Delete forever"
      />
    </>
  );
}
