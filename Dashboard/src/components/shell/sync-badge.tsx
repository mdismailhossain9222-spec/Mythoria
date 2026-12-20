"use client";
import Link from "next/link";
import { useNow } from "@/lib/hooks";
import { useSync } from "@/lib/sync";
import type { SyncStatus } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";
import { Popover } from "@/components/ui/primitives";

export const STATUS_META: Record<SyncStatus, { label: string; dot: string; text: string; desc: string }> = {
  demo: { label: "Demo Data", dot: "bg-violet-400", text: "text-violet-300", desc: "Running on the built-in living mock universe. No API required." },
  connecting: { label: "Connecting", dot: "bg-warn", text: "text-warn", desc: "Opening a realtime channel to the Mythoria API…" },
  live: { label: "Live", dot: "bg-ok", text: "text-ok", desc: "Realtime push channel open. Records stream in instantly." },
  polling: { label: "Live · Polling", dot: "bg-cyan", text: "text-cyan", desc: "Push unavailable — smart polling keeps data fresh." },
  reconnecting: { label: "Reconnecting", dot: "bg-warn", text: "text-warn", desc: "Connection dropped. Retrying with backoff…" },
  offline: { label: "Offline", dot: "bg-bad", text: "text-bad", desc: "Browser is offline. Data will resync when back online." },
};

export function SyncDot({ status, className }: { status: SyncStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span className={cn("relative flex size-2", className)}>
      {status !== "offline" && <span className={cn("absolute inline-flex size-full animate-ping-slow rounded-full opacity-70", m.dot)} />}
      <span className={cn("relative inline-flex size-2 rounded-full", m.dot)} />
    </span>
  );
}

export function SyncBadge({ compact = false }: { compact?: boolean }) {
  const { status, lastSyncedAt, eventCount, mode, refetchInterval } = useSync();
  const now = useNow(1000);
  const m = STATUS_META[status];
  return (
    <Popover
      align="right"
      className="w-72 p-0"
      trigger={({ toggle }) => (
        <button
          onClick={toggle}
          className="flex h-9 items-center gap-2 rounded-[4px] bg-white/[0.04] px-3 ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.07]"
          aria-label={`Sync status: ${m.label}`}
        >
          <SyncDot status={status} />
          <span className={cn("font-mono text-[11px] font-semibold uppercase tracking-wider", m.text)}>{m.label}</span>
          {!compact && lastSyncedAt && <span className="hidden font-mono text-[11px] text-dim xl:inline">· {timeAgo(lastSyncedAt, now)}</span>}
        </button>
      )}
    >
      {() => (
        <div className="overflow-hidden">
          <div className="h-1 bg-[linear-gradient(90deg,var(--accent),var(--accent-2))]" />
          <div className="p-4">
            <div className="kicker mb-1">Sync channel</div>
            <div className={cn("font-display text-xl tracking-wide", m.text)}>{m.label}</div>
            <p className="mt-1 text-xs text-muted">{m.desc}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 font-mono text-[11px]">
              <div>
                <dt className="text-dim">MODE</dt>
                <dd className="uppercase text-web">{mode}</dd>
              </div>
              <div>
                <dt className="text-dim">LAST SYNC</dt>
                <dd className="text-web">{lastSyncedAt ? timeAgo(lastSyncedAt, now) : "—"}</dd>
              </div>
              <div>
                <dt className="text-dim">EVENTS</dt>
                <dd className="text-web">{eventCount}</dd>
              </div>
              <div>
                <dt className="text-dim">POLLING</dt>
                <dd className="text-web">{refetchInterval ? `${refetchInterval / 1000}s` : "push"}</dd>
              </div>
            </dl>
            {mode === "demo" && (
              <p className="mt-4 rounded-[3px] bg-white/[0.04] p-2.5 text-[11px] leading-relaxed text-muted">
                Go live by setting <code className="text-web">NEXT_PUBLIC_MYTHORIA_API_URL</code>.{" "}
                <Link href="/settings" className="text-accent underline-offset-2 hover:underline">
                  Connection settings →
                </Link>
              </p>
            )}
          </div>
        </div>
      )}
    </Popover>
  );
}
