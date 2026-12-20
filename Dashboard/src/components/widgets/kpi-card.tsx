"use client";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { memo, useCallback } from "react";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Sparkline } from "@/components/ui/sparkline";
import type { Kpi } from "@/lib/types";
import { cn, fmtCurrency, fmtNumber, pctDelta } from "@/lib/utils";

export const KpiCard = memo(function KpiCard({ kpi, index }: { kpi: Kpi; index: number }) {
  const d = pctDelta(kpi.value, kpi.previous);
  const up = d >= 0;
  const format = useCallback((n: number) => (kpi.format === "currency" ? fmtCurrency(n, n >= 1e6) : kpi.format === "percent" ? `${n.toFixed(1)}%` : fmtNumber(n)), [kpi.format]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, rotate: index % 2 ? 0.6 : -0.6 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ delay: 0.06 * index, type: "spring", stiffness: 260, damping: 24 }}
      whileHover={{ y: -4 }}
      className="group panel cut notch halftone relative overflow-hidden p-5"
    >
      <span className="absolute -right-6 -top-6 font-display text-[110px] leading-none text-white/[0.025] transition-colors group-hover:text-accent/[0.07]">{String(index + 1).padStart(2, "0")}</span>
      <div className="flex items-center justify-between">
        <span className="kicker">{kpi.label}</span>
        <span className={cn("inline-flex items-center gap-0.5 rounded-[3px] px-1.5 py-0.5 font-mono text-[11px] font-semibold", up ? "bg-ok/10 text-ok" : "bg-bad/10 text-bad")}>
          {up ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
          {Math.abs(d).toFixed(1)}%
        </span>
      </div>
      <AnimatedNumber value={kpi.value} format={format} className="mt-3 block font-display text-[38px] leading-none tracking-wide text-web tabular-nums" />
      <div className="mt-1 font-mono text-[10.5px] text-dim">
        {kpi.caption} · prev {format(kpi.previous)}
      </div>
      <Sparkline data={kpi.spark} className="mt-4 h-11 w-full" color={index % 2 ? "var(--accent-2)" : "var(--accent)"} />
    </motion.div>
  );
});
