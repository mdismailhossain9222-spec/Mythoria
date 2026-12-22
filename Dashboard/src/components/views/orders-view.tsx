"use client";
import { PageHeader } from "@/components/ui/primitives";

export function OrdersView() {
  return (
    <div className="space-y-6">
      <PageHeader issue="Issue #03 · Orders" title="Orders" description="Mythoria orders management." />
      <div className="panel cut p-6">
        <p className="text-sm text-muted">Real data wiring comes in a later phase. This shell is compile-only.</p>
      </div>
    </div>
  );
}
