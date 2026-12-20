// Server-side proxy to the Mythoria API on Cloudflare.
// Keeps MYTHORIA_API_KEY secret. Dormant (503) until a URL is configured.
export const dynamic = "force-dynamic";

const upstream = () => (process.env.MYTHORIA_API_URL || process.env.NEXT_PUBLIC_MYTHORIA_API_URL || "").replace(/\/$/, "");

type Ctx = { params: Promise<{ path: string[] }> };

async function proxy(req: Request, ctx: Ctx) {
  const base = upstream();
  if (!base) {
    return Response.json(
      { ok: false, mode: "demo", error: "MYTHORIA_API_URL not configured — dashboard is running in demo mode." },
      { status: 503 },
    );
  }
  const { path } = await ctx.params;
  const search = new URL(req.url).search;
  const target = `${base}/${path.map(encodeURIComponent).join("/")}${search}`;
  const headers = new Headers();
  headers.set("Accept", req.headers.get("accept") ?? "application/json");
  const ct = req.headers.get("content-type");
  if (ct) headers.set("Content-Type", ct);
  if (process.env.MYTHORIA_API_KEY) headers.set("Authorization", `Bearer ${process.env.MYTHORIA_API_KEY}`);

  try {
    const res = await fetch(target, {
      method: req.method,
      headers,
      body: req.method === "GET" || req.method === "HEAD" ? undefined : await req.text(),
      cache: "no-store",
    });
    // Stream straight through (works for JSON and SSE)
    const out = new Headers();
    out.set("Content-Type", res.headers.get("content-type") ?? "application/json");
    out.set("Cache-Control", "no-store");
    return new Response(res.body, { status: res.status, headers: out });
  } catch (err) {
    return Response.json({ ok: false, error: `Upstream unreachable: ${(err as Error).message}` }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
