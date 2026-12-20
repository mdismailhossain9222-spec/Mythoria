"use client";
import { motion } from "framer-motion";
import { ArrowRight, Command, Eye, Flag, Radio, Star, Users } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { WebEmblem } from "@/components/brand/logo";
import { useUI } from "@/components/shell/ui-context";
import { Avatar, Button, Panel, PanelHeader, Segmented, Skeleton, StatusPill } from "@/components/ui/primitives";
import { ActivityFeed } from "@/components/widgets/activity-feed";
import { KpiCard } from "@/components/widgets/kpi-card";
import { SpiderSense, type SenseAxis } from "@/components/widgets/spider-sense";
import { SystemHealthWidget } from "@/components/widgets/system-health";
import { useNow } from "@/lib/hooks";
import { useActivity, useHealth, useOverview } from "@/lib/queries";
import { useSync } from "@/lib/sync";
import { fmtCompact, fmtCurrency, timeAgo } from "@/lib/utils";

const TrafficChart = dynamic(() => import("@/components/charts/traffic-chart"), { ssr: false, loading: () => <Skeleton className="h-full w-full" /> });

function greeting(h: number) {
  if (h < 5) return "Night watch";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function Clock() {
  const [t, setT] = useState<string>("");
  useEffect(() => {
    const tick = () => setT(new Date().toLocaleTimeString("en-US", { hour12: false }));
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);
  return <span className="font-mono tabular-nums">{t || "--:--:--"}</span>;
}

export function OverviewView() {
  const { data: ov, isLoading } = useOverview();
  const { data: activity, isLoading: actLoading } = useActivity();
  const { data: health } = useHealth();
  const { status, mode } = useSync();
  const ui = useUI();
  const now = useNow(30000);
  const [metric, setMetric] = useState<"revenue" | "users" | "orders">("revenue");
  const [hour, setHour] = useState(12);
  useEffect(() => setHour(new Date().getHours()), []);

  const axes = useMemo<SenseAxis[]>(() => {
    const lat = health?.latencyMs ?? 40;
    return [
      { label: "Latency", value: 1 - lat / 160, display: `${lat}ms` },
      { label: "Uptime", value: 0.94, display: `${health?.uptime ?? 99.98}%` },
      { label: "Throughput", value: (health?.rps ?? 1800) / 2600, display: fmtCompact(health?.rps ?? 0) },
      { label: "Sync", value: status === "live" || status === "demo" ? 0.92 : status === "polling" ? 0.7 : 0.3, display: status === "demo" ? "DEMO" : status.toUpperCase() },
      { label: "Engage", value: (ov?.quick.onlineNow ?? 200) / 300, display: String(ov?.quick.onlineNow ?? "—") },
      { label: "Quality", value: ((ov?.quick.avgRating ?? 4) - 2.5) / 2.5, display: (ov?.quick.avgRating ?? 0).toFixed(2) },
    ];
  }, [health, ov, status]);

  const quick = ov?.quick;
  const strip = [
    { icon: Radio, label: "Online now", value: quick ? String(quick.onlineNow) : "—", tone: "text-ok" },
    { icon: Eye, label: "In review", value: quick ? String(quick.pendingReview) : "—", tone: "text-volt" },
    { icon: Flag, label: "Flagged", value: quick ? String(quick.flagged) : "—", tone: "text-bad" },
    { icon: Star, label: "Avg rating", value: quick ? quick.avgRating.toFixed(2) : "—", tone: "text-warn" },
  ];

  return (
    <div className="space-y-6">
      {/* ── Hero row ── */}
      <div className="grid gap-6 xl:grid-cols-12">
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 24 }}
          className="panel cut notch halftone relative overflow-hidden p-6 sm:p-8 xl:col-span-8"
        >
          {/* comic panel decorations */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -right-24 -top-24 size-[420px] opacity-[0.07]">
              <WebEmblem className="size-full text-web" spider={false} />
            </div>
            <div className="absolute inset-y-0 right-[28%] w-px rotate-[14deg] bg-white/[0.06]" />
            <div className="absolute bottom-0 left-0 h-1/2 w-full bg-[repeating-linear-gradient(115deg,transparent_0,transparent_14px,rgba(255,255,255,0.018)_14px,rgba(255,255,255,0.018)_15px)]" />
            <div className="scanline absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,transparent,color-mix(in_oklab,var(--accent)_7%,transparent),transparent)]" />
          </div>

          <div className="relative">
            <div className="flex flex-wrap items-center gap-3">
              <span className="kicker">Issue #01 · Earth-1610 · <Clock /></span>
              {mode === "demo" && <span className="rounded-[3px] bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-violet-300 ring-1 ring-violet-400/30">Demo universe</span>}
            </div>
            <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: -8 }} transition={{ delay: 0.35, type: "spring", stiffness: 300, damping: 12 }} className="sfx absolute -top-2 right-0 hidden text-4xl sm:block md:text-5xl">
              THWIP!
            </motion.div>
            <h1 className="masked-heading mt-4 font-display text-[44px] leading-[0.88] tracking-wide sm:text-[68px] lg:text-[80px]">
              {greeting(hour)},<br />
              Live
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted sm:text-[15px]">
              Your spider-sense is calm. <span className="text-web">{quick?.pendingReview ?? "…"} entries</span> await review and{" "}
              <span className="text-web">{ov ? fmtCurrency(ov.kpis[0].value, true) : "…"}</span> flowed through Mythoria this month.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/records">
                <Button variant="primary">
                  Review queue <ArrowRight className="size-4" />
                </Button>
              </Link>
              <Link href="/analytics">
                <Button>Open analytics</Button>
              </Link>
              <Button variant="ghost" onClick={ui.openPalette}>
                <Command className="size-3.5" /> K
              </Button>
            </div>

            {/* comic strip quick stats */}
            <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[3px] bg-white/[0.07] sm:grid-cols-4">
              {strip.map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.07 }} className="bg-ink-2/90 p-4">
                  <div className="flex items-center gap-1.5">
                    <s.icon className={`size-3.5 ${s.tone}`} />
                    <span className="kicker text-[9.5px]">{s.label}</span>
                  </div>
                  <div className="mt-1.5 font-display text-3xl tabular-nums tracking-wide">{s.value}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, type: "spring", stiffness: 200, damping: 24 }} className="panel cut relative flex flex-col overflow-hidden xl:col-span-4">
          <PanelHeader kicker="Realtime radar" title="Spider-Sense" action={<span className="sfx rotate-6 text-lg">TINGLE</span>} />
          <div className="flex flex-1 items-center justify-center px-4 py-2">
            <SpiderSense axes={axes} size={320} />
          </div>
          <div className="border-t border-white/[0.06] px-5 py-3 font-mono text-[10.5px] text-dim">
            Composite of edge latency, uptime, throughput, sync, engagement & content quality.
          </div>
        </motion.section>
      </div>

      {/* ── KPIs ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !ov ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[190px] [clip-path:polygon(14px_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%,0_14px)]" />) : ov.kpis.map((k, i) => <KpiCard key={k.key} kpi={k} index={i} />)}
      </div>

      {/* ── Traffic + Wire ── */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Panel notch className="xl:col-span-8">
          <PanelHeader
            kicker="30-day trajectory"
            title="Multiverse Traffic"
            action={
              <Segmented
                layoutId="ov-metric"
                value={metric}
                onChange={setMetric}
                options={[
                  { value: "revenue", label: "Revenue" },
                  { value: "users", label: "Users" },
                  { value: "orders", label: "Orders" },
                ]}
              />
            }
          />
          <div className="h-[320px] px-3 pb-4 pt-4">{ov ? <TrafficChart data={ov.traffic} metric={metric} /> : <Skeleton className="h-full w-full" />}</div>
        </Panel>

        <Panel className="flex flex-col xl:col-span-4">
          <PanelHeader
            kicker="Live wire"
            title={
              <span className="flex items-center gap-2">
                The Bugle Feed
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping-slow rounded-full bg-accent opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-accent" />
                </span>
              </span>
            }
            action={
              <Link href="/activity" className="font-mono text-[10.5px] uppercase tracking-wider text-muted hover:text-accent">
                All →
              </Link>
            }
          />
          <div className="max-h-[340px] flex-1 overflow-hidden px-5 pb-3 pt-2 [mask-image:linear-gradient(180deg,black_80%,transparent)]">
            <ActivityFeed items={activity} loading={actLoading} limit={8} />
          </div>
        </Panel>
      </div>

      {/* ── Leaderboards + health ── */}
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-12">
        <Panel notch className="xl:col-span-5">
          <PanelHeader kicker="Most read" title="Top Entries" action={<Link href="/records" className="font-mono text-[10.5px] uppercase tracking-wider text-muted hover:text-accent">Records →</Link>} />
          <ol className="mt-3 px-3 pb-4">
            {!ov && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="mx-2 my-2 h-11" />)}
            {ov?.topEntries.map((e, i) => {
              const max = ov.topEntries[0].views;
              return (
                <li key={e.id}>
                  <Link href={`/records?id=${e.id}`} className="group relative flex items-center gap-3 rounded-[3px] px-2 py-2.5 hover:bg-white/[0.03]">
                    <span className="w-7 font-display text-2xl text-white/15 transition-colors group-hover:text-accent">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{e.title}</div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.05]">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${(e.views / max) * 100}%` }} transition={{ delay: 0.1 * i, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} className="h-full bg-[linear-gradient(90deg,var(--accent),var(--accent-2))]" />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-xs text-web">{fmtCompact(e.views)}</div>
                      <div className="font-mono text-[10px] text-dim">{e.realm}</div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        </Panel>

        <Panel className="xl:col-span-4">
          <PanelHeader kicker="Cash register" title="Recent Orders" action={<Link href="/orders" className="font-mono text-[10.5px] uppercase tracking-wider text-muted hover:text-accent">Orders →</Link>} />
          <ul className="mt-3 px-5 pb-4">
            {!ov && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="my-2 h-11" />)}
            {ov?.recentOrders.map((o) => (
              <li key={o.id} className="flex items-center gap-3 border-b border-white/[0.04] py-2.5 last:border-0">
                <Avatar name={o.customerName} hue={o.customerHue} size={30} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{o.customerName}</div>
                  <div className="truncate font-mono text-[10px] text-dim">
                    {o.number} · {timeAgo(o.createdAt, now)}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-mono text-sm font-semibold">{fmtCurrency(o.amount)}</span>
                  <StatusPill value={o.status} />
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <SystemHealthWidget className="lg:col-span-2 xl:col-span-3" />
      </div>

      <div className="flex items-center justify-center gap-2 pt-2 font-mono text-[10px] uppercase tracking-[0.3em] text-dim">
        <Users className="size-3" /> With great data comes great responsibility
      </div>
    </div>
  );
}
