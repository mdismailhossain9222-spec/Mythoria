"use client";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisProps, CHART_COLORS, ChartTooltip, gridProps, tickCompact, tickDate, tickMoney } from "@/components/charts/chart-kit";
import { DateRangePicker, presetRange } from "@/components/ui/date-range-picker";
import { Button, Panel, PanelHeader, PageHeader, Skeleton } from "@/components/ui/primitives";
import { exportRows } from "@/lib/export";
import { useAnalytics } from "@/lib/queries";
import type { DateRange, NamedValue } from "@/lib/types";
import { cn, fmtCompact, fmtCurrency, pctDelta } from "@/lib/utils";

function Metric({ label, value, prev, money, i }: { label: string; value: number; prev: number; money?: boolean; i: number }) {
  const d = pctDelta(value, prev);
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="panel cut p-4">
      <div className="kicker text-[9.5px]">{label}</div>
      <div className="mt-1.5 font-display text-[30px] leading-none tracking-wide tabular-nums">{money ? fmtCurrency(value, true) : fmtCompact(value)}</div>
      <div className={cn("mt-2 inline-flex items-center gap-0.5 font-mono text-[11px]", d >= 0 ? "text-ok" : "text-bad")}>
        {d >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
        {Math.abs(d).toFixed(1)}% <span className="ml-1 text-dim">vs prev</span>
      </div>
    </motion.div>
  );
}

function Donut({ data, title, kicker }: { data: NamedValue[]; title: string; kicker: string }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  return (
    <Panel notch>
      <PanelHeader kicker={kicker} title={title} />
      <div className="flex flex-col items-center gap-4 p-5 sm:flex-row">
        <div className="relative h-[190px] w-[190px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} stroke="none" animationDuration={800}>
                {data.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={(p) => <ChartTooltip {...p} dateLabel={false} />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <div>
              <div className="font-display text-3xl">{fmtCompact(total)}</div>
              <div className="kicker text-[9px]">total</div>
            </div>
          </div>
        </div>
        <ul className="w-full space-y-2">
          {data.map((d, i) => (
            <li key={d.name} className="flex items-center gap-2 text-[13px]">
              <span className="size-2.5 rounded-[2px]" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
              <span className="flex-1 capitalize text-web/85">{d.name}</span>
              <span className="font-mono text-xs text-dim">{((d.value / Math.max(1, total)) * 100).toFixed(0)}%</span>
              <span className="w-12 text-right font-mono text-xs">{fmtCompact(d.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

export function AnalyticsView() {
  const [range, setRange] = useState<DateRange>(() => presetRange(30));
  const { data, isLoading, isFetching } = useAnalytics(range);
  const series = data?.series ?? [];
  const legendStyle = useMemo(() => ({ fontSize: 11, fontFamily: "var(--font-jetbrains)", color: "#8d92ab" }), []);

  return (
    <>
      <PageHeader
        issue="Issue #04 · Analytics"
        title="Pattern Recognition"
        description="Multi-day trends across users, revenue, orders and lore. Pick any window up to six months back."
        actions={
          <>
            <DateRangePicker value={range} onChange={setRange} />
            <Button variant="subtle" size="md" onClick={() => data && exportRows(series as unknown as Record<string, unknown>[], `analytics-${range.from}_${range.to}`, "csv")}>
              <Download className="size-4" />
            </Button>
          </>
        }
      />

      <div className={cn("space-y-6 transition-opacity", isFetching && !isLoading && "opacity-70")}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          {data ? (
            <>
              <Metric i={0} label="Revenue" value={data.totals.revenue} prev={data.previous.revenue} money />
              <Metric i={1} label="Orders" value={data.totals.orders} prev={data.previous.orders} />
              <Metric i={2} label="Active users" value={data.totals.users} prev={data.previous.users} />
              <Metric i={3} label="New users" value={data.totals.newUsers} prev={data.previous.newUsers} />
              <Metric i={4} label="Page views" value={data.totals.views} prev={data.previous.views} />
              <Metric i={5} label="Entries" value={data.totals.entries} prev={data.previous.entries} />
            </>
          ) : (
            Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[108px]" />)
          )}
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <Panel notch className="xl:col-span-2">
            <PanelHeader kicker="Area · revenue" title="Revenue Flow" />
            <div className="h-[300px] px-3 pb-4 pt-4">
              {isLoading ? (
                <Skeleton className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={series} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="an-rev" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.55} />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={30} />
                    <YAxis {...axisProps} tickFormatter={tickMoney} width={54} />
                    <Tooltip content={(p) => <ChartTooltip {...p} currencyKeys={["revenue"]} />} cursor={{ stroke: "var(--accent)", strokeDasharray: "4 4" }} />
                    <Area type="monotone" dataKey="revenue" stroke="var(--accent)" strokeWidth={2.5} fill="url(#an-rev)" animationDuration={700} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>
          <Donut kicker="Donut · channels" title="Traffic Sources" data={data?.byChannel ?? []} />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <Panel notch>
            <PanelHeader kicker="Line · audience" title="Users vs Sessions" />
            <div className="h-[280px] px-3 pb-4 pt-4">
              {isLoading ? (
                <Skeleton className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={series} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={30} />
                    <YAxis {...axisProps} tickFormatter={tickCompact} width={48} />
                    <Tooltip content={(p) => <ChartTooltip {...p} />} />
                    <Legend wrapperStyle={legendStyle} iconType="plainline" />
                    <Line type="monotone" dataKey="sessions" stroke="var(--accent-2)" strokeWidth={2} dot={false} animationDuration={700} />
                    <Line type="monotone" dataKey="users" stroke="var(--accent)" strokeWidth={2.5} dot={false} animationDuration={700} />
                    <Line type="monotone" dataKey="newUsers" name="new users" stroke="#ffb020" strokeWidth={1.5} strokeDasharray="4 4" dot={false} animationDuration={700} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>
          <Panel notch>
            <PanelHeader kicker="Bar · throughput" title="Orders & Entries per Day" />
            <div className="h-[280px] px-3 pb-4 pt-4">
              {isLoading ? (
                <Skeleton className="h-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series} margin={{ top: 10, right: 8, left: -8, bottom: 0 }} barGap={1}>
                    <CartesianGrid {...gridProps} />
                    <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={30} />
                    <YAxis {...axisProps} width={40} />
                    <Tooltip content={(p) => <ChartTooltip {...p} />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                    <Legend wrapperStyle={legendStyle} iconType="square" />
                    <Bar dataKey="orders" fill="var(--accent)" radius={[2, 2, 0, 0]} animationDuration={700} />
                    <Bar dataKey="entries" fill="var(--accent-2)" radius={[2, 2, 0, 0]} animationDuration={700} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Panel>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <Donut kicker="Donut · lore" title="Entries by Type" data={data?.byType ?? []} />
          <Donut kicker="Donut · moderation" title="Entries by Status" data={data?.byStatus ?? []} />
          <Panel notch>
            <PanelHeader kicker="Bar · geography" title="Realm Leaderboard" />
            <div className="h-[260px] px-3 pb-4 pt-3">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.byRealm ?? []} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" {...axisProps} width={100} />
                  <Tooltip content={(p) => <ChartTooltip {...p} dateLabel={false} />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                  <Bar dataKey="value" name="entries" radius={[0, 2, 2, 0]} animationDuration={700}>
                    {(data?.byRealm ?? []).map((_, i) => (
                      <Cell key={i} fill={i === 0 ? "var(--accent)" : i < 3 ? "var(--accent-2)" : "rgba(238,241,248,0.25)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
