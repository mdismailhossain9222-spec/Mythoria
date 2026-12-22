"use client";
import { Gauge } from "lucide-react";
import { Panel, PanelHeader } from "@/components/ui/primitives";
import { SyncDot } from "@/components/shell/sync-badge";
import { cn } from "@/lib/utils";

const SVC: Record<string, string> = { operational: "bg-ok", degraded: "bg-warn", down: "bg-bad" };

interface HealthData {
  latencyMs: string;
  rps: string;
  uptime: string;
  errorRate: string;
  queueDepth: string;
  history: string[];
  services: { name: string; status: string; latencyMs: string }[];
}

function fmtNumber(n: string | number): string {
  if (typeof n === "string") return n;
  return n.toLocaleString("en-US");
}

export function SystemHealthWidget({ className }: { className?: string }) {
  // Neutral placeholders - real health comes from Supabase when wired
  const h: HealthData = {
    latencyMs: "—",
    rps: "—",
    uptime: "—",
    errorRate: "—",
    queueDepth: "—",
    history: Array(28).fill("—"),
    services: [],
  };
  const status = "admin" as const;

  const max = 120;
  return (
    <Panel notch className={cn("overflow-hidden pb-5", className)}>
      <PanelHeader
        kicker="System health"
        title="Edge Vitals"
        action={
          <span className="flex items-center gap-2 font-mono text-[10.5px] uppercase text-muted">
            <SyncDot /> {status}
          </span>
        }
      />
      <div className="px-5">
        <div className="mt-4 flex items-end gap-4">
          <div>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-5xl tabular-nums text-muted">{h.latencyMs}</span>
              <span className="font-mono text-xs text-muted">ms p50</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 font-mono text-[10.5px] text-dim">
              <Gauge className="size-3" /> {fmtNumber(h.rps)} req/s
            </div>
          </div>
          <div className="flex h-16 flex-1 items-end gap-[2px]" aria-hidden>
            {h.history.map((v, i) => (
              <span
                key={i}
                className="flex-1 rounded-t-[1px] bg-muted/30 transition-[height] duration-500"
                style={{ height: `${(i / 28) * 100}%` }}
              />
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[
            ["Uptime", h.uptime],
            ["Errors", h.errorRate],
            ["Queue", h.queueDepth],
          ].map(([k, v]) => (
            <div key={k} className="rounded-[3px] bg-white/[0.03] p-2.5 ring-1 ring-inset ring-white/[0.05]">
              <div className="kicker text-[9px]">{k}</div>
              <div className="mt-0.5 font-display text-lg tracking-wide text-muted">{v}</div>
            </div>
          ))}
        </div>
        <ul className="mt-4 space-y-1.5">
          {h.services.map((s) => (
            <li key={s.name} className="flex items-center gap-2.5 text-[13px]">
              <span className={cn("size-1.5 rounded-full", SVC[s.status])} />
              <span className="flex-1 text-web/85">{s.name}</span>
              {s.status !== "operational" && <span className="font-mono text-[10px] uppercase text-warn">{s.status}</span>}
              <span className="w-12 text-right font-mono text-[11px] text-dim">{s.latencyMs}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}
