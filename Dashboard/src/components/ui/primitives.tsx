"use client";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { cn, hueGradient } from "@/lib/utils";

// ── Button ─────────────────────────────────────────────────────
type Variant = "primary" | "ghost" | "outline" | "danger" | "subtle";
const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:brightness-110 shadow-[3px_3px_0_0_rgba(0,0,0,0.9)] hover:shadow-[5px_5px_0_0_rgba(0,0,0,0.9)] hover:-translate-x-[1px] hover:-translate-y-[1px] [[data-accent=noir]_&]:text-ink",
  outline: "ring-1 ring-inset ring-white/12 text-web hover:ring-accent/60 hover:bg-accent/10",
  ghost: "text-muted hover:text-web hover:bg-white/[0.06]",
  danger: "bg-bad/15 text-bad ring-1 ring-inset ring-bad/30 hover:bg-bad/25",
  subtle: "bg-white/[0.05] text-web hover:bg-white/[0.09] ring-1 ring-inset ring-white/[0.06]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "icon";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "outline", size = "md", className, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition-all duration-150 active:translate-y-[1px] disabled:pointer-events-none disabled:opacity-40",
        "[clip-path:polygon(6px_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%,0_6px)]",
        size === "sm" && "h-8 px-3 text-xs",
        size === "md" && "h-10 px-4 text-sm",
        size === "icon" && "size-9 text-sm",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
});

// ── Panel ──────────────────────────────────────────────────────
export function Panel({ className, children, cut = true, notch = false, halftone = false }: { className?: string; children: ReactNode; cut?: boolean; notch?: boolean; halftone?: boolean }) {
  return <div className={cn("panel", cut && "cut", notch && "notch", halftone && "halftone", className)}>{children}</div>;
}

export function PanelHeader({ title, kicker, action, className }: { title: ReactNode; kicker?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 px-5 pt-4", className)}>
      <div className="min-w-0">
        {kicker && <div className="kicker mb-1">{kicker}</div>}
        <h3 className="truncate font-display text-lg tracking-wide text-web">{title}</h3>
      </div>
      {action}
    </div>
  );
}

// ── Pills ──────────────────────────────────────────────────────
const TONES = {
  red: "bg-spider/12 text-[#ff6b7f] ring-spider/30",
  blue: "bg-volt/12 text-[#7cb8ff] ring-volt/30",
  green: "bg-ok/10 text-ok ring-ok/25",
  amber: "bg-warn/10 text-warn ring-warn/25",
  pink: "bg-glitch/10 text-[#ff8cc6] ring-glitch/25",
  cyan: "bg-cyan/10 text-cyan ring-cyan/25",
  gray: "bg-white/[0.05] text-muted ring-white/10",
  violet: "bg-violet-500/10 text-violet-300 ring-violet-400/25",
} as const;
export type Tone = keyof typeof TONES;

export function Pill({ tone = "gray", children, dot = false, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider ring-1 ring-inset", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const STATUS_TONE: Record<string, Tone> = {
  published: "green",
  draft: "gray",
  review: "blue",
  archived: "violet",
  flagged: "red",
  paid: "green",
  shipped: "cyan",
  pending: "amber",
  refunded: "violet",
  failed: "red",
  active: "green",
  away: "amber",
  invited: "blue",
  suspended: "red",
  owner: "red",
  admin: "pink",
  editor: "blue",
  moderator: "cyan",
  viewer: "gray",
  info: "blue",
  success: "green",
  warning: "amber",
  danger: "red",
};

export function StatusPill({ value }: { value: string }) {
  return (
    <Pill tone={STATUS_TONE[value] ?? "gray"} dot>
      {value}
    </Pill>
  );
}

// ── Avatar ─────────────────────────────────────────────────────
export function Avatar({ name, hue, size = 32, className, ring = false }: { name: string; hue: number; size?: number; className?: string; ring?: boolean }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      className={cn("relative inline-grid shrink-0 place-items-center overflow-hidden rounded-[6px] font-display text-white", ring && "ring-2 ring-accent ring-offset-2 ring-offset-ink", className)}
      style={{ width: size, height: size, background: hueGradient(hue), fontSize: size * 0.4 }}
      aria-hidden
    >
      <span className="absolute inset-0 bg-[radial-gradient(rgba(0,0,0,0.25)_1px,transparent_1.4px)] [background-size:4px_4px]" />
      <span className="relative tracking-wider">{initials}</span>
    </span>
  );
}

// ── Input ──────────────────────────────────────────────────────
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, disabled, ...props }, ref) {
    return (
      <input
        ref={ref}
        disabled={disabled}
        className={cn(
          "h-10 w-full rounded-[4px] bg-white/[0.04] px-3 text-sm outline-none ring-1 ring-inset ring-white/[0.08] transition-shadow placeholder:text-dim disabled:opacity-40 disabled:cursor-not-allowed focus:ring-accent/60",
          className,
        )}
        {...props}
      />
    );
  },
);

