"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { WebBackdrop } from "@/components/brand/web-backdrop";
import { Toaster } from "@/components/ui/toaster";
import { isTypingTarget } from "@/lib/hooks";
import { applyPrefsToDom, getPrefs, setPrefs, usePrefs, type Accent } from "@/lib/prefs";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { CommandPalette } from "./command-palette";
import { isActive, NAV } from "./nav";
import { NotificationsPanel } from "./notifications-panel";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { Sidebar, SidebarContent } from "./sidebar";
import { Topbar } from "./topbar";
import { UIContext, type UIState } from "./ui-context";

const ACCENTS: Accent[] = ["classic", "miles", "gwen", "2099", "noir"];
const MOBILE_TABS = ["/", "/records", "/analytics", "/users"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const prefs = usePrefs();
  const [palette, setPalette] = useState(false);
  const [notifs, setNotifs] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const gPressed = useRef<number>(0);

  useEffect(() => applyPrefsToDom(getPrefs()), []);
  useEffect(() => setMobileNav(false), [pathname]);

  const ui = useMemo<UIState>(
    () => ({
      openPalette: () => setPalette(true),
      openNotifications: () => setNotifs(true),
      openShortcuts: () => setShortcuts(true),
      openMobileNav: () => setMobileNav(true),
    }),
    [],
  );

  const openShortcuts = useCallback(() => setShortcuts(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
        return;
      }
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (Date.now() - gPressed.current < 1200) {
        const target = NAV.find((n) => n.hotkey === key);
        gPressed.current = 0;
        if (target) {
          e.preventDefault();
          router.push(target.href);
        }
        return;
      }
      if (key === "g") gPressed.current = Date.now();
      else if (e.key === "?") setShortcuts(true);
      else if (key === "[") setPrefs({ sidebarCollapsed: !getPrefs().sidebarCollapsed });
      else if (key === "t") {
        const next = ACCENTS[(ACCENTS.indexOf(getPrefs().accent) + 1) % ACCENTS.length];
        setPrefs({ accent: next });
        toast(`Theme: ${next.toUpperCase()}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <UIContext.Provider value={ui}>
      <div className="atmosphere" aria-hidden />
      <div className="halftone-layer" aria-hidden />
      <WebBackdrop />

      <Sidebar />

      <div className={cn("relative z-10 min-h-dvh transition-[padding] duration-300", prefs.sidebarCollapsed ? "lg:pl-[84px]" : "lg:pl-[264px]")}>
        <Topbar />
        <main className="mx-auto max-w-[1680px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-8">
          <motion.div key={pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-ink-2/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Primary">
        <div className="grid grid-cols-5">
          {NAV.filter((n) => MOBILE_TABS.includes(n.href)).map((n) => {
            const active = isActive(pathname, n.href);
            const Icon = n.icon;
            return (
              <Link key={n.href} href={n.href} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider", active ? "text-white" : "text-dim")}>
                {active && <motion.span layoutId="mobile-tab" className="absolute inset-x-4 top-0 h-[3px] bg-accent shadow-[0_0_12px_var(--accent)]" />}
                <Icon className={cn("size-5", active && "text-accent")} />
                {n.label}
              </Link>
            );
          })}
          <button onClick={() => setMobileNav(true)} className="flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-dim">
            <span className="grid size-5 place-items-center">
              <span className="block h-[2px] w-4 bg-current shadow-[0_5px_0_currentColor,0_-5px_0_currentColor]" />
            </span>
            More
          </button>
        </div>
      </nav>

      {/* Mobile drawer nav */}
      <AnimatePresence>
        {mobileNav && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div className="absolute inset-0 bg-black/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileNav(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-[290px] border-r border-white/10 bg-ink-2"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
            >
              <button onClick={() => setMobileNav(false)} className="absolute right-3 top-5 z-10 grid size-8 place-items-center text-muted" aria-label="Close navigation">
                <X className="size-4" />
              </button>
              <SidebarContent layoutKey="mobile" onNavigate={() => setMobileNav(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <CommandPalette open={palette} onClose={() => setPalette(false)} onShortcuts={openShortcuts} />
      <NotificationsPanel open={notifs} onClose={() => setNotifs(false)} />
      <ShortcutsDialog open={shortcuts} onClose={() => setShortcuts(false)} />
      <Toaster />
    </UIContext.Provider>
  );
}
