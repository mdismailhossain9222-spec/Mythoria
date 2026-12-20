import type { Metadata } from "next";
import { Suspense } from "react";
import { RecordsView } from "@/components/views/records-view";

export const metadata: Metadata = { title: "Records" };

export default function Page() {
  return (
    <Suspense>
      <RecordsView />
    </Suspense>
  );
}
