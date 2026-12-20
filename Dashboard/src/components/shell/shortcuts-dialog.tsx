"use client";
import { Kbd, Modal } from "@/components/ui/primitives";
import { NAV } from "./nav";

const GENERAL: Array<[string[], string]> = [
  [["⌘", "K"], "Command palette"],
  [["?"], "Keyboard shortcuts"],
  [["/"], "Focus table search"],
  [["["], "Toggle sidebar"],
  [["T"], "Cycle theme variant"],
  [["Esc"], "Close dialogs & drawers"],
];

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} label="Keyboard shortcuts" className="max-w-2xl">
      <div className="p-6">
        <div className="kicker mb-1">Web-slinger reflexes</div>
        <h3 className="font-display text-3xl tracking-wide">Keyboard Shortcuts</h3>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          <div>
            <div className="kicker mb-3 text-accent">General</div>
            <ul className="space-y-2.5">
              {GENERAL.map(([keys, label]) => (
                <li key={label} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-web/90">{label}</span>
                  <span className="flex gap-1">
                    {keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <div className="kicker mb-3 text-accent">Go to</div>
            <ul className="space-y-2.5">
              {NAV.map((n) => (
                <li key={n.href} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-web/90">{n.label}</span>
                  <span className="flex gap-1">
                    <Kbd>G</Kbd>
                    <Kbd>{n.hotkey.toUpperCase()}</Kbd>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Modal>
  );
}
