import type { Metadata } from "next";
import PaymentClient from "./PaymentClient";

export const metadata: Metadata = {
  title: "Payment & Review — Complete Your Order",
  description: "Review your MYTHORIA mask order and delivery address. Submit bKash or Nagad transfer details for manual verification and receive an on-page reference.",
  alternates: { canonical: "/payment" },
  robots: { index: false, follow: false },
  openGraph: {
    title: "Review Your MYTHORIA Order",
    description: "Review your masks and total, then submit bKash or Nagad details for verification.",
    url: "/payment",
    images: [{ url: "/assets/og/payment.png", width: 1200, height: 630, alt: "MYTHORIA order review" }],
  },
  twitter: { title: "Review Your MYTHORIA Order", description: "Collect your universe. Review your order.", images: ["/assets/og/payment.png"] },
};

export default function PaymentPage() { return <PaymentClient />; }
