"use client";
import { Bell, Command, Menu, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { Kbd } from "@/components/ui/primitives";
import { useNotifications } from "@/lib/queries";
import { isActive, NAV } from "./nav";
import { SyncBadge } from "./sync-badge";
import { useUI } from "./ui-context";

export function Topbar() {
  const pathname = usePathname();
  const ui = useUI();
  const { data } = useNotifications();
  const unread = data?.filter((n) => !n.read).length ?? 0;
  const current = NAV.find((n) => isActive(pathname, n.href)) ?? NAV[0];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1680px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        <button onClick={ui.openMobileNav} className="grid size-9 place-items-center rounded-[4px] text-muted ring-1 ring-white/10 hover:text-web lg:hidden" aria-label="Open navigation">
          <Menu className="size-4" />
        </button>

        <div className="hidden min-w-0 items-center gap-2 sm:flex">
          <span className="font-mono text-[11px] text-accent">{current.issue}</span>
          <span className="h-4 w-px rotate-12 bg-white/20" />
          <span className="truncate font-display text-lg tracking-wider">{current.label.toUpperCase()}</span>
          <span className="hidden truncate text-xs text-dim md:inline">— {current.blurb}</span>
        </div>

        <div className="flex flex-1 justify-end md:justify-center">
          <button
            onClick={ui.openPalette}
            className="group flex h-9 w-full max-w-[420px] items-center gap-2.5 rounded-[4px] bg-white/[0.04] px-3 text-left text-sm text-dim ring-1 ring-inset ring-white/[0.08] transition-all hover:bg-white/[0.06] hover:ring-accent/40 max-md:w-9 max-md:justify-center max-md:px-0"
            aria-label="Open command palette"
          >
            <Search className="size-4 shrink-0 group-hover:text-accent" />
            <span className="hidden flex-1 truncate md:inline">Search records, users, commands…</span>
            <span className="hidden items-center gap-1 md:flex">
              <Kbd>
                <Command className="size-2.5" />
              </Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <SyncBadge />
          <button onClick={ui.openNotifications} className="relative grid size-9 place-items-center rounded-[4px] text-muted ring-1 ring-inset ring-white/[0.08] transition-colors hover:text-web" aria-label={`Notifications (${unread} unread)`}>
            <Bell className="size-4" />
            {unread > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-[3px] bg-accent px-1 font-mono text-[10px] font-bold text-white shadow-[2px_2px_0_#000]">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
