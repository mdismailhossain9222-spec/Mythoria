"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Pause, Play, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { Avatar, Button, EmptyState, PageHeader, Pill, Skeleton, StatusPill } from "@/components/ui/primitives";
import { SEVERITY_DOT } from "@/components/widgets/activity-feed";
import { exportRows } from "@/lib/export";
import { useNow } from "@/lib/hooks";
import { useActivity } from "@/lib/queries";
import type { ActivityLog, Severity } from "@/lib/types";
import { cn, fmtDate, fmtTime, timeAgo } from "@/lib/utils";

const SEVERITIES: Severity[] = ["info", "success", "warning", "danger"];
const TARGETS: ActivityLog["targetType"][] = ["entry", "order", "user", "session", "system", "report"];

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return fmtDate(iso, { weekday: "long", month: "short", day: "numeric" });
}

export function ActivityView() {
  const { data, isLoading } = useActivity();
  const [paused, setPaused] = useState<ActivityLog[] | null>(null);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [sev, setSev] = useState<Severity[]>([]);
  const [target, setTarget] = useState<string>("all");
  const [limit, setLimit] = useState(60);
  const now = useNow(10000);

  const source = paused ?? data ?? [];
  const pendingNew = paused && data ? data.length - paused.length : 0;

  const filtered = useMemo(() => {
    const query = dq.trim().toLowerCase();
    return source.filter(
      (a) =>
        (!sev.length || sev.includes(a.severity)) &&
        (target === "all" || a.targetType === target) &&
        (!query || `${a.actorName} ${a.action} ${a.targetLabel} ${a.ip} ${a.location}`.toLowerCase().includes(query)),
    );
  }, [source, dq, sev, target]);

  const stats = useMemo(() => {
    const hour = Date.now() - 3600_000;
    const list = data ?? [];
    return {
      lastHour: list.filter((a) => new Date(a.createdAt).getTime() > hour).length,
      actors: new Set(list.map((a) => a.actorId)).size,
      warnings: list.filter((a) => a.severity === "warning").length,
      danger: list.filter((a) => a.severity === "danger").length,
    };
  }, [data]);

  const groups = useMemo(() => {
    const out: { label: string; items: ActivityLog[] }[] = [];
    for (const a of filtered.slice(0, limit)) {
      const label = dayLabel(a.createdAt);
      const last = out[out.length - 1];
      if (last?.label === label) last.items.push(a);
      else out.push({ label, items: [a] });
    }
    return out;
  }, [filtered, limit]);

  return (
    <>
      <PageHeader
        issue="Issue #06 · Audit Log"
        title="The Daily Bugle"
        description="An immutable trail of who did what, when, and from where. New events append live — pause the presses any time."
        actions={
          <>
            <Button variant={paused ? "primary" : "subtle"} onClick={() => setPaused(paused ? null : data ?? [])}>
              {paused ? <Play className="size-4" /> : <Pause className="size-4" />}
              {paused ? "Resume live" : "Pause stream"}
            </Button>
            <Button onClick={() => exportRows(filtered as unknown as Record<string, unknown>[], "audit-log", "csv")}>
              <Download className="size-4" /> CSV
            </Button>
            <Button variant="ghost" onClick={() => exportRows(filtered as unknown as Record<string, unknown>[], "audit-log", "json")}>
              JSON
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Events · last hour", stats.lastHour, "text-web"],
          ["Unique actors", stats.actors, "text-web"],
          ["Warnings", stats.warnings, "text-warn"],
          ["Critical", stats.danger, "text-bad"],
        ].map(([k, v, c]) => (
          <div key={String(k)} className="panel cut p-4">
            <div className="kicker text-[9.5px]">{k}</div>
            <div className={cn("mt-1 font-display text-3xl tabular-nums", String(c))}>{data ? String(v) : "—"}</div>
          </div>
        ))}
      </div>

      <div className="panel cut notch overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actor, action, IP, location…" className="h-10 w-full rounded-[4px] bg-white/[0.04] pl-9 pr-3 text-sm outline-none ring-1 ring-inset ring-white/[0.08] placeholder:text-dim focus:ring-accent/60" aria-label="Search audit log" />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SEVERITIES.map((s) => (
              <button
                key={s}
                onClick={() => setSev((v) => (v.includes(s) ? v.filter((x) => x !== s) : [...v, s]))}
                className={cn("flex h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-xs font-semibold capitalize ring-1 ring-inset transition-colors", sev.includes(s) ? "bg-white/[0.08] text-white ring-white/30" : "text-muted ring-white/10 hover:text-web")}
              >
                <span className={cn("size-1.5 rounded-full", SEVERITY_DOT[s])} />
                {s}
              </button>
            ))}
            <select value={target} onChange={(e) => setTarget(e.target.value)} className="h-8 rounded-[3px] bg-white/[0.05] px-2 text-xs capitalize text-web outline-none ring-1 ring-inset ring-white/10" aria-label="Target type">
              <option value="all" className="bg-panel">
                All targets
              </option>
              {TARGETS.map((t) => (
                <option key={t} value={t} className="bg-panel capitalize">
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] lg:ml-auto">
            {paused ? (
              <button onClick={() => setPaused(null)} className="rounded-[3px] bg-accent/15 px-2.5 py-1 text-accent ring-1 ring-accent/40">
                ⏸ Paused · {pendingNew} new
              </button>
            ) : (
              <span className="flex items-center gap-2 text-ok">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping-slow rounded-full bg-ok opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-ok" />
                </span>
                STREAMING
              </span>
            )}
          </div>
        </div>

        <div className="px-4 pb-4 sm:px-6">
          {isLoading && Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="my-3 h-12" />)}
          {!isLoading && filtered.length === 0 && <EmptyState title="No events" body="Nothing matches those filters." />}
          {groups.map((g) => (
            <section key={g.label}>
              <div className="sticky top-16 z-10 -mx-4 flex items-center gap-3 bg-ink-2/90 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6">
                <span className="font-display text-sm tracking-[0.15em] text-accent">{g.label.toUpperCase()}</span>
                <span className="h-px flex-1 bg-white/[0.07]" />
                <span className="font-mono text-[10px] text-dim">{g.items.length} events</span>
              </div>
              <ol className="relative ml-[15px] border-l border-white/[0.08]">
                <AnimatePresence initial={false}>
                  {g.items.map((a) => (
                    <motion.li
                      key={a.id}
                      layout="position"
                      initial={{ opacity: 0, x: -12, backgroundColor: "rgba(255, 31, 61, 0.16)" }}
                      animate={{ opacity: 1, x: 0, backgroundColor: "rgba(255, 31, 61, 0)" }}
                      transition={{ duration: 0.5 }}
                      className="relative -ml-px flex flex-col gap-2 rounded-r-[3px] py-3 pl-6 pr-2 sm:flex-row sm:items-center sm:gap-4"
                    >
                      <span className={cn("absolute -left-[5px] top-[22px] size-2.5 rounded-full ring-4 ring-ink sm:top-1/2 sm:-translate-y-1/2", SEVERITY_DOT[a.severity])} />
                      <span className="w-20 shrink-0 font-mono text-[11px] text-dim" title={timeAgo(a.createdAt, now)}>
                        {fmtTime(a.createdAt)}
                      </span>
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar name={a.actorName} hue={a.actorHue} size={28} />
                        <p className="min-w-0 text-[13px] leading-snug">
                          <span className="font-semibold">{a.actorName}</span> <span className="text-muted">{a.action}</span> <span className="text-web">{a.targetLabel}</span>
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pl-[calc(5rem+1rem)] sm:pl-0">
                        <Pill className="normal-case">{a.targetType}</Pill>
                        <StatusPill value={a.severity} />
                        <span className="hidden w-36 truncate text-right font-mono text-[10.5px] text-dim xl:inline">
                          {a.ip} · {a.location}
                        </span>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ol>
            </section>
          ))}
          {filtered.length > limit && (
            <div className="pt-4 text-center">
              <Button variant="subtle" onClick={() => setLimit((l) => l + 60)}>
                Load {Math.min(60, filtered.length - limit)} more · {filtered.length - limit} remaining
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
