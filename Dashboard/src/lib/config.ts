/**
 * Public (browser-visible) configuration.
 *
 *  NEXT_PUBLIC_MYTHORIA_API_URL    Base URL of the Mythoria API on Cloudflare
 *  NEXT_PUBLIC_MYTHORIA_POLL_MS    Polling interval fallback (default 15000)
 */
export const publicConfig = {
  apiUrl: process.env.NEXT_PUBLIC_MYTHORIA_API_URL ?? "",
  pollMs: Number(process.env.NEXT_PUBLIC_MYTHORIA_POLL_MS ?? "15000") || 15000,
};

/** All live endpoints in one place — adjust to match the Mythoria API. */
export const LIVE_ENDPOINTS = {
  overview: "/overview",
  entries: "/entries",
  orders: "/orders",
  users: "/users",
  activity: "/activity",
  notifications: "/notifications",
  notificationsRead: "/notifications/read",
  analytics: "/analytics",
  health: "/health",
  stream: "/stream",
} as const;

/** Browser-side base for live calls — goes through the Next.js proxy so the API key stays server-side. */
export const PROXY_BASE = "/api/mythoria";
