# MYTHORIA — Collect Your Universe.

A three-page, mobile-first collector storefront built with Next.js App Router, TypeScript, self-hosted type, original local mask artwork, PostgreSQL, and Drizzle ORM.

## Pages (exactly three)

- `/` — cinematic landing page, two mask cards, story, ordering steps, FAQ, and a CSS-only looping marquee.
- `/order` — guest order builder, quantities, Bangladesh delivery form, live totals, and an editable draft in `localStorage`. `/order?product=spider-man-mask` and `/order?product=doctor-doom-mask` preselect a mask.
- `/payment` — bKash/Nagad manual transfer, accessible sender/TrxID validation, complete review, and **inline** empty/confirmation states.

`/api/orders` and `/api/health` are API endpoints, not pages. Icons, `/robots.txt`, and `/sitemap.xml` are assets/resources, not additional pages.

## Run locally

1. `npm install`
2. Copy `.env.example` to `.env.local` and configure `DATABASE_URL` for PostgreSQL. The managed preview also supplies its local database URL in `.env`.
3. Run `npx drizzle-kit push` to create/update the orders table.
4. Run `npm run dev`, then visit `http://localhost:3000`.

Production checks: `npx next typegen`, `npm exec tsc -- --noEmit`, `npm run build`. The public domain should be supplied with `NEXT_PUBLIC_SITE_URL`; its fallback `https://mythoria.example` is not a live storefront.

## Where to change store details

**`src/config/store.ts`** is the single editable source for:

- Exactly two products, IDs, names, descriptions, stock flags, image paths (`imageBase`) and **Spider-Man Mask ৳2,999 / Doctor Doom Mask ৳450** prices.
- The one delivery fee (`delivery.feeBdt`). **৳120 is still a configurable placeholder**; verify it and inventory before fulfilling real orders.
- Exactly **bKash and Nagad** manual-payment methods and their independently editable `receiveNumber` values (both initially `01862275534`).
- `contact.instagram`, `contact.tiktok`, `contact.whatsapp`, `contact.phoneHref`, `contact.displayPhone`, and `contact.whatsappMessage`. The WhatsApp URL helper URL-encodes prefilled messages; the confirmation link includes the reference, items, quantities, total, method, sender wallet, and TrxID. Only the phone number is displayed; no SIM-card artwork or identifiers are used.

Prices are **never hardcoded in components or trusted from the browser**. The server recalculates both product totals plus one delivery fee from this config. Product/Offer JSON-LD reads the same config; Organization/WebSite `sameAs` lists the official Instagram and TikTok URLs.

## Local artwork & logo

- Optimized transparent 360/720/1080px AVIF/WebP product images are in `public/assets/products/`. The original, high-resolution mask renders are retained in `scripts/source-art/`. Run `node scripts/process-images.mjs` to regenerate display assets from those sources. `src/components/ProductArtwork.tsx` supplies `picture`, responsive `srcSet`/`sizes`, explicit dimensions, lazy loading, and high hero fetch priority. Product/hero artwork uses **only local paths**.
- The supplied MYTHORIA logo sheet remains the reference for the broken-circle M, diamond, and individually traced angular wordmark. `scripts/generate-brand.mjs` is the single vector source for stacked/horizontal/emblem light and dark SVG variants in `public/assets/brand/`; it also generates `src/app/icon.svg`, `src/app/apple-icon.png`, `public/assets/brand/favicon.svg`, and `public/assets/brand/apple-touch-icon.png`. The metallic variant is not used for the page palette.
- Three local 1200×630 previews live in `public/assets/og/`. Run `node scripts/generate-og.mjs` after artwork/logo changes. Asset paths in `src/app/page.tsx`, `src/app/order/page.tsx`, `src/app/payment/page.tsx`, and `src/app/layout.tsx` are all project-local.
- Rajdhani and DM Sans are self-hosted; a 748-byte U+09F3 glyph supplement ensures the `৳` symbol renders without adding a third type style. The red/blue/white tokens and mobile styles live in `src/app/globals.css`.

## Manual payment & safety

Choose bKash or Nagad, send the exact **displayed total** to the displayed receive number, and enter your sender wallet number and TrxID. The browser validates Bangladesh numbers and a plausible 6–32 character transaction ID; the server validates again, recomputes prices, and prevents duplicate method/TrxID submissions with a unique database index. A generated `MYT-...` reference is returned with status **`payment_pending_verification`**. **A submitted payment is never automatically marked paid.** Confirm on WhatsApp using the button on the inline success state; verification/fulfillment must be handled manually.

The editable draft (including wallet fields) survives refresh/back navigation in `localStorage`. Upon success, it is cleared, and a separate confirmation is kept in **tab-scoped `sessionStorage`** so refreshing `/payment` does not submit again. Direct `/payment` without a draft or saved confirmation displays the empty state. Starting a new order clears the prior tab confirmation. No card number, CVV, wallet PIN, or OTP is requested, stored, or logged. Set `NEXT_PUBLIC_MANUAL_CHECKOUT=false` to temporarily disable submission. Use a real hosted gateway and fulfillment workflow if automatic verification is needed later.

## Shareable E2B preview (optional)

The platform-managed sandbox may be private and return 403 without a traffic token. An existing private sandbox **cannot** be made public after creation. With an E2B project API key on the host, `node scripts/launch-public-preview.mjs` creates a fresh sandbox with `network: { allowPublicTraffic: true, exposeLocalhostPorts: false }`, runs this app on port 3000, verifies homepage and `/api/health` without a token, and prints a public `https://3000-<sandbox-id>.e2b.app` URL. It stays awake for at least 20 minutes after readiness and auto-resumes on visits. No API keys or local `.env` files are copied into the sandbox; set `E2B_PUBLIC_TEMPLATE` if a larger custom template is required.
