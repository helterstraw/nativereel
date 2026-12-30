# Shopify Dev Dashboard configuration

Organisation: Strawberry Productions  
Development store: `nativereel-test-1.myshopify.com`  
Developer: Strawberry Productions Ltd (United Kingdom)

Replace `APP_URL` with the published HTTPS origin after Grok Build hosting is live. Do not include a trailing slash.

## App URLs

| Setting | Value |
| --- | --- |
| App URL | `APP_URL` |
| Allowed redirection URL | `APP_URL/auth/callback` |
| Allowed redirection URL | `APP_URL/auth/shopify/callback` |
| Allowed redirection URL | `APP_URL/api/auth/callback` |
| Privacy policy | `APP_URL/legal/privacy` |
| Terms | `APP_URL/legal/terms` |
| Support | `APP_URL/support` |

`shopify.app.toml` currently keeps localhost placeholders until the public URL is known. After the URL exists, set:

```toml
application_url = "APP_URL"

[auth]
redirect_urls = [
  "APP_URL/auth/callback",
  "APP_URL/auth/shopify/callback",
  "APP_URL/api/auth/callback"
]
```

## Access scopes

```
read_products,write_products,read_files,write_files
```

## App proxy

| Setting | Value |
| --- | --- |
| Subpath prefix | `apps` |
| Subpath | `nativereel` |
| Proxy URL | `APP_URL/proxy` |

Storefront path: `/apps/nativereel`  
Stats endpoint used after interaction: `APP_URL/proxy/stats`

## Webhooks

API version: `2026-10`

| Topic | URL |
| --- | --- |
| `app/uninstalled` | `APP_URL/webhooks/app/uninstalled` |
| `app/scopes_update` | `APP_URL/webhooks/app/scopes_update` |
| `app_subscriptions/update` | `APP_URL/webhooks/app/subscriptions_update` |
| `customers/data_request` | `APP_URL/webhooks/customers/data_request` |
| `customers/redact` | `APP_URL/webhooks/customers/redact` |
| `shop/redact` | `APP_URL/webhooks/shop/redact` |

## Secrets the host needs

- `SHOPIFY_API_KEY` — Client ID from the Dev Dashboard app
- `SHOPIFY_API_SECRET` — Client secret from the Dev Dashboard app
- `SHOPIFY_APP_URL` — the published HTTPS origin

`DATABASE_URL` is set by Grok Build Postgres. Do not paste it.

## Billing

Development stores use Shopify test charges. `SHOPIFY_BILLING_TEST` defaults to test mode unless it is explicitly set to `false`.
