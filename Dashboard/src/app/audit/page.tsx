import type { Metadata } from "next";
import AuditView from "@/components/views/audit-view";

export const metadata: Metadata = { title: "Audit Log" };

export default function Page() {
  return <AuditView />;
}
