"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Drawer, Segmented, Skeleton } from "@/components/ui/primitives";
import { useNow } from "@/lib/hooks";

export function NotificationsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"all" | "unread">("all");
  const now = useNow(10000);
  const unread = 0;
  const list: { id: string }[] = [];

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="max-w-md"
      kicker={`${unread} unread signals`}
      title={
        <span className="flex items-center gap-3">
          Notifications <span className="sfx rotate-[-6deg] text-base">PING!</span>
        </span>
      }
      footer={
        <>
          <Button variant="subtle" size="sm" disabled>
            <CheckCheck className="size-3.5" /> Mark all read
          </Button>
          <Link href="/notifications" onClick={onClose} className="ml-auto">
            <Button variant="ghost" size="sm">
              Open center →
            </Button>
          </Link>
        </>
      }
    >
      <Segmented
        layoutId="notif-panel-tab"
        value={tab}
        onChange={setTab}
        options={[
          { value: "all", label: "All" },
          { value: "unread", label: `Unread (${unread})` },
        ]}
        className="mb-4"
      />
      <div className="-mx-3 space-y-1">
        <AnimatePresence initial={false}>
          {list.map((n) => (
            <motion.div key={n.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }}>
              {null}
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="py-16 text-center text-sm text-muted">Nothing new here.</div>
      </div>
    </Drawer>
  );
}
