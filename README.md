# NativeReel

Shoppable product videos hosted on Shopify Files / CDN. Flat-rate plans, no view caps, no third-party video scripts, and a Theme App Extension that renders from metafields with no NativeReel server call on page load.

This repository is the NativeReel Shopify app. For a free public host, use Render’s free web service with an external Neon Postgres database. See `docs/deploy-render-neon.md`.

## What you get

- Embedded Shopify admin app (React Router 7, Polaris web components, Prisma)
- Video library with `files(query: "media_type:VIDEO")` plus `stagedUploadsCreate` + `fileCreate`
- Reel builder for inline product reels, floating bubbles, and homepage carousels
- Shopify Billing API plans: Starter $9/month and Pro $19/month, both with a 14-day trial
- Theme App Extension: `nativereel-player` app block and `nativereel-bubble` app embed
- Mandatory GDPR webhooks, UK privacy/terms/support pages, Fly.io and Render configs
- Expiring offline access tokens (`future.expiringOfflineAccessTokens`) with Prisma `refreshToken` / `refreshTokenExpires` storage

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

## Offline access tokens (required 1 January 2027)

Public apps must use **expiring** offline access tokens. NativeReel sets:

```ts
future: {
  expiringOfflineAccessTokens: true,
}
```

in `app/shopify.server.ts`. `@shopify/shopify-app-react-router` then:

1. Requests an expiring offline token (`expires_in` is one hour) plus a refresh token.
2. Persists `accessToken`, `expires`, `refreshToken`, and `refreshTokenExpires` on the Prisma `Session` model.
3. Refreshes the token automatically before Admin API calls when it is within five minutes of expiry.

Do not turn this flag off. After the first production deploy, confirm in Dev Dashboard → Logs that GraphQL Admin API requests use token type **Offline, expiring**. Optional: turn on **Admin API token expiry** in the app Settings after that check.

## Shopify IP allowlist (required 15 January 2027)

Public apps without an **enforced** IP allowlist lose Admin API access on 15 January 2027, are uninstalled from merchant stores, and are permanently removed from the App Store. Configure this in the Shopify Dev Dashboard **after** the first approved deploy. Do not invent IP addresses before the host is live.

Shopify checks the source IP of GraphQL Admin API and REST Admin API requests that use the app’s access tokens. Embedded Direct API requests from the admin UI are not rejected by the allowlist. Policies live in Network policies, not in `shopify.app.toml`. Changes can take up to 30 minutes to apply.

### Before you start

1. Deploy NativeReel to the chosen host (Fly.io or Render) only after first-launch approval.
2. Note the region (`lhr` on Fly, `frankfurt` on Render in the current configs).
3. Open the app in the Dev Dashboard → **Settings** → **IP allowlist** → **Create policy**.

### Fly.io

Default Fly egress IPs are **not** static. Choose one of these:

1. **Preferred (narrowest):** allocate app-scoped static egress IPs, then allow those addresses.
   ```bash
   fly ips allocate-egress --app nativereel -r lhr
   fly ips list
   ```
   Add both the IPv4 and IPv6 addresses from that pair as IP address rules. Allocate one pair per region that runs Machines. Fly currently bills each static egress IPv4 at **$3.60/month**. That cost is not incurred until someone runs the allocate command.
2. **Fallback if you cannot use static egress:** add a Networks (ASN) rule for Fly.io **AS40509**, and narrow it to the countries the app runs in (for `lhr`, United Kingdom / `GB`). Shopify warns that an ASN is shared with every other Fly customer, so static IPs are safer.

`fly ips allocate-v4` is an **inbound** anycast address. It is not the outbound address Shopify sees.

### Render

1. Open the NativeReel web service in the Render Dashboard.
2. Open **Connect** → **Outbound** and copy the CIDR ranges for that service’s region.
3. Add those CIDR ranges as IP address rules. Render’s default outbound ranges are shared by other services in the same region.
4. Optional tighter option: a Render dedicated outbound IP set (paid, Pro workspace or higher). Copy those static IPs into the policy instead of the shared ranges.

If the workspace was created before 23 January 2022 and the service is in Oregon, Render outbound IPs are not a fixed set. Use dedicated IPs or a new workspace before enforcing the allowlist.

### Enforce the policy

1. Create a network policy, choose **Allow some external requests**, and add the Fly or Render rules above.
2. Assign the NativeReel app to that policy. Each app can have only one policy.
3. Click **Test policy** against recent traffic and confirm NativeReel’s own Admin API calls would be allowed.
4. Set **Enforcement** to **Enforced** and save.
5. Wait until the dashboard shows **All changes applied**.
6. Confirm a request from an address outside the policy returns `403`, and that NativeReel’s own requests still succeed in Dev Dashboard Logs.

Local `shopify app dev` on a development store is exempt from allowlist rejection. Production and App Store review are not.

## Billing self-serve

Merchants can start a trial, upgrade, downgrade, cancel, or retry after a declined charge from **Billing**. Plan changes use Shopify `appSubscriptionCreate` with a replacement subscription. Cancel uses `appSubscriptionCancel`. Uninstall cancels billing and deletes shop data so a reinstall starts clean. Billing return URLs are built from the current request host (`/app/billing/confirm?shop=…`), not a hardcoded store URL.

## Deploy on Grok Build

Grok Build hosting is the current test host. `cursor-app.json` declares Postgres. The platform sets `DATABASE_URL`. Prisma session storage uses that database. SQLite is local-only.

1. `npm run build` generates the Prisma client, builds the React Router app, and applies migrations when `DATABASE_URL` is set.
2. `npm start` regenerates the Prisma client, applies migrations, and serves `./build/server/index.js`.
3. Bind `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, and `SHOPIFY_APP_URL` as app secrets. `SCOPES` defaults to `read_products,write_products,read_files,write_files,write_app_proxy`. Deploy app configuration and the theme app extension with the steps in `docs/shopify-deploy.md`.
4. Leave `SHOPIFY_BILLING_TEST` unset or `true` for development-store testing. Development stores always create Shopify test charges. Set `SHOPIFY_BILLING_TEST=false` only for live merchant billing.
5. If the Shopify secrets are missing, the app still starts. `/health` and `/` show **Not configured**.
6. After the public URL exists, put that origin into the Shopify Dev Dashboard (see `docs/dev-dashboard.md`) and set `SHOPIFY_APP_URL` to the same origin.

Health check: `GET /health`.

Render + Neon deploy steps are in `docs/deploy-render-neon.md`. Do not use Render’s free Postgres; it expires after 30 days. Use a Neon connection string for `DATABASE_URL`.

## Legal

Public routes:

- `/legal/privacy`
- `/legal/terms`
- `/support`

Support email comes from `SUPPORT_EMAIL`.

## Costs before launch

Local development, a Partner account, and a development store are free. Publishing a public App Store listing later requires Shopify’s one-time **$19 USD** App Store registration fee. Hosting can start on free tiers; some hosts ask for a card even when the plan is free. No hosting or listing fee is required to run `shopify app dev`.
