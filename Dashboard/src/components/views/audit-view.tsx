"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/primitives";
import { Panel, EmptyState } from "@/components/ui/primitives";
import { createBrowserClient } from "@/lib/supabase/client";

type AuditEntry = {
  id: string;
  order_id: string;
  field: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  created_at: string;
};

type OrderRef = {
  id: string;
  order_number: string;
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function shortId(id: string): string {
  return id.slice(0, 8);
}

export default function AuditView() {
  const supabase = createBrowserClient();

  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [orderMap, setOrderMap] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      const [{ data: auditData, error: auditErr }, { data: ordersData, error: ordersErr }] = await Promise.all([
        supabase.from("admin_audit").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("orders").select("id, order_number"),
      ]);
      if (!mounted) return;
      if (auditErr) {
        setError(auditErr.message);
        setAudit([]);
      } else {
        setAudit(auditData ?? []);
      }
      if (ordersErr) {
        setOrderMap(new Map());
      } else {
        const m = new Map<string, string>();
        for (const o of ordersData ?? []) m.set(o.id, o.order_number);
        setOrderMap(m);
      }
      setLoading(false);
    }
    load();
    return () => { mounted = false; };
  }, [supabase]);

  return (
    <div className="space-y-6">
      <PageHeader issue="Issue #09 · Audit" title="Audit Log" description="Status changes and admin actions on orders." />

      {error && (
        <Panel className="mb-4 notch cut p-4 bg-warn/10 border border-warn/30">
          <div className="text-sm text-warn">{error}</div>
        </Panel>
      )}

      <Panel className="notch cut">
        {loading ? (
          <div className="p-8 text-center text-sm text-muted">Loading audit log…</div>
        ) : audit.length === 0 ? (
          <EmptyState title="No audit entries yet." body="Status changes will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] text-left text-muted font-mono text-[10.5px] uppercase tracking-[0.14em]">
                  <th className="px-3 py-3">Time</th>
                  <th className="px-3 py-3">Order</th>
                  <th className="px-3 py-3">Field</th>
                  <th className="px-3 py-3">Change</th>
                  <th className="px-3 py-3">By</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((row) => (
                  <tr key={row.id} className="border-b border-white/[0.04]">
                    <td className="px-3 py-3 text-muted">{formatDate(row.created_at)}</td>
                    <td className="px-3 py-3 font-mono text-white">
                      {orderMap.get(row.order_id) ?? shortId(row.order_id)}
                    </td>
                    <td className="px-3 py-3 font-mono text-[10px] text-accent">{row.field}</td>
                    <td className="px-3 py-3 max-w-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-muted text-[11px] font-mono">{(row.old_value ?? "—")}</span>
                        <span className="text-muted">→</span>
                        <span className="font-mono text-white">{(row.new_value ?? "—")}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-sm text-muted">{row.changed_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
