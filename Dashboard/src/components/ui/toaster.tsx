"use client";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, Radio, X, XCircle } from "lucide-react";
import { dismissToast, useToasts, type ToastTone } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ICON: Record<ToastTone, typeof Info> = { default: Info, success: CheckCircle2, error: XCircle, warning: AlertTriangle, live: Radio };
const COLOR: Record<ToastTone, string> = { default: "text-volt", success: "text-ok", error: "text-bad", warning: "text-warn", live: "text-accent" };

export function Toaster() {
  const toasts = useToasts();
  return (
    <div className="pointer-events-none fixed bottom-20 right-3 z-[90] flex w-[min(380px,calc(100vw-24px))] flex-col gap-2 lg:bottom-5 lg:right-5" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = ICON[t.tone];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 520, damping: 34 }}
              className="panel cut pointer-events-auto flex items-start gap-3 overflow-hidden p-3.5 pr-2"
            >
              <span className={cn("absolute inset-y-0 left-0 w-1", t.tone === "live" ? "bg-accent" : "bg-current", COLOR[t.tone])} />
              <Icon className={cn("mt-0.5 size-4 shrink-0", COLOR[t.tone])} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-snug">{t.title}</div>
                {t.description && <div className="mt-0.5 line-clamp-2 text-xs text-muted">{t.description}</div>}
              </div>
              <button onClick={() => dismissToast(t.id)} className="rounded p-1 text-dim hover:text-web" aria-label="Dismiss">
                <X className="size-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