// ── Misc ───────────────────────────────────────────────────────
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return <kbd className={cn("inline-flex h-5 min-w-5 items-center justify-center rounded-[3px] bg-white/[0.07] px-1.5 font-mono text-[10px] text-muted ring-1 ring-inset ring-white/10", className)}>{children}</kbd>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function Checkbox({ checked, indeterminate, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: (v: boolean) => void; label: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(e.target.checked)}
      className="size-4 cursor-pointer rounded-[3px] accent-[var(--accent)]"
    />
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-white/10")}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={cn("absolute top-1 size-4 rounded-full bg-white shadow", checked ? "right-1" : "left-1")} />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, className, layoutId }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; className?: string; layoutId: string }) {
  return (
    <div className={cn("inline-flex rounded-[4px] bg-white/[0.04] p-1 ring-1 ring-inset ring-white/[0.06]", className)}>
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={cn("relative h-7 px-3 text-xs font-semibold transition-colors", value === o.value ? "text-white" : "text-muted hover:text-web")}>
          {value === o.value && <motion.span layoutId={layoutId} className="absolute inset-0 rounded-[3px] bg-accent/90 [[data-accent=noir]_&]:bg-white/20" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, body, icon }: { title: string; body?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="sfx mb-1 rotate-[-4deg] text-3xl">{icon ?? "THWIP?"}</div>
      <div className="font-display text-lg tracking-wide">{title}</div>
      {body && <p className="max-w-sm text-sm text-muted">{body}</p>}
    </div>
  );
}

// ── Page header with masked comic heading ──────────────────────
export function PageHeader({ issue, title, description, actions }: { issue: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2">
          <span className="h-[3px] w-8 bg-accent" />
          <span className="kicker">{issue}</span>
        </div>
        <h1 className="masked-heading font-display text-[44px] leading-[0.9] tracking-wide sm:text-[56px]">{title}</h1>
        {description && <p className="mt-3 max-w-xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ── Portal helper ──────────────────────────────────────────────
function usePortal() {
  const [el, setEl] = useState<HTMLElement | null>(null);
  useEffect(() => setEl(document.body), []);
  return el;
}

function useEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fn);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", fn);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

// ── Drawer ─────────────────────────────────────────────────────
export function Drawer({ open, onClose, title, kicker, children, footer, width = "max-w-xl" }: { open: boolean; onClose: () => void; title: ReactNode; kicker?: string; children: ReactNode; footer?: ReactNode; width?: string }) {
  const portal = usePortal();
  useEsc(open, onClose);
  if (!portal) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal
            className={cn("absolute inset-y-0 right-0 flex w-full flex-col border-l border-white/10 bg-ink-2/95 backdrop-blur-xl", width)}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
          >
            <div className="h-1 w-full bg-[linear-gradient(90deg,var(--accent),var(--accent-2))]" />
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] px-6 py-5">
              <div className="min-w-0">
                {kicker && <div className="kicker mb-1">{kicker}</div>}
                <div className="font-display text-2xl leading-tight tracking-wide">{title}</div>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
                <X className="size-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex flex-wrap gap-2 border-t border-white/[0.07] px-6 py-4">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    portal,
  );
}

// ── Modal ──────────────────────────────────────────────────────
export function Modal({ open, onClose, children, className, label }: { open: boolean; onClose: () => void; children: ReactNode; className?: string; label: string }) {
  const portal = usePortal();
  useEsc(open, onClose);
  if (!portal) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-black/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal
            aria-label={label}
            className={cn("panel cut notch relative w-full max-w-lg overflow-hidden", className)}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    portal,
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, body, confirmLabel = "Confirm" }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; body: string; confirmLabel?: string }) {
  return (
    <Modal open={open} onClose={onClose} label={title} className="max-w-md">
      <div className="p-6">
        <div className="sfx mb-2 inline-block rotate-[-3deg] text-2xl">WHOA!</div>
        <h3 className="font-display text-2xl tracking-wide">{title}</h3>
        <p className="mt-2 text-sm text-muted">{body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ── Popover / dropdown ─────────────────────────────────────────
export function Popover({ trigger, children, align = "left", className }: { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right"; className?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const fn = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", fn);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fn);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            className={cn("absolute top-full z-50 mt-2 min-w-48 rounded-[4px] border border-white/10 bg-panel-2/95 p-1.5 shadow-2xl backdrop-blur-xl", align === "right" ? "right-0" : "left-0", className)}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MenuItem({ children, onClick, danger, icon }: { children: ReactNode; onClick: () => void; danger?: boolean; icon?: ReactNode }) {
  return (
    <button onClick={onClick} className={cn("flex w-full items-center gap-2.5 rounded-[3px] px-2.5 py-2 text-left text-sm transition-colors", danger ? "text-bad hover:bg-bad/10" : "text-web hover:bg-white/[0.06]")}>
      {icon}
      {children}
    </button>
  );
}
