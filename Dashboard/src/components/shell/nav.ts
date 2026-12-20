import { Activity, Bell, ChartArea, LayoutDashboard, ScrollText, Settings, ShoppingBag, Users, type LucideIcon } from "lucide-react";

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
  { href: "/records", label: "Records", icon: ScrollText, hotkey: "r", issue: "#02", section: "main", blurb: "Lore entries" },
  { href: "/orders", label: "Orders", icon: ShoppingBag, hotkey: "o", issue: "#03", section: "main", blurb: "Revenue stream" },
  { href: "/analytics", label: "Analytics", icon: ChartArea, hotkey: "a", issue: "#04", section: "main", blurb: "Trends & insight" },
  { href: "/users", label: "Users", icon: Users, hotkey: "u", issue: "#05", section: "main", blurb: "Heroes & roles" },
  { href: "/activity", label: "Audit Log", icon: Activity, hotkey: "l", issue: "#06", section: "system", blurb: "Who did what" },
  { href: "/notifications", label: "Notifications", icon: Bell, hotkey: "n", issue: "#07", section: "system", blurb: "Signal feed" },
  { href: "/settings", label: "Settings", icon: Settings, hotkey: "s", issue: "#08", section: "system", blurb: "Config & theme" },
];

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
