"use client";
import { fmtCompact, fmtCurrency, fmtDate } from "@/lib/utils";

export const CHART_COLORS = ["var(--accent)", "var(--accent-2)", "#ff3ea5", "#22e3ff", "#ffb020", "#2ee6a6", "#a78bfa", "#8d92ab"];

export const axisProps = {
  stroke: "rgba(238,241,248,0.35)",
  tick: { fill: "#5d627a", fontSize: 10.5, fontFamily: "var(--font-jetbrains)" },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = { stroke: "rgba(255,255,255,0.05)", strokeDasharray: "3 6", vertical: false } as const;

interface TooltipLike {
  active?: boolean;
  payload?: ReadonlyArray<{ name?: string | number; value?: unknown; color?: string; dataKey?: unknown; payload?: unknown }>;
  label?: string | number;
}

export function ChartTooltip(props: TooltipLike & { currencyKeys?: string[]; dateLabel?: boolean }) {
  const { active, payload, label, currencyKeys = [], dateLabel = true } = props;
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-40 rounded-[4px] border border-white/10 bg-panel-2/95 px-3 py-2.5 shadow-[4px_4px_0_0_rgba(0,0,0,0.8)] backdrop-blur-xl">
      {label !== undefined && <div className="kicker mb-1.5 text-[9.5px]">{dateLabel && typeof label === "string" && /^\d{4}-\d{2}-\d{2}$/.test(label) ? fmtDate(`${label}T12:00:00`, { weekday: "short", month: "short", day: "numeric" }) : label}</div>}
      {payload.map((p, i) => {
        const key = String(p.dataKey ?? p.name);
        const v = Number(p.value ?? 0);
        return (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="size-2 rounded-[1px]" style={{ background: p.color }} />
            <span className="flex-1 capitalize text-muted">{String(p.name ?? key)}</span>
            <span className="font-mono font-semibold text-web">{currencyKeys.includes(key) ? fmtCurrency(v) : v.toLocaleString("en-US")}</span>
          </div>
        );
      })}
    </div>
  );
}

export const tickDate = (v: string) => fmtDate(`${v}T12:00:00`, { month: "short", day: "numeric" });
export const tickCompact = (v: number) => fmtCompact(v);
export const tickMoney = (v: number) => `$${fmtCompact(v)}`;
