"use client";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Database, Download, Keyboard, Palette, Plug, RefreshCw, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { useUI } from "@/components/shell/ui-context";
import { STATUS_META, SyncDot } from "@/components/shell/sync-badge";
import { Button, Panel, PanelHeader, PageHeader, Pill, Segmented, Switch } from "@/components/ui/primitives";
import { api } from "@/lib/api";
import { LIVE_ENDPOINTS, MODE, publicConfig } from "@/lib/config";
import { exportRows } from "@/lib/export";
import { setPrefs, usePrefs, type Accent, type Transport } from "@/lib/prefs";
import { useSync } from "@/lib/sync";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Tab = "connection" | "appearance" | "preferences" | "data";

const THEMES: { id: Accent; name: string; earth: string; a: string; b: string; desc: string }[] = [
  { id: "classic", name: "Classic", earth: "Earth-616", a: "#ff1f3d", b: "#2d8cff", desc: "Iconic spider-red & electric blue" },
  { id: "miles", name: "Miles", earth: "Earth-1610", a: "#ff2a2a", b: "#a855f7", desc: "Brooklyn noir, graffiti violet" },
  { id: "gwen", name: "Ghost", earth: "Earth-65", a: "#ff4fa3", b: "#22e3ff", desc: "Punk pink & ice cyan" },
  { id: "2099", name: "2099", earth: "Earth-928", a: "#2d6bff", b: "#ff2340", desc: "Future blue, warning red" },
  { id: "noir", name: "Noir", earth: "Earth-90214", a: "#e8e8ee", b: "#8d92ab", desc: "Monochrome, max contrast" },
];

interface CheckResult {
  apiUrlConfigured: boolean;
  apiHost: string | null;
  apiKeyConfigured: boolean;
  forceDemo: boolean;
  mode: string;
  ping?: { ok: boolean; status?: number; ms: number; error?: string };
}

const ENV_SNIPPET = `# .env.local — all optional. Empty = demo mode.
https://api.mythoria.example.com
MYTHORIA_API_KEY=your-server-side-secret
# NEXT_PUBLIC_MYTHORIA_STREAM_URL=https://api.mythoria.example.com/stream
# NEXT_PUBLIC_MYTHORIA_WS_URL=wss://api.mythoria.example.com/ws
# NEXT_PUBLIC_MYTHORIA_POLL_MS=15000
#    # force demo even if URL is set`;

