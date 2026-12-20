// Reports (without leaking secrets) how the sync layer is configured,
// and optionally pings the upstream Mythoria API.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = process.env.MYTHORIA_API_URL || process.env.NEXT_PUBLIC_MYTHORIA_API_URL || "";
  const ping = new URL(req.url).searchParams.get("ping") === "1";
  const result: Record<string, unknown> = {
    apiUrlConfigured: Boolean(url),
    apiHost: url ? new URL(url).host : null,
    apiKeyConfigured: Boolean(process.env.MYTHORIA_API_KEY),
    forceDemo: process.env.NEXT_PUBLIC_MYTHORIA_DEMO === "true",
    mode: url && process.env.NEXT_PUBLIC_MYTHORIA_DEMO !== "true" ? "live" : "demo",
  };
  if (ping && url) {
    const t = Date.now();
    try {
      const res = await fetch(`${url.replace(/\/$/, "")}/health`, {
        headers: process.env.MYTHORIA_API_KEY ? { Authorization: `Bearer ${process.env.MYTHORIA_API_KEY}` } : {},
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      });
      result.ping = { ok: res.ok, status: res.status, ms: Date.now() - t };
    } catch (e) {
      result.ping = { ok: false, error: (e as Error).message, ms: Date.now() - t };
    }
  }
  return Response.json(result);
}
