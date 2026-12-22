import type { Metadata, Viewport } from "next";
import { Anton, Bangers, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { AuthGate } from "@/components/auth-gate";
import { PREFS_BOOT_SCRIPT } from "@/lib/prefs";
import { Providers } from "@/lib/sync";
import "./globals.css";

const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton", display: "swap" });
const bangers = Bangers({ weight: "400", subsets: ["latin"], variable: "--font-bangers", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Mythoria Dashboard", template: "%s · Mythoria Dashboard" },
  description: "Spider-Verse themed command center for the Mythoria universe.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#06060a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-accent="classic" suppressHydrationWarning className={`${anton.variable} ${bangers.variable} ${grotesk.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_BOOT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Providers>
          <AuthGate>
            <AppShell>{children}</AppShell>
          </AuthGate>
        </Providers>
      </body>
    </html>
  );
}
