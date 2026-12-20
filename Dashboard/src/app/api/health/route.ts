export const dynamic = "force-dynamic";

// Lightweight health endpoint. The dashboard is stateless (data lives in
// the Mythoria API or the in-browser demo store), so no DB is required.
export async function GET() {
  const live = Boolean(process.env.NEXT_PUBLIC_MYTHORIA_API_URL) && process.env.NEXT_PUBLIC_MYTHORIA_DEMO !== "true";
  return Response.json({ ok: true, service: "mythoria-dashboard", mode: live ? "live" : "demo", time: new Date().toISOString() });
}
