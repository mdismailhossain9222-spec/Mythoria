"use client";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Drawer, Segmented, Skeleton } from "@/components/ui/primitives";
import { useNow } from "@/lib/hooks";
import { useMarkNotifications, useNotifications } from "@/lib/queries";
import { NotificationItem } from "./notification-item";

export function NotificationsPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, isLoading } = useNotifications();
  const mark = useMarkNotifications();
  const [tab, setTab] = useState<"all" | "unread">("all");
  const now = useNow(10000);
  const unread = data?.filter((n) => !n.read).length ?? 0;
  const list = (data ?? []).filter((n) => tab === "all" || !n.read).slice(0, 40);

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
          <Button variant="subtle" size="sm" onClick={() => mark.mutate({ ids: "all" })} disabled={!unread}>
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
        {isLoading && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="mx-3 h-16" />)}
        <AnimatePresence initial={false}>
          {list.map((n) => (
            <motion.div key={n.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }}>
              <NotificationItem n={n} now={now} onRead={(id) => mark.mutate({ ids: [id] })} onNavigate={onClose} />
            </motion.div>
          ))}
        </AnimatePresence>
        {!isLoading && list.length === 0 && <div className="py-16 text-center text-sm text-muted">All quiet in the multiverse. 🕸️</div>}
      </div>
    </Drawer>
  );
}
