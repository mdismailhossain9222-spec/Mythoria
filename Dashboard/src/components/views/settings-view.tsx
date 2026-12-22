"use client";
import { Check, Database, Download, Keyboard, Palette, Plug, RefreshCw, Zap, LogOut, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase/client";
import { useUI } from "@/components/shell/ui-context";
import { Button, Panel, PanelHeader, PageHeader, Pill, Segmented, Switch } from "@/components/ui/primitives";
import { setPrefs, usePrefs, type Accent } from "@/lib/prefs";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Tab = "connection" | "appearance" | "preferences" | "data";

const THEMES: { id: Accent; name: string; a: string; b: string; desc: string }[] = [
  { id: "classic", name: "Classic", a: "#ff1f3d", b: "#2d8cff", desc: "Iconic spider-red & electric blue" },
  { id: "miles", name: "Miles", a: "#ff2a2a", b: "#a855f7", desc: "Brooklyn noir, graffiti violet" },
  { id: "gwen", name: "Ghost", a: "#ff4fa3", b: "#22e3ff", desc: "Punk pink & ice cyan" },
  { id: "2099", name: "2099", a: "#2d6bff", b: "#ff2340", desc: "Future blue, warning red" },
  { id: "noir", name: "Noir", a: "#e8e8ee", b: "#8d92ab", desc: "Monochrome, max contrast" },
];

export function SettingsView() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("connection");
  const prefs = usePrefs();
  const ui = useUI();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const supabase = createBrowserClient();

  useEffect(() => {
    async function loadSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.email) setUserEmail(session.user.email);
    }
    loadSession();
  }, [supabase.auth]);

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("Sign out failed", error.message);
    } else {
      router.replace("/login");
    }
  }

  return (
    <>
      <PageHeader issue="Issue #08 · Settings" title="Control Room" description="Tune the look and manage your data." />

      {/* User session banner */}
      <Panel className="mb-6 notch cut p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mail className="size-5 text-accent" />
            <div>
              <div className="kicker">Signed in as</div>
              <div className="font-mono text-sm text-white">{userEmail ?? "—"}</div>
            </div>
          </div>
          <Button variant="subtle" size="sm" onClick={handleSignOut} disabled={!userEmail}>
            <LogOut className="mr-1.5 size-3.5" />
            Sign out
          </Button>
        </div>
      </Panel>

      <Segmented
        layoutId="settings-tab"
        value={tab}
        onChange={setTab}
        className="mb-6 flex w-full overflow-x-auto sm:inline-flex sm:w-auto"
        options={[
          { value: "connection", label: <span className="flex items-center gap-1.5"><Plug className="size-3.5" />Connection</span> },
          { value: "appearance", label: <span className="flex items-center gap-1.5"><Palette className="size-3.5" />Appearance</span> },
          { value: "preferences", label: <span className="flex items-center gap-1.5"><Zap className="size-3.5" />Preferences</span> },
          { value: "data", label: <span className="flex items-center gap-1.5"><Download className="size-3.5" />Data</span> },
        ]}
      />

      {tab === "connection" && (
        <div className="grid gap-6 xl:grid-cols-5">
          <div className="space-y-6 xl:col-span-3">
            <Panel notch halftone className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="kicker">Connection</div>
                  <div className="mt-1 font-display text-5xl tracking-wide">—</div>
                  <p className="mt-2 max-w-md text-sm text-muted">
                    Real API wiring comes in a later phase. This shell is compile-only.
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-[4px] bg-black/30 px-3 py-2 ring-1 ring-white/10">
                  <span className="font-mono text-xs font-semibold uppercase">Offline</span>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      )}

      {tab === "appearance" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {THEMES.map((t) => {
              const on = prefs.accent === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setPrefs({ accent: t.id })}
                  className={cn("panel cut group relative overflow-hidden p-4 text-left transition-transform hover:-translate-y-1", on && "ring-2 ring-inset ring-white/40")}
                  aria-pressed={on}
                >
                  <div className="relative h-24 overflow-hidden rounded-[3px]" style={{ background: `linear-gradient(135deg, ${t.a} 0%, #0b0c13 55%, ${t.b} 130%)` }}>
                    <div className="absolute inset-0 bg-[radial-gradient(rgba(0,0,0,.35)_1px,transparent_1.5px)] [background-size:6px_6px]" />
                    {on && (
                      <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-white text-ink">
                        <Check className="size-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-display text-lg tracking-wide">{t.name}</span>
                  </div>
                  <p className="text-xs text-muted">{t.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === "preferences" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="divide-y divide-white/[0.05]">
            {[
              { k: "Halftone texture", d: "Comic-print dot overlay on panels and background.", v: prefs.halftone, set: (v: boolean) => setPrefs({ halftone: v }) },
              { k: "Reduced motion", d: "Disable counters, sweeps and transitions.", v: prefs.motion === "reduced", set: (v: boolean) => setPrefs({ motion: v ? "reduced" : "full" }) },
              { k: "Compact density", d: "Tighter table rows for power users.", v: prefs.density === "compact", set: (v: boolean) => setPrefs({ density: v ? "compact" : "comfortable" }) },
              { k: "Collapsed sidebar", d: "Icon-only navigation rail (shortcut: [ ).", v: prefs.sidebarCollapsed, set: (v: boolean) => setPrefs({ sidebarCollapsed: v }) },
            ].map((row) => (
              <div key={row.k} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <div className="font-semibold">{row.k}</div>
                  <div className="text-sm text-muted">{row.d}</div>
                </div>
                <Switch checked={row.v} onChange={row.set} label={row.k} />
              </div>
            ))}
          </Panel>
        </div>
      )}

      {tab === "data" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel notch className="p-6">
            <Download className="size-6 text-accent" />
            <div className="mt-3 font-display text-2xl tracking-wide">Data</div>
            <p className="mt-1 text-sm text-muted">Real data export comes in a later phase. This shell is compile-only.</p>
          </Panel>
        </div>
      )}
    </>
  );
}
