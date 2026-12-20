"use client";
import { ArrowRight, Bell, CheckCheck, CornerDownLeft, Download, Keyboard, Layers, Palette, PanelLeftClose, ScrollText, Search, Sparkles, User as UserIcon, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Kbd, Modal } from "@/components/ui/primitives";
import { exportRows } from "@/lib/export";
import { getPrefs, setPrefs, type Accent } from "@/lib/prefs";
import { useEntries, useMarkNotifications, useUsers } from "@/lib/queries";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { NAV } from "./nav";

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon?: LucideIcon;
  avatar?: { name: string; hue: number };
  run: () => void;
}

const ACCENTS: Accent[] = ["classic", "miles", "gwen", "2099", "noir"];

export function CommandPalette({ open, onClose, onShortcuts }: { open: boolean; onClose: () => void; onShortcuts: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const { data: entries } = useEntries();
  const { data: users } = useUsers();
  const markAll = useMarkNotifications();

  useEffect(() => {
    if (open) {
      setQ("");
      setIdx(0);
    }
  }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => router.push(href);
    const query = q.trim().toLowerCase();
    const match = (s: string) => !query || s.toLowerCase().includes(query);
    const nav: Item[] = NAV.map((n) => ({ id: `nav-${n.href}`, group: "Navigate", label: n.label, hint: `G ${n.hotkey.toUpperCase()}`, icon: n.icon, run: go(n.href) }));
    const actions: Item[] = [
      {
        id: "a-accent",
        group: "Actions",
        label: "Cycle theme variant",
        hint: "Classic → Miles → Gwen → 2099 → Noir",
        icon: Palette,
        run: () => {
          const next = ACCENTS[(ACCENTS.indexOf(getPrefs().accent) + 1) % ACCENTS.length];
          setPrefs({ accent: next });
          toast.success(`Theme: ${next.toUpperCase()}`);
        },
      },
      { id: "a-half", group: "Actions", label: "Toggle halftone texture", icon: Layers, run: () => setPrefs({ halftone: !getPrefs().halftone }) },
      { id: "a-motion", group: "Actions", label: "Toggle reduced motion", icon: Sparkles, run: () => setPrefs({ motion: getPrefs().motion === "full" ? "reduced" : "full" }) },
      { id: "a-side", group: "Actions", label: "Toggle sidebar", hint: "[", icon: PanelLeftClose, run: () => setPrefs({ sidebarCollapsed: !getPrefs().sidebarCollapsed }) },
      { id: "a-read", group: "Actions", label: "Mark all notifications read", icon: CheckCheck, run: () => markAll.mutate({ ids: "all" }) },
      {
        id: "a-exp",
        group: "Actions",
        label: "Export all entries (CSV)",
        icon: Download,
        run: () => {
          if (entries) exportRows(entries as unknown as Record<string, unknown>[], "entries", "csv");
          toast.success("Export ready", `${entries?.length ?? 0} entries`);
        },
      },
      { id: "a-notif", group: "Actions", label: "Open notifications", hint: "G N", icon: Bell, run: go("/notifications") },
      { id: "a-keys", group: "Actions", label: "Keyboard shortcuts", hint: "?", icon: Keyboard, run: onShortcuts },
    ];
    const base = [...nav, ...actions].filter((i) => match(`${i.label} ${i.group}`));
    if (!query) return base;
    const recs: Item[] = (entries ?? [])
      .filter((e) => match(`${e.title} ${e.realm} ${e.authorName} ${e.tags.join(" ")}`))
      .slice(0, 6)
      .map((e) => ({ id: `e-${e.id}`, group: "Records", label: e.title, hint: `${e.type} · ${e.status}`, icon: ScrollText, run: go(`/records?id=${e.id}`) }));
    const ppl: Item[] = (users ?? [])
      .filter((u) => match(`${u.name} ${u.handle} ${u.email}`))
      .slice(0, 5)
      .map((u) => ({ id: `u-${u.id}`, group: "Users", label: u.name, hint: `@${u.handle} · ${u.role}`, avatar: { name: u.name, hue: u.hue }, run: go(`/users?id=${u.id}`) }));
    return [...base, ...recs, ...ppl];
  }, [q, entries, users, router, markAll, onShortcuts]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${idx}"]`)?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  const run = (item?: Item) => {
    if (!item) return;
    onClose();
    item.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(items[idx]);
    }
  };

  let lastGroup = "";
  return (
    <Modal open={open} onClose={onClose} label="Command palette" className="max-w-2xl">
      <div className="flex items-center gap-3 border-b border-white/[0.08] px-5">
        <Search className="size-5 text-accent" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
          placeholder="Jump to a page, record, user, or run a command…"
          className="h-16 flex-1 bg-transparent text-base text-web outline-none placeholder:text-dim"
          aria-label="Search"
        />
        <Kbd>ESC</Kbd>
      </div>
      <div ref={listRef} className="max-h-[56vh] overflow-y-auto p-2">
        {items.length === 0 && (
          <div className="py-12 text-center">
            <div className="sfx text-2xl">NO MATCH!</div>
            <p className="mt-2 text-sm text-muted">Nothing in this universe matches “{q}”.</p>
          </div>
        )}
        {items.map((item, i) => {
          const header = item.group !== lastGroup ? item.group : null;
          lastGroup = item.group;
          const Icon = item.icon ?? UserIcon;
          return (
            <div key={item.id}>
              {header && <div className="kicker px-3 pb-1.5 pt-3 text-[9.5px]">{header}</div>}
              <button
                data-idx={i}
                onMouseMove={() => setIdx(i)}
                onClick={() => run(item)}
                className={cn("relative flex w-full items-center gap-3 rounded-[3px] px-3 py-2.5 text-left text-sm transition-colors", i === idx ? "bg-accent/15 text-white" : "text-web/90")}
              >
                {i === idx && <span className="absolute inset-y-1.5 left-0 w-[3px] bg-accent" />}
                {item.avatar ? <Avatar name={item.avatar.name} hue={item.avatar.hue} size={22} /> : <Icon className={cn("size-4 shrink-0", i === idx ? "text-accent" : "text-muted")} />}
                <span className="flex-1 truncate">{item.label}</span>
                {item.hint && <span className="hidden truncate font-mono text-[10.5px] text-dim sm:inline">{item.hint}</span>}
                {i === idx ? <CornerDownLeft className="size-3.5 text-accent" /> : <ArrowRight className="size-3.5 text-transparent" />}
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 border-t border-white/[0.08] px-5 py-2.5 font-mono text-[10.5px] text-dim">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> navigate
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd> select
        </span>
        <span className="ml-auto hidden sm:inline">MYTHORIA · SPIDER-SENSE SEARCH</span>
      </div>
    </Modal>
  );
}
