import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/rajdhani/latin-600.css";
import "@fontsource/rajdhani/latin-700.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-500.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/archivo-black/latin-400.css";
import "@fontsource/bricolage-grotesque/latin-700.css";
import "@fontsource/bricolage-grotesque/latin-800.css";
import { store } from "@/config/store";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(store.siteUrl),
  title: { default: "MYTHORIA — Collect Your Universe", template: "%s | MYTHORIA" },
  description: "A premium mask collection for the stories that stay with you. Discover the Spider-Man and Doctor Doom masks at MYTHORIA.",
  applicationName: "MYTHORIA",
  icons: { icon: "/assets/brand/favicon.svg", apple: "/assets/brand/apple-touch-icon.png" },
  openGraph: { siteName: "MYTHORIA", locale: "en_BD", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#A3112C",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en-BD" data-scroll-behavior="smooth"><body><a className="skip-link" href="#main">Skip to content</a>{children}</body></html>;
}
