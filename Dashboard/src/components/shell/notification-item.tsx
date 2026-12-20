"use client";
import { Bug, Mail, ScrollText, ShieldAlert, ShoppingBag, UserPlus, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { AppNotification, NotificationKind } from "@/lib/types";
import { cn, timeAgo } from "@/lib/utils";

export const KIND_META: Record<NotificationKind, { icon: LucideIcon; color: string; label: string }> = {
  order: { icon: ShoppingBag, color: "text-ok bg-ok/10 ring-ok/25", label: "Orders" },
  user: { icon: UserPlus, color: "text-volt bg-volt/10 ring-volt/25", label: "Users" },
  entry: { icon: ScrollText, color: "text-glitch bg-glitch/10 ring-glitch/25", label: "Entries" },
  system: { icon: Bug, color: "text-cyan bg-cyan/10 ring-cyan/25", label: "System" },
  security: { icon: ShieldAlert, color: "text-bad bg-bad/10 ring-bad/25", label: "Security" },
};

export function NotificationItem({ n, now, onRead, onNavigate }: { n: AppNotification; now: number; onRead: (id: string) => void; onNavigate?: () => void }) {
  const meta = KIND_META[n.kind] ?? { icon: Mail, color: "text-muted bg-white/5 ring-white/10", label: n.kind };
  const Icon = meta.icon;
  const content = (
    <>
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-[4px] ring-1 ring-inset", meta.color)}>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-sm", n.read ? "text-web/80" : "font-semibold text-white")}>{n.title}</span>
          {!n.read && <span className="size-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_8px_var(--accent)]" />}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-muted">{n.body}</span>
        <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-dim">
          {meta.label} · {timeAgo(n.createdAt, now)}
        </span>
      </span>
    </>
  );
  const cls = cn("group relative flex w-full items-start gap-3 rounded-[4px] p-3 text-left transition-colors hover:bg-white/[0.04]", !n.read && "bg-accent/[0.04]");
  return n.href ? (
    <Link
      href={n.href}
      className={cls}
      onClick={() => {
        if (!n.read) onRead(n.id);
        onNavigate?.();
      }}
    >
      {content}
    </Link>
  ) : (
    <button className={cls} onClick={() => !n.read && onRead(n.id)}>
      {content}
    </button>
  );
}
