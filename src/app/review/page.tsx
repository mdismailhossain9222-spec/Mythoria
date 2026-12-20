import type { Metadata } from "next";
import MotionReceipt from "./MotionReceipt";

export const metadata: Metadata = {
  title: "Review Your Order — MYTHORIA",
  description: "Review your MYTHORIA mask order before payment.",
  robots: { index: false, follow: false },
};

// MotionReceipt reads the order draft from localStorage on the client and
// redirects to /order when it is empty. This server component is the boundary.
export default function ReviewPage() {
  return <MotionReceipt />;
}