"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { axisProps, ChartTooltip, gridProps, tickCompact, tickDate, tickMoney } from "@/components/charts/chart-kit";

export type TrafficPoint = { date: string; revenue: number; orders: number; avg: number };
export type TrafficMetric = "revenue" | "orders" | "avg";

const METRIC_META: Record<TrafficMetric, { name: string; currency: boolean }> = {
  revenue: { name: "Revenue", currency: true },
  orders: { name: "Orders", currency: false },
  avg: { name: "Avg value", currency: true },
};

export default function TrafficChart({ data, metric }: { data: TrafficPoint[]; metric: TrafficMetric }) {
  const meta = METRIC_META[metric];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`tc-fill-${metric}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.55} />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={24} />
        <YAxis width={54} {...axisProps} tickFormatter={meta.currency ? tickMoney : tickCompact} allowDecimals={false} />
        <Tooltip
          cursor={{ stroke: "rgba(255,255,255,0.14)", strokeDasharray: "3 3" }}
          content={(p: any) => <ChartTooltip {...p} dateLabel currency={meta.currency} valueName={meta.name} />}
        />
        <Area
          type="monotone"
          dataKey={metric}
          name={meta.name}
          stroke="var(--accent)"
          strokeWidth={2.5}
          fill={`url(#tc-fill-${metric})`}
          dot={false}
          activeDot={{ r: 3.5, fill: "var(--accent)", stroke: "#0b0c13", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
