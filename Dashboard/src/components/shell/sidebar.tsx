"use client";
import { motion } from "framer-motion";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/primitives";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { useHealth, useNotifications } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { isActive, NAV } from "./nav";
import { createBrowserClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";

export function SidebarContent({ collapsed = false, onNavigate, layoutKey }: { collapsed?: boolean; onNavigate?: () => void; layoutKey: string }) {
  const pathname = usePathname();
  const { data: notes } = useNotifications();
  const { data: health } = useHealth();
  const unread = notes?.filter((n) => !n.read).length ?? 0;
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const supabase = createBrowserClient();

  useEffect(() => {
    async function loadSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) setUserEmail(session.user.email);
    }
    loadSession();
  }, [supabase.auth]);

  const renderSection = (section: "main" | "system", title: string) => (
    <div className="mb-5">
      {!collapsed && <div className="kicker mb-2 px-3 text-[9.5px] text-dim">{title}</div>}
      <ul className="space-y-0.5">
        {NAV.filter((n) => n.section === section).map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "group relative flex h-11 items-center gap-3 overflow-hidden rounded-[3px] px-3 text-sm font-medium transition-colors",
                  active ? "text-white" : "text-muted hover:bg-white/[0.04] hover:text-web",
                  collapsed && "justify-center px-0",
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`nav-active-${layoutKey}`}
                    className="absolute inset-0 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--accent)_28%,transparent),transparent)] [clip-path:polygon(0_0,100%_0,calc(100%-10px)_100%,0_100%)]"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  >
                    <span className="absolute inset-y-1.5 left-0 w-[3px] bg-accent shadow-[0_0_14px_var(--accent)]" />
                  </motion.span>
                )}
                <Icon className={cn("relative size-[18px] shrink-0 transition-transform group-hover:scale-110", active && "text-accent")} />
                {!collapsed && (
                  <>
                    <span className="relative flex-1 truncate">{item.label}</span>
                    {item.href === "/notifications" && unread > 0 ? (
                      <span className="relative grid h-5 min-w-5 place-items-center rounded-[3px] bg-accent px-1 font-mono text-[10px] font-bold text-white">{unread}</span>
                    ) : (
                      <span className="relative font-mono text-[10px] text-dim opacity-0 transition-opacity group-hover:opacity-100">{item.issue}</span>
                    )}
                  </>
                )}
                {collapsed && item.href === "/notifications" && unread > 0 && <span className="absolute right-3 top-2.5 size-2 rounded-full bg-accent" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-[72px] items-center", collapsed ? "justify-center" : "px-5")}>
        <Link href="/" onClick={onNavigate}>
          <Logo compact={collapsed} />
        </Link>
      </div>
      <div className="mx-4 mb-4 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.12),transparent)]" />
      <nav className={cn("flex-1 overflow-y-auto", collapsed ? "px-3" : "px-3")}>
        {renderSection("main", "Universe")}
        {renderSection("system", "System")}
      </nav>

      {!collapsed && (
        <div className="mx-3 mb-3 overflow-hidden rounded-[4px] bg-white/[0.03] p-3 ring-1 ring-inset ring-white/[0.06]">
          <div className="flex items-center justify-between">
            <span className="kicker text-[9.5px]">Edge latency</span>
            <span className="font-mono text-[11px] text-ok">{health ? `${health.latencyMs}ms` : "—"}</span>
          </div>
          <div className="mt-2 flex h-6 items-end gap-[2px]">
            {(health?.history ?? Array.from({ length: 28 }, () => 0)).slice(-28).map((v, i) => (
              <span key={i} className={cn("flex-1 rounded-[1px] transition-all duration-500", v > 90 ? "bg-warn" : "bg-accent/70")} style={{ height: `${Math.max(8, Math.min(100, (v / 120) * 100))}%` }} />
            ))}
          </div>
        </div>
      )}

      <div className={cn("flex items-center gap-3 border-t border-white/[0.06] p-3", collapsed && "justify-center")}>
        <Avatar name={userEmail ?? "User"} hue={352} size={34} />
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">{userEmail ?? "User"}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarCollapsed } = usePrefs();
  return (
    <aside className={cn("fixed inset-y-0 left-0 z-40 hidden border-r border-white/[0.06] bg-ink-2/80 backdrop-blur-xl transition-[width] duration-300 lg:block", sidebarCollapsed ? "w-[84px]" : "w-[264px]")}>
      <SidebarContent collapsed={sidebarCollapsed} layoutKey="desk" />
      <button
        onClick={() => setPrefs({ sidebarCollapsed: !sidebarCollapsed })}
        className="absolute -right-3 top-[86px] grid size-6 place-items-center rounded-[3px] bg-panel-3 text-muted ring-1 ring-white/10 transition-colors hover:text-web"
        aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {sidebarCollapsed ? <PanelLeftOpen className="size-3.5" /> : <PanelLeftClose className="size-3.5" />}
      </button>
    </aside>
  );
}