export function SettingsView() {
  const [tab, setTab] = useState<Tab>("connection");
  const prefs = usePrefs();
  const sync = useSync();
  const ui = useUI();
  const qc = useQueryClient();
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/sync-check")
      .then((r) => r.json() as Promise<CheckResult>)
      .then(setCheck)
      .catch(() => {});
  }, []);

  const test = async () => {
    setTesting(true);
    try {
      if (MODE === "demo") {
        await new Promise((r) => setTimeout(r, 700));
        const h = await api.getHealth();
        toast.success("Demo channel healthy", `Mock edge latency ${h.latencyMs}ms — set NEXT_PUBLIC_MYTHORIA_API_URL to test the real API.`);
      } else {
        const res = (await (await fetch("/api/sync-check?ping=1")).json()) as CheckResult;
        setCheck(res);
        if (res.ping?.ok) toast.success("Mythoria API reachable", `${res.apiHost} answered in ${res.ping.ms}ms`);
        else toast.error("Mythoria API unreachable", res.ping?.error ?? `HTTP ${res.ping?.status}`);
      }
    } finally {
      setTesting(false);
    }
  };

  const envRows: [string, string, boolean, string][] = [
    ["NEXT_PUBLIC_MYTHORIA_API_URL", "Public", Boolean(publicConfig.apiUrl), publicConfig.apiUrl ? new URL(publicConfig.apiUrl).host : "not set → demo mode"],
    ["MYTHORIA_API_KEY", "Server only", Boolean(check?.apiKeyConfigured), check ? (check.apiKeyConfigured ? "configured (hidden)" : "not set") : "checking…"],
    ["NEXT_PUBLIC_MYTHORIA_STREAM_URL", "Public", Boolean(publicConfig.streamUrl), publicConfig.streamUrl || "defaults to /api/mythoria/stream"],
    ["NEXT_PUBLIC_MYTHORIA_WS_URL", "Public", Boolean(publicConfig.wsUrl), publicConfig.wsUrl || "optional"],
    ["NEXT_PUBLIC_MYTHORIA_POLL_MS", "Public", true, `${publicConfig.pollMs}ms`],
    ["NEXT_PUBLIC_MYTHORIA_DEMO", "Public", publicConfig.forceDemo, publicConfig.forceDemo ? "true (forced demo)" : "false"],
  ];

  const exportAll = async () => {
    const [entries, orders, users, activity] = await Promise.all([api.listEntries(), api.listOrders(), api.listUsers(), api.listActivity()]);
    exportRows([{ exportedAt: new Date().toISOString(), mode: MODE, entries, orders, users, activity }], "full-backup", "json");
    toast.success("Full backup exported");
  };

  const resetDemo = async () => {
    const m = await import("@/lib/mock-data");
    m.resetDemoStore();
    await qc.invalidateQueries();
    toast.success("Demo universe regenerated", "Fresh multiverse, same seed.");
  };

  return (
    <>
      <PageHeader issue="Issue #08 · Settings" title="Control Room" description="Wire up the real Mythoria API when you're ready, tune the look, and manage your data." />

      <Segmented
        layoutId="settings-tab"
        value={tab}
        onChange={setTab}
        className="mb-6 flex w-full overflow-x-auto sm:inline-flex sm:w-auto"
        options={[
          { value: "connection", label: <span className="flex items-center gap-1.5"><Plug className="size-3.5" />Connection</span> },
          { value: "appearance", label: <span className="flex items-center gap-1.5"><Palette className="size-3.5" />Appearance</span> },
          { value: "preferences", label: <span className="flex items-center gap-1.5"><Zap className="size-3.5" />Preferences</span> },
          { value: "data", label: <span className="flex items-center gap-1.5"><Database className="size-3.5" />Data</span> },
        ]}
      />

      {tab === "connection" && (
        <div className="grid gap-6 xl:grid-cols-5">
          <div className="space-y-6 xl:col-span-3">
            <Panel notch halftone className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="kicker">Current mode</div>
                  <div className={cn("mt-1 font-display text-5xl tracking-wide", MODE === "demo" ? "text-violet-300" : "text-ok")}>{MODE === "demo" ? "DEMO MODE" : "LIVE MODE"}</div>
                  <p className="mt-2 max-w-md text-sm text-muted">
                    {MODE === "demo"
                      ? "The dashboard runs on a seeded, living mock universe in your browser. Nothing is sent anywhere. Set NEXT_PUBLIC_MYTHORIA_API_URL and redeploy to go live."
                      : `Connected to ${new URL(publicConfig.apiUrl).host} via the secure /api/mythoria proxy.`}
                  </p>
                </div>
                <div className="flex items-center gap-2 rounded-[4px] bg-black/30 px-3 py-2 ring-1 ring-white/10">
                  <SyncDot status={sync.status} />
                  <span className={cn("font-mono text-xs font-semibold uppercase", STATUS_META[sync.status].text)}>{STATUS_META[sync.status].label}</span>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button variant="primary" onClick={test} disabled={testing}>
                  <RefreshCw className={cn("size-4", testing && "animate-spin")} /> Test connection
                </Button>
                {check?.ping && (
                  <Pill tone={check.ping.ok ? "green" : "red"}>
                    {check.ping.ok ? `OK · ${check.ping.ms}ms` : `Failed · ${check.ping.error ?? check.ping.status}`}
                  </Pill>
                )}
              </div>
            </Panel>

            <Panel>
              <PanelHeader kicker="Environment" title="Configuration Status" />
              <div className="mt-3 divide-y divide-white/[0.05] px-5 pb-3">
                {envRows.map(([k, scope, ok, v]) => (
                  <div key={k} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                    <code className="flex-1 truncate font-mono text-[12px] text-web">{k}</code>
                    <span className="flex items-center gap-2">
                      <Pill tone={scope === "Server only" ? "pink" : "gray"}>{scope}</Pill>
                      <span className={cn("size-1.5 rounded-full", ok ? "bg-ok" : "bg-dim")} />
                      <span className="max-w-[220px] truncate font-mono text-[11px] text-muted">{v}</span>
                    </span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="kicker">Quick start</div>
                  <div className="font-display text-lg tracking-wide">.env.local</div>
                </div>
                <Button
                  size="sm"
                  variant="subtle"
                  onClick={() => {
                    navigator.clipboard?.writeText(ENV_SNIPPET);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                >
                  {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />} {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-[4px] bg-black/50 p-4 font-mono text-[11.5px] leading-relaxed text-web/85 ring-1 ring-white/[0.06]">{ENV_SNIPPET}</pre>
            </Panel>
          </div>

          <div className="space-y-6 xl:col-span-2">
            <Panel className="p-5">
              <div className="kicker">Realtime transport</div>
              <div className="mb-3 font-display text-lg tracking-wide">Sync Strategy</div>
              <Segmented<Transport>
                layoutId="transport"
                value={prefs.transport}
                onChange={(v) => {
                  setPrefs({ transport: v });
                  toast("Transport preference saved", "Applies on next live connection.");
                }}
                options={[
                  { value: "auto", label: "Auto" },
                  { value: "sse", label: "SSE" },
                  { value: "websocket", label: "WS" },
                  { value: "polling", label: "Poll" },
                ]}
              />
              <p className="mt-3 text-xs leading-relaxed text-muted">Auto tries WebSocket (if a WS URL is set), then Server-Sent Events, then falls back to smart polling with optimistic writes + cache invalidation.</p>
              <div className="mt-5">
                <div className="flex items-center justify-between text-sm">
                  <span>Polling interval</span>
                  <span className="font-mono text-accent">{prefs.pollMs / 1000}s</span>
                </div>
                <input type="range" min={5000} max={60000} step={5000} value={prefs.pollMs} onChange={(e) => setPrefs({ pollMs: Number(e.target.value) })} className="mt-2 w-full accent-[var(--accent)]" aria-label="Polling interval" />
              </div>
            </Panel>

            <Panel>
              <PanelHeader kicker="Contract" title="Live Endpoints" />
              <ul className="mt-3 space-y-1.5 px-5 pb-5 font-mono text-[11.5px]">
                {Object.entries(LIVE_ENDPOINTS).map(([k, path]) => (
                  <li key={k} className="flex items-center justify-between gap-3 rounded-[3px] bg-white/[0.03] px-3 py-2">
                    <span className="text-muted">{k}</span>
                    <span className="text-web">{path}</span>
                  </li>
                ))}
              </ul>
              <p className="px-5 pb-5 text-xs text-muted">
                Edit these in <code className="text-web">src/lib/config.ts</code>. Response shapes live in <code className="text-web">src/lib/types.ts</code>.
              </p>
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
                    <div className="sfx absolute bottom-1 right-2 text-xl" style={{ textShadow: `3px 3px 0 ${t.b}` }}>
                      {t.name.toUpperCase()}
                    </div>
                    {on && (
                      <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-white text-ink">
                        <Check className="size-3.5" />
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-display text-lg tracking-wide">{t.name}</span>
                    <span className="font-mono text-[10px] text-dim">{t.earth}</span>
                  </div>
                  <p className="text-xs text-muted">{t.desc}</p>
                </button>
              );
            })}
          </div>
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

      {tab === "preferences" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel className="divide-y divide-white/[0.05]">
            <div className="flex items-center justify-between gap-4 p-5">
              <div>
                <div className="font-semibold">Live event toasts</div>
                <div className="text-sm text-muted">Pop a toast when a new notification arrives.</div>
              </div>
              <Switch checked={prefs.liveToasts} onChange={(v) => setPrefs({ liveToasts: v })} label="Live event toasts" />
            </div>
            <div className="flex items-center justify-between gap-4 p-5">
              <div>
                <div className="font-semibold">Test a toast</div>
                <div className="text-sm text-muted">Preview the notification style.</div>
              </div>
              <Button size="sm" variant="subtle" onClick={() => toast.live("🕷️ Spider-sense tingling", "This is what a live alert looks like.")}>
                Fire
              </Button>
            </div>
          </Panel>
          <Panel className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="kicker">Reflexes</div>
                <div className="font-display text-lg tracking-wide">Keyboard Shortcuts</div>
              </div>
              <Button size="sm" variant="subtle" onClick={ui.openShortcuts}>
                <Keyboard className="size-3.5" /> View all
              </Button>
            </div>
            <p className="mt-3 text-sm text-muted">
              Press <kbd className="font-mono text-web">⌘K</kbd> for the command palette, <kbd className="font-mono text-web">G</kbd> then a letter to jump between pages, and <kbd className="font-mono text-web">?</kbd> for the full list.
            </p>
          </Panel>
        </div>
      )}

      {tab === "data" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel notch className="p-6">
            <Download className="size-6 text-accent" />
            <div className="mt-3 font-display text-2xl tracking-wide">Full Backup</div>
            <p className="mt-1 text-sm text-muted">Download every entry, order, user and audit event as a single JSON file. Individual tables export CSV/JSON from their toolbar.</p>
            <Button variant="primary" className="mt-5" onClick={exportAll}>
              <Download className="size-4" /> Export everything
            </Button>
          </Panel>
          <Panel notch className="p-6">
            <RefreshCw className="size-6 text-accent-2" />
            <div className="mt-3 font-display text-2xl tracking-wide">Regenerate Demo Universe</div>
            <p className="mt-1 text-sm text-muted">Throw away local demo edits and rebuild the mock multiverse. Only available in demo mode.</p>
            <Button className="mt-5" onClick={resetDemo} disabled={MODE !== "demo"}>
              <RefreshCw className="size-4" /> Reset demo data
            </Button>
          </Panel>
        </div>
      )}
    </>
  );
}
