"use client";
import { Calendar, ChevronDown } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "@/lib/types";
import { cn, dayKey, daysBetween, fmtDate, shiftDays } from "@/lib/utils";
import { Button, Popover } from "./primitives";

export const PRESETS = [
  { id: "7d", label: "Last 7 days", days: 7 },
  { id: "14d", label: "Last 14 days", days: 14 },
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
  { id: "180d", label: "Last 6 months", days: 180 },
] as const;

export function presetRange(days: number): DateRange {
  const to = dayKey(new Date());
  return { from: shiftDays(to, -(days - 1)), to };
}

const label = (r: DateRange) => `${fmtDate(`${r.from}T12:00:00`, { month: "short", day: "numeric" })} – ${fmtDate(`${r.to}T12:00:00`, { month: "short", day: "numeric", year: "numeric" })}`;

export function DateRangePicker({ value, onChange }: { value: DateRange; onChange: (r: DateRange) => void }) {
  const [draft, setDraft] = useState<DateRange>(value);
  const today = dayKey(new Date());
  const min = shiftDays(today, -179);
  const span = daysBetween(value.from, value.to) + 1;
  const activePreset = value.to === today ? PRESETS.find((p) => p.days === span)?.id : undefined;
  const valid = draft.from <= draft.to && draft.from >= min && draft.to <= today;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="hidden rounded-[4px] bg-white/[0.04] p-1 ring-1 ring-inset ring-white/[0.06] md:flex">
        {PRESETS.slice(0, 4).map((p) => (
          <button key={p.id} onClick={() => onChange(presetRange(p.days))} className={cn("h-7 rounded-[3px] px-2.5 font-mono text-[11px] font-semibold uppercase transition-colors", activePreset === p.id ? "bg-accent text-white" : "text-muted hover:text-web")}>
            {p.id}
          </button>
        ))}
      </div>
      <Popover
        align="right"
        className="w-[300px] p-3"
        trigger={({ toggle }) => (
          <Button
            variant="subtle"
            onClick={() => {
              setDraft(value);
              toggle();
            }}
          >
            <Calendar className="size-4 text-accent" />
            <span className="font-mono text-xs">{label(value)}</span>
            <ChevronDown className="size-3.5 text-dim" />
          </Button>
        )}
      >
        {(close) => (
          <div>
            <div className="kicker mb-2 text-[9.5px]">Presets</div>
            <div className="grid grid-cols-2 gap-1">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    onChange(presetRange(p.days));
                    close();
                  }}
                  className={cn("rounded-[3px] px-2.5 py-1.5 text-left text-xs transition-colors", activePreset === p.id ? "bg-accent/20 text-white" : "text-web/85 hover:bg-white/[0.06]")}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="kicker mb-2 mt-4 text-[9.5px]">Custom range</div>
            <div className="grid grid-cols-2 gap-2">
              {(["from", "to"] as const).map((k) => (
                <label key={k} className="block">
                  <span className="mb-1 block font-mono text-[10px] uppercase text-dim">{k}</span>
                  <input
                    type="date"
                    min={min}
                    max={today}
                    value={draft[k]}
                    onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))}
                    className="h-9 w-full rounded-[3px] bg-white/[0.05] px-2 font-mono text-xs text-web outline-none ring-1 ring-inset ring-white/10 focus:ring-accent/60"
                  />
                </label>
              ))}
            </div>
            <Button
              variant="primary"
              size="sm"
              className="mt-3 w-full"
              disabled={!valid}
              onClick={() => {
                onChange(draft);
                close();
              }}
            >
              Apply range
            </Button>
          </div>
        )}
      </Popover>
    </div>
  );
}
