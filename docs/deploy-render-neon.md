# Deploy NativeReel on Render free + Neon Postgres

Use Render’s **free** web service and an external **Neon** database. Do not create a Render Postgres database. Render’s free Postgres expires after 30 days and then deletes the data. Neon supplies `DATABASE_URL`.

No Shopify client ID or secret is stored in git. Leave `.env` untracked. `.gitignore` already ignores `.env` and `.env.*` except `.env.example`.

Replace `APP_URL` below with the Render HTTPS origin after the first deploy, with no trailing slash. Example: `https://nativereel.onrender.com`.

## 1. Create the Neon project

1. Open [https://neon.tech](https://neon.tech) and sign in.
2. Click **New project**.
3. Name the project `nativereel`.
4. For **Region**, choose **London** (`aws-eu-west-2`) if it is listed. If London is not listed, choose another EU region, preferably **Frankfurt** (`aws-eu-central-1`).
5. Leave the Postgres version on the default.
6. Click **Create project**.
7. On the project dashboard, open **Connect** (or **Connection details**).
8. Set the connection type to **Pooled connection**.
9. Copy the connection string. It looks like `postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/neondb?sslmode=require`.
10. If `sslmode=require` is missing, add it. If the host contains `-pooler`, also append `&pgbouncer=true` so Prisma does not use prepared statements through the pooler.
11. Keep this string for Render’s `DATABASE_URL`. Do not commit it.

Optional, only if `prisma migrate deploy` later fails on the pooler: copy Neon’s **direct** (non-pooler) connection string and set it as Render env var `DIRECT_URL`. The start script uses `DIRECT_URL` for migrations when it is set, and keeps the pooled `DATABASE_URL` for the running app.

## 2. Create the Render web service

1. Open [https://dashboard.render.com](https://dashboard.render.com) and sign in.
2. Click **New** → **Blueprint** if you want Render to read `render.yaml`, or **New** → **Web Service** to enter the same values by hand.
3. Connect the GitHub account that owns `helterstraw/nativereel` if it is not already connected.
4. Choose the repository `helterstraw/nativereel`.
5. Confirm the branch is **main**.
6. Confirm these service settings. `render.yaml` already sets them:

| Setting | Value |
| --- | --- |
| Name | `nativereel` |
| Runtime | Node |
| Plan | Free |
| Region | Frankfurt |
| Branch | `main` |
| Build command | `npm install --include=dev && npm run build` |
| Start command | `npm start` |
| Health check path | `/health` |

7. Do **not** add a Render Postgres instance.

`npm start` generates the Prisma client, runs `prisma migrate deploy` against Postgres, then listens on `process.env.PORT` and `0.0.0.0`.

The free web service sleeps after inactivity. The first request after sleep can take about a minute while Render starts the process and the health check passes. `/health` does not query the database, so a cold start only waits for the process to boot and migrations to finish.

## 3. Set environment variables

In the Render service, open **Environment** and set:

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `HOST` | `0.0.0.0` |
| `NODE_VERSION` | `22.20.0` |
| `NPM_CONFIG_PRODUCTION` | `false` |
| `SHOPIFY_API_KEY` | Client ID from the Shopify Dev Dashboard app |
| `SHOPIFY_API_SECRET` | Client secret from that app |
| `SHOPIFY_APP_URL` | The Render origin, for example `https://nativereel.onrender.com` |
| `DATABASE_URL` | The Neon **pooled** connection string from step 1 |
| `SCOPES` | `read_products,write_products,read_files,write_files,write_app_proxy` |
| `SHOPIFY_BILLING_TEST` | `true` |

`SHOPIFY_BILLING_TEST=true` keeps Shopify charges in test mode. Development stores also always create test charges. Set it to `false` only when you are ready to bill live merchants.

You can leave the Shopify key, secret, and app URL empty for the first deploy. The service still starts, and `/` and `/health` show **Not configured**. Fill them before installing the app on `nativereel-test-1.myshopify.com`.

Click **Save** and then **Manual Deploy** → **Deploy latest commit** if the first deploy has not started.

## 4. Copy the public URL

1. Wait until the deploy status is **Live** and the health check is green.
2. Open the service URL. It is on the service page, for example `https://nativereel.onrender.com`.
3. Open `/health`. It should load. If Shopify secrets are still empty, it says **Not configured**.
4. Set `SHOPIFY_APP_URL` to that origin with no trailing slash, then redeploy if Render does not restart on its own.

## 5. Shopify Dev Dashboard

Organisation: Strawberry Productions  
Development store: `nativereel-test-1.myshopify.com`  
Developer: Strawberry Productions Ltd (United Kingdom)

In the Dev Dashboard app configuration, enter:

| Setting | Value |
| --- | --- |
| App URL | `APP_URL` |
| Allowed redirection URL | `APP_URL/auth/callback` |
| Allowed redirection URL | `APP_URL/auth/shopify/callback` |
| Allowed redirection URL | `APP_URL/api/auth/callback` |
| Privacy policy | `APP_URL/legal/privacy` |
| Terms | `APP_URL/legal/terms` |
| Support | `APP_URL/support` |
| Scopes | `read_products,write_products,read_files,write_files,write_app_proxy` |
| App proxy prefix | `apps` |
| App proxy subpath | `nativereel` |
| App proxy URL | `APP_URL/proxy` |
| Webhook API version | `2026-10` |
| `app/uninstalled` | `APP_URL/webhooks/app/uninstalled` |
| `app/scopes_update` | `APP_URL/webhooks/app/scopes_update` |
| `app_subscriptions/update` | `APP_URL/webhooks/app/subscriptions_update` |
| `customers/data_request` | `APP_URL/webhooks/customers/data_request` |
| `customers/redact` | `APP_URL/webhooks/customers/redact` |
| `shop/redact` | `APP_URL/webhooks/shop/redact` |

Storefront proxy path: `/apps/nativereel`.

Save the Shopify configuration, then install the app on the development store from the Dev Dashboard.
