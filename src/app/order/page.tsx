import type { Metadata } from "next";
import OrderClient from "./OrderClient";

export const metadata: Metadata = {
  title: "Build Your Order — Spider-Man & Doctor Doom Masks",
  description: "Choose one or both MYTHORIA masks, set quantities, add your Bangladesh delivery details, and review your total before payment.",
  alternates: { canonical: "/order" },
  robots: { index: false, follow: false },
  openGraph: {
    title: "Build Your MYTHORIA Order",
    description: "Choose your icons. Make room for one or both masks in your universe.",
    url: "/order",
    images: [{ url: "/assets/og/order.png", width: 1200, height: 630, alt: "MYTHORIA collectible mask order" }],
  },
  twitter: { title: "Build Your MYTHORIA Order", description: "Choose your icons. Collect your universe.", images: ["/assets/og/order.png"] },
};

export default function OrderPage() { return <OrderClient />; }
