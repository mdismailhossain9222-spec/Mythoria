# 🕷️ Mythoria Dashboard

A premium, Spider-Verse themed admin command center for **Mythoria**.
It runs out of the box in a **rich demo mode**: a seeded mock universe that keeps generating events, so every page, chart, table, feed and notification is filled and updating. There's no backend, no API and no secrets to set up.

When you're ready, set one env var and the same UI switches to the real Mythoria API on Cloudflare.

---

## ✨ Features

| Area | What you get |
| --- | --- |
| **Overview** | Comic-panel hero, the *Spider-Sense* web radar, animated KPI counters with deltas + sparklines, a 30-day traffic chart, the "Bugle Feed" live activity wire, top entries, recent orders, edge vitals |
| **Records** (`/records`) | Instant search, multi-filters (status/type/realm), sorting, pagination, bulk publish/review/archive/delete, row menus, detail drawer, deep links (`?id=`), CSV/JSON export, mobile card layout |
| **Orders** (`/orders`) | Live-streaming orders, filters, bulk ship/refund, receipt drawer |
| **Analytics** (`/analytics`) | Area, line, bar, horizontal bar and donut charts, plus a date-range picker (presets + custom, up to 180 days) with period-over-period deltas |
| **Users** (`/users`) | Change roles inline, suspend/activate/remove, owner protection, "hero trading card" drawer |
| **Audit Log** (`/activity`) | Timeline grouped by day that appends live; pause/resume the stream, filter by severity/target, CSV/JSON export |
| **Notifications** | Unread badge, slide-over panel and full Signal Center, mark read/unread, clear read, live arrivals shown as toasts |
| **Command palette** | `⌘K` / `Ctrl+K`: navigation, actions, and fuzzy search over records and users |
| **Settings** | Live connection status, env check, connection test, transport strategy (Auto/SSE/WS/Poll), polling interval, 5 theme variants, halftone/motion/density toggles, full JSON backup, demo reset |
| **System** | Sync status indicator (Demo / Live / Polling / Reconnecting / Offline), last-sync time, edge latency widget |
| **UX** | Toasts, skeleton loaders, optimistic writes with rollback, keyboard shortcuts, reduced-motion support, responsive from 360px to ultrawide |

### Keyboard shortcuts
`⌘K` palette · `?` shortcuts · `/` focus table search · `[` toggle sidebar · `T` cycle theme ·
`G` then `H` Overview · `R` Records · `O` Orders · `A` Analytics · `U` Users · `L` Audit log · `N` Notifications · `S` Settings

---

## 🚀 Run in demo mode (zero setup)

```bash
npm install
npm run dev
# open http://localhost:3000
```

That's all. With no `NEXT_PUBLIC_MYTHORIA_API_URL` set, the app picks **demo mode** on its own. The sync badge reads **DEMO DATA**, and new orders, entries, users, audit events and notifications show up every few seconds.

---

## 🔌 Switch to live mode later

### 1. Set env vars (`.env.local`, or Vercel → Project → Settings → Environment Variables)

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_MYTHORIA_API_URL` | public | Base URL of the Mythoria API. **Setting this turns on live mode.** |
| `MYTHORIA_API_KEY` | **server only** | Sent as `Authorization: Bearer …` by the proxy. Never reaches the browser. |
| `MYTHORIA_API_URL` | server only | Optional override for the upstream URL the proxy uses |
| `NEXT_PUBLIC_MYTHORIA_STREAM_URL` | public | Optional SSE endpoint (defaults to the proxied `/api/mythoria/stream`) |
| `NEXT_PUBLIC_MYTHORIA_WS_URL` | public | Optional WebSocket endpoint (`wss://…`) |
| `NEXT_PUBLIC_MYTHORIA_POLL_MS` | public | Polling fallback interval (default `15000`) |
| `NEXT_PUBLIC_MYTHORIA_DEMO` | public | `true` forces demo mode even when a URL is set |

All of these are optional. If you leave them empty, you get demo mode. See `.env.example`.

### 2. Make the Mythoria API speak the contract

