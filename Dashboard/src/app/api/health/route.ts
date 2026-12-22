// Lightweight health endpoint. No DB is required — data lives in the Mythoria API.
export const dynamic = "force-dynamic";

export async function GET() {
  const live = Boolean(process.env.NEXT_PUBLIC_MYTHORIA_API_URL);
  return Response.json({ ok: true, service: "mythoria-dashboard", mode: live ? "live" : "offline", time: new Date().toISOString() });
}
