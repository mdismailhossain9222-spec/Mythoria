"use client";

import { Popover } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function SyncDot({ className }: { className?: string }) {
  return (
    <span className={cn("relative flex size-2 rounded-full bg-muted", className)} />
  );
}

export function SyncBadge({ compact = false }: { compact?: boolean }) {
  return (
    <Popover
      align="right"
      className="w-72 p-0"
      trigger={({ toggle }) => (
        <button
          onClick={toggle}
          className="flex h-9 items-center gap-2 rounded-[4px] bg-white/[0.04] px-3 ring-1 ring-inset ring-white/[0.08] transition-colors hover:bg-white/[0.07]"
          aria-label="Admin status"
        >
          <SyncDot />
          <span className={cn("font-mono text-[11px] font-semibold uppercase tracking-wider text-muted")}>Admin</span>
        </button>
      )}
    >
      {() => (
        <div className="overflow-hidden">
          <div className="h-1 bg-[linear-gradient(90deg,var(--accent),var(--accent-2))]" />
          <div className="p-4">
            <div className="kicker mb-1">Admin panel</div>
            <div className="font-display text-xl tracking-wide text-muted">Mythoria</div>
            <p className="mt-1 text-xs text-muted">Dashboard is running.</p>
          </div>
        </div>
      )}
    </Popover>
  );
}
