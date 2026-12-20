"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { KIND_META, NotificationItem } from "@/components/shell/notification-item";
import { Button, EmptyState, PageHeader, Segmented, Skeleton } from "@/components/ui/primitives";
import { useNow } from "@/lib/hooks";
import { useClearNotifications, useMarkNotifications, useNotifications } from "@/lib/queries";
import type { NotificationKind } from "@/lib/types";
import { cn } from "@/lib/utils";

const KINDS = Object.keys(KIND_META) as NotificationKind[];

export function NotificationsView() {
  const { data, isLoading } = useNotifications();
  const mark = useMarkNotifications();
  const clear = useClearNotifications();
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [kind, setKind] = useState<NotificationKind | "all">("all");
  const now = useNow(10000);

  const unread = data?.filter((n) => !n.read).length ?? 0;
  const list = useMemo(() => (data ?? []).filter((n) => (tab === "all" || !n.read) && (kind === "all" || n.kind === kind)), [data, tab, kind]);
  const kindCounts = useMemo(() => {
    const m: Record<string, number> = {};
    data?.forEach((n) => !n.read && (m[n.kind] = (m[n.kind] ?? 0) + 1));
    return m;
  }, [data]);

  return (
    <>
      <PageHeader
        issue="Issue #07 · Notifications"
        title="Signal Center"
        description="Alerts from every corner of Mythoria. New signals arrive in real time — triage them here."
        actions={
          <>
            <Button variant="primary" onClick={() => mark.mutate({ ids: "all" })} disabled={!unread}>
              <CheckCheck className="size-4" /> Mark all read
            </Button>
            <Button variant="subtle" onClick={() => clear.mutate()}>
              <Trash2 className="size-4" /> Clear read
            </Button>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-4">
          <div className="panel cut halftone p-5">
            <div className="kicker">Unread</div>
            <div className="mt-1 font-display text-6xl tabular-nums text-accent">{data ? unread : "—"}</div>
            <div className="sfx mt-1 inline-block rotate-[-4deg] text-xl">BZZT!</div>
          </div>
          <div className="panel cut p-2">
            <button onClick={() => setKind("all")} className={cn("flex w-full items-center justify-between rounded-[3px] px-3 py-2.5 text-sm transition-colors", kind === "all" ? "bg-accent/15 text-white" : "text-muted hover:text-web")}>
              All signals <span className="font-mono text-[11px]">{data?.length ?? 0}</span>
            </button>
            {KINDS.map((k) => {
              const M = KIND_META[k];
              return (
                <button key={k} onClick={() => setKind(k)} className={cn("flex w-full items-center gap-2.5 rounded-[3px] px-3 py-2.5 text-sm transition-colors", kind === k ? "bg-accent/15 text-white" : "text-muted hover:text-web")}>
                  <M.icon className="size-4" />
                  <span className="flex-1 text-left">{M.label}</span>
                  {kindCounts[k] ? <span className="grid h-5 min-w-5 place-items-center rounded-[3px] bg-accent px-1 font-mono text-[10px] text-white">{kindCounts[k]}</span> : null}
                </button>
              );
            })}
          </div>
        </aside>
        <div className="panel cut notch overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.06] p-4">
            <Segmented
              layoutId="notif-page-tab"
              value={tab}
              onChange={setTab}
              options={[
                { value: "all", label: "All" },
                { value: "unread", label: `Unread (${unread})` },
              ]}
            />
            <span className="font-mono text-[11px] text-dim">{list.length} shown</span>
          </div>
          <div className="space-y-1 p-2 sm:p-3">
            {isLoading && Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-16" />)}
            <AnimatePresence initial={false}>
              {list.map((n) => (
                <motion.div key={n.id} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <NotificationItem n={n} now={now} onRead={(id) => mark.mutate({ ids: [id] })} />
                  </div>
                  <button onClick={() => mark.mutate({ ids: [n.id], read: !n.read })} className="hidden shrink-0 rounded-[3px] px-2 py-1 font-mono text-[10px] uppercase text-dim ring-1 ring-white/10 hover:text-web sm:block">
                    {n.read ? "Unread" : "Read"}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            {!isLoading && list.length === 0 && <EmptyState title="Inbox zero" body="Not a single tingle. Enjoy the quiet." icon="ZZZ…" />}
          </div>
        </div>
      </div>
    </>
  );
}
