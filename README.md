# NativeReel

Shoppable product videos hosted on Shopify Files / CDN. Flat-rate plans, no view caps, no third-party video scripts, and a Theme App Extension that renders from metafields with no NativeReel server call on page load.

This repository is the MVP app. It is **not** published to the Shopify App Store or a public host until the owner approves first launch.

## What you get

- Embedded Shopify admin app (React Router 7, Polaris web components, Prisma)
- Video library with `files(query: "media_type:VIDEO")` plus `stagedUploadsCreate` + `fileCreate`
- Reel builder for inline product reels, floating bubbles, and homepage carousels
- Shopify Billing API plans: Starter $9/month and Pro $19/month, both with a 14-day trial
- Theme App Extension: `nativereel-player` app block and `nativereel-bubble` app embed
- Mandatory GDPR webhooks, UK privacy/terms/support pages, Fly.io and Render configs

## Requirements

- Node.js `^22.20.0` or `>=24.5.0`
- A free [Shopify Partner](https://www.shopify.com/partners) account
- A free Shopify development store
- Shopify CLI (`npm install -g @shopify/cli@latest`)

## Local setup

1. Copy environment variables:

   ```bash
   cp .env.example .env
   ```

2. Install dependencies and create the SQLite database:

   ```bash
   npm install
   npm run setup
   ```

   Local default:

   ```bash
   DATABASE_URL=file:./dev.sqlite
   ```

   Production Postgres (Neon, Supabase, Fly Postgres):

   ```bash
   DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/nativereel?sslmode=require
   ```

   `scripts/prisma.mjs` selects the SQLite or PostgreSQL schema from `DATABASE_URL`.

3. Link the app to your Partner account (this writes `client_id` into `shopify.app.toml`):

   ```bash
   npm run config:link
   ```

4. Start the embedded app against a development store:

   ```bash
   npm run dev
   ```

   Shopify CLI will prompt you to log in, pick the Partner org, and choose a development store. Keep `SHOPIFY_BILLING_TEST=true` so Billing API charges are test charges.

5. In the development store:

   1. Open NativeReel and stay in preview mode, or start a test Starter/Pro trial.
   2. Upload an MP4/MOV in **Video library**.
   3. Create a reel and tag a product.
   4. Use the dashboard deep links to add the **Shoppable reel** block or enable the **Shoppable bubble** embed.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | `shopify app dev` |
| `npm run setup` | Prisma generate + migrate |
| `npm run typecheck` | Generate Prisma client, React Router types, `tsc --noEmit` |
| `npm run build` | Production React Router build |
| `npm test` | Vitest suite |
| `npm run check:bundle` | Storefront JS+CSS gzip budget |

## Architecture notes

- Storefront playback URLs are Shopify CDN HLS/MP4 links cached on `ReelVideo` and written to app-owned metafields in `$app:nativereel`.
- Liquid reads `shop.metafields["$app:nativereel"]`, `product.metafields["$app:nativereel"]`, and `collection.metafields["$app:nativereel"]`.
- Optional play / Add to Cart counters use the Shopify app proxy at `/apps/nativereel/stats` **after** interaction, never as a page-load render dependency.
- Aggregate stats contain no customer PII.

## Deploy (after owner approval)

Do not deploy until first-launch approval.

1. Provision Postgres and set `DATABASE_URL`.
2. Set `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SHOPIFY_APP_URL`, `SCOPES`, `SUPPORT_EMAIL`.
3. Set `SHOPIFY_BILLING_TEST=false` on the live app.
4. Deploy with `fly.toml` or `render.yaml`.
5. Update `shopify.app.toml` `application_url` and redirect URLs, then `shopify app deploy` for the theme extension and config.

Health check: `GET /health`.

## Legal

Public routes:

- `/legal/privacy`
- `/legal/terms`
- `/support`

Support email comes from `SUPPORT_EMAIL`.

## Costs before launch

Local development, a Partner account, and a development store are free. Publishing a public App Store listing later requires Shopify’s one-time **$19 USD** App Store registration fee. Hosting can start on free tiers; some hosts ask for a card even when the plan is free. No hosting or listing fee is required to run `shopify app dev`.
