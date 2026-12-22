/**
 * Public (browser-visible) configuration.
 *
 *  NEXT_PUBLIC_MYTHORIA_POLL_MS    Polling interval fallback (default 15000)
 */
export const publicConfig = {
  pollMs: Number(process.env.NEXT_PUBLIC_MYTHORIA_POLL_MS ?? "15000") || 15000,
};
