import type { SyncMode } from "./types";

/**
 * Public (browser-visible) configuration. Every value is optional —
 * with nothing set, Mythoria Dashboard runs in rich DEMO mode.
 *
 *  NEXT_PUBLIC_MYTHORIA_API_URL    Base URL of the Mythoria API on Cloudflare  → enables LIVE mode
 *  NEXT_PUBLIC_MYTHORIA_STREAM_URL Optional SSE endpoint (defaults to the proxied /stream)
 *  NEXT_PUBLIC_MYTHORIA_WS_URL     Optional WebSocket endpoint (wss://…)
 *  NEXT_PUBLIC_MYTHORIA_DEMO       "true" forces demo mode even if the API URL is set
 *  NEXT_PUBLIC_MYTHORIA_POLL_MS    Polling interval fallback (default 15000)
 *
 * Server-only: MYTHORIA_API_URL (overrides the public URL for the proxy), MYTHORIA_API_KEY.
 */
export const publicConfig = {
  apiUrl: process.env.NEXT_PUBLIC_MYTHORIA_API_URL ?? "",
  streamUrl: process.env.NEXT_PUBLIC_MYTHORIA_STREAM_URL ?? "",
  wsUrl: process.env.NEXT_PUBLIC_MYTHORIA_WS_URL ?? "",
  forceDemo: process.env.NEXT_PUBLIC_MYTHORIA_DEMO === "true",
  pollMs: Number(process.env.NEXT_PUBLIC_MYTHORIA_POLL_MS ?? "15000") || 15000,
};

export const MODE: SyncMode = !publicConfig.forceDemo && publicConfig.apiUrl ? "live" : "demo";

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
