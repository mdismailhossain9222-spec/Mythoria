import { LayoutDashboard, Settings, ShoppingBag, FileText, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  hotkey: string;
  issue: string;
  section: "main" | "system";
  blurb: string;
}

export const NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, hotkey: "h", issue: "#01", section: "main", blurb: "Mission control" },
  { href: "/orders", label: "Orders", icon: ShoppingBag, hotkey: "o", issue: "#03", section: "main", blurb: "Revenue stream" },
  { href: "/audit", label: "Audit", icon: FileText, hotkey: "a", issue: "#09", section: "main", blurb: "Status changes log" },
  { href: "/settings", label: "Settings", icon: Settings, hotkey: "s", issue: "#08", section: "system", blurb: "Config & theme" },
];

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