Every endpoint is defined in **`src/lib/config.ts` → `LIVE_ENDPOINTS`**, and every response shape is in **`src/lib/types.ts`**.

| Method | Path | Returns / body |
| --- | --- | --- |
| GET | `/overview` | `Overview` |
| GET | `/entries` · `/orders` · `/users` · `/activity` · `/notifications` | arrays of `Entry` / `Order` / `User` / `ActivityLog` / `AppNotification` |
| PATCH | `/entries` · `/orders` · `/users` | body `{ ids: string[], patch: Partial<T> }` → updated rows |
| DELETE | `/entries` · `/users` | body `{ ids: string[] }` |
| POST | `/notifications/read` | body `{ ids: string[] \| "all", read: boolean }` |
| DELETE | `/notifications` | clears read notifications |
| GET | `/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` | `Analytics` |
| GET | `/health` | `SystemHealth` |
| GET | `/stream` *(optional)* | SSE: each `data:` frame is a JSON `SyncEvent` |

If your API uses different shapes, map them in one place: `liveSource` inside `src/lib/api.ts`.

### 3. How live sync works

```
Browser ──fetch──▶ /api/mythoria/[...path] (Next.js route, adds API key) ──▶ Mythoria API (Cloudflare)
Browser ◀──SSE / WebSocket── push events ──▶ React Query cache updates (no reload)
                 └─ fallback ─▶ smart polling (refetchInterval, default 15s)
```

- **Push first:** WebSocket if `NEXT_PUBLIC_MYTHORIA_WS_URL` is set, otherwise SSE. Reconnects use exponential backoff.
- **Graceful fallback:** after repeated failures the badge shows **LIVE · POLLING**, and React Query polls every `pollMs`.
- **Optimistic writes:** mutations update the UI immediately, roll back on error, then invalidate caches so the server stays the source of truth.
- **Events:** `activity`, `notification`, `entry.created|updated`, `order.created|updated`, `user.created|updated`, `heartbeat` (see `SyncEvent`).

> Tip for Cloudflare Workers: an SSE endpoint can be a `ReadableStream` with `content-type: text/event-stream`. A Durable Object can fan out events to connected clients.

---

## ▲ Deploy to Vercel

1. Push this folder to a Git repo.
2. On Vercel, click **New Project** → import the repo. The framework is detected as **Next.js**, and the defaults work.
3. *(Optional, for live mode)* add the env vars above.
4. Click **Deploy**. With no env vars, it deploys in demo mode.

You don't need a database. `/api/health` returns `{ ok: true, mode }` for uptime checks.

---

## 🧱 Architecture

```
src/
├─ app/                      # App Router pages (each route is code-split)
│  ├─ api/health             # health check
│  ├─ api/sync-check         # reports config (no secrets) + optional upstream ping
│  └─ api/mythoria/[...path] # secure proxy to the Mythoria API (dormant until configured)
├─ lib/
│  ├─ api.ts                 # ⭐ data adapter: demoSource | liveSource (same interface)
│  ├─ config.ts              # env → mode, endpoints
│  ├─ mock-data.ts           # ⭐ living demo universe (lazy-loaded)
│  ├─ sync.tsx               # React Query provider + realtime event pipeline + status
│  ├─ queries.ts             # typed hooks + optimistic mutations
│  ├─ prefs.ts / toast.ts    # tiny external stores (theme, toasts)
│  └─ types.ts               # domain contract
└─ components/
   ├─ shell/                 # sidebar, topbar, ⌘K palette, notifications, sync badge
   ├─ widgets/               # KPI card, Spider-Sense radar, activity feed, system health
   ├─ ui/                    # primitives, DataTable, date range picker, counters, sparkline
   ├─ charts/                # Recharts kit
   └─ views/                 # one view per page
```

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS v4 · TanStack Query · Recharts · Framer Motion · lucide-react.

**Performance:** routes are code-split and the mock engine is lazy-loaded. The overview chart is loaded dynamically. Counters write straight to the DOM without re-rendering, and table filtering is memoized and deferred.

With great data comes great responsibility. 🕸️
