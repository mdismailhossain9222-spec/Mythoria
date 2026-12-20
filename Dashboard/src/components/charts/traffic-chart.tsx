"use client";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DailyPoint } from "@/lib/types";
import { axisProps, ChartTooltip, gridProps, tickCompact, tickDate, tickMoney } from "./chart-kit";

export default function TrafficChart({ data, metric }: { data: DailyPoint[]; metric: "revenue" | "users" | "orders" }) {
  const secondary = metric === "users" ? "sessions" : metric === "revenue" ? undefined : "entries";
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 6, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="tc-a" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="tc-b" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-2)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--accent-2)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="date" {...axisProps} tickFormatter={tickDate} minTickGap={28} />
        <YAxis {...axisProps} tickFormatter={metric === "revenue" ? tickMoney : tickCompact} width={52} />
        <Tooltip cursor={{ stroke: "var(--accent)", strokeDasharray: "4 4" }} content={(p) => <ChartTooltip {...p} currencyKeys={["revenue"]} />} />
        {secondary && <Area type="monotone" dataKey={secondary} stroke="var(--accent-2)" strokeWidth={1.5} fill="url(#tc-b)" animationDuration={900} />}
        <Area type="monotone" dataKey={metric} stroke="var(--accent)" strokeWidth={2.5} fill="url(#tc-a)" animationDuration={900} activeDot={{ r: 5, stroke: "#fff", strokeWidth: 2, fill: "var(--accent)" }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
