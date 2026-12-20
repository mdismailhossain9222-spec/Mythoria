"use client";
import { AnimatePresence, motion } from "framer-motion";
import { memo } from "react";
import { Avatar, Skeleton } from "@/components/ui/primitives";
import { useNow } from "@/lib/hooks";
import type { ActivityLog, Severity } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

export const SEVERITY_DOT: Record<Severity, string> = {
  info: "bg-volt",
  success: "bg-ok",
  warning: "bg-warn",
  danger: "bg-bad",
};

export const ActivityRow = memo(function ActivityRow({ a, now, compact = false }: { a: ActivityLog; now: number; compact?: boolean }) {
  return (
    <div className={cn("relative flex items-start gap-3", compact ? "py-2.5" : "py-3")}>
      <div className="relative">
        <Avatar name={a.actorName} hue={a.actorHue} size={compact ? 28 : 32} />
        <span className={cn("absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-ink", SEVERITY_DOT[a.severity])} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug text-web/90">
          <span className="font-semibold text-white">{a.actorName}</span> <span className="text-muted">{a.action}</span> <span className="font-medium text-web">{a.targetLabel}</span>
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-dim">
          {timeAgo(a.createdAt, now)} · {a.location}
        </p>
      </div>
    </div>
  );
});

export function ActivityFeed({ items, loading, limit = 9 }: { items?: ActivityLog[]; loading?: boolean; limit?: number }) {
  const now = useNow(5000);
  return (
    <div className="relative">
      <div className="absolute bottom-2 left-[15px] top-2 w-px bg-[linear-gradient(180deg,var(--accent),transparent)] opacity-40" />
      {loading &&
        Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex gap-3 py-3">
            <Skeleton className="size-8" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-4/5" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
          </div>
        ))}
      <AnimatePresence initial={false}>
        {items?.slice(0, limit).map((a) => (
          <motion.div
            key={a.id}
            layout="position"
            initial={{ opacity: 0, x: -16, backgroundColor: "rgba(255, 31, 61, 0.16)" }}
            animate={{ opacity: 1, x: 0, backgroundColor: "rgba(255, 31, 61, 0)" }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="-mx-2 rounded-[3px] px-2"
          >
            <ActivityRow a={a} now={now} compact />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
