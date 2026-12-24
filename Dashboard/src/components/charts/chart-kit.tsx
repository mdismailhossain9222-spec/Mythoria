// Mythoria dashboard chart kit — shared recharts styling + formatters.
// Pure presentation helpers; no data fetching, no mock data.

export const CHART_COLORS = [
  "var(--accent)",
  "var(--accent-2)",
  "#ffb020",
  "#22e3ff",
  "#2ee6a6",
  "#ff3ea5",
  "#2d8cff",
  "#8d92ab",
];

export const axisProps = {
  stroke: "rgba(255,255,255,0.14)",
  tick: { fill: "#8d92ab", fontSize: 11, fontFamily: "var(--font-jetbrains)" },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = {
  stroke: "rgba(255,255,255,0.06)",
  strokeDasharray: "3 3",
  vertical: false,
} as const;

function dayFromKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function fmtDayLabel(key: string) {
  const d = dayFromKey(key);
  if (!d) return key;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function tickDate(key: string) {
  const d = dayFromKey(key);
  if (!d) return key;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function fmtMoney(n: number) {
  return `৳${Math.round(Number(n) || 0).toLocaleString("en-US")}`;
}

export function tickMoney(v: number) {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 1000000) return `৳${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `৳${(n / 1000).toFixed(1)}K`;
  return `৳${Math.round(n)}`;
}

export function tickCompact(v: number) {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return `${Math.round(n)}`;
}

type TooltipRow = {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
};

export function ChartTooltip({
  active,
  payload,
  label,
  dateLabel = false,
  currency = false,
  valueName,
}: {
  active?: boolean;
  payload?: TooltipRow[];
  label?: string | number;
  dateLabel?: boolean;
  currency?: boolean;
  valueName?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const heading = dateLabel ? fmtDayLabel(String(label ?? "")) : String(label ?? "");
  return (
    <div className="rounded-md border border-white/10 bg-[#0b0c13]/95 px-3 py-2 shadow-xl">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8d92ab]">{heading}</p>
      {payload.map((row, i) => {
        const name = valueName ?? String(row.name ?? row.dataKey ?? "value");
        const val = Number(row.value) || 0;
        const swatch = typeof row.color === "string" && row.color.length > 0 ? row.color : "var(--accent)";
        return (
          <p key={i} className="mt-1 flex items-center gap-2 font-mono text-[11px] text-[#eef1f8]">
            <span className="h-2 w-2 rounded-full" style={{ background: swatch }} />
            <span className="text-[#8d92ab]">{name}</span>
            <span className="ml-auto">{currency ? fmtMoney(val) : val.toLocaleString("en-US")}</span>
          </p>
        );
      })}
    </div>
  );
}
