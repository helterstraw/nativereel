# Shopify Dev Dashboard configuration

Organisation: Strawberry Productions (`258526074`)  
App: NativeReel (`467072155649`)  
Client ID: `496a79ed857b7aa92d8b48985af84f1c`  
Development store: `nativereel-test-1.myshopify.com`  
Developer: Strawberry Productions Ltd (United Kingdom)  
App URL: `https://nativereel-43l4.onrender.com`

The client secret is not stored in git.

## App URLs

| Setting | Value |
| --- | --- |
| App URL | `https://nativereel-43l4.onrender.com` |
| Allowed redirection URL | `https://nativereel-43l4.onrender.com/auth/callback` |
| Allowed redirection URL | `https://nativereel-43l4.onrender.com/auth/shopify/callback` |
| Allowed redirection URL | `https://nativereel-43l4.onrender.com/api/auth/callback` |
| Privacy policy | `https://nativereel-43l4.onrender.com/legal/privacy` |
| Terms | `https://nativereel-43l4.onrender.com/legal/terms` |
| Support | `https://nativereel-43l4.onrender.com/support` |
| Embedded | `true` |

## Access scopes

```
read_products,write_products,read_files,write_files,write_app_proxy
```

`write_app_proxy` is required to configure the app proxy.

## App proxy

| Setting | Value |
| --- | --- |
| Subpath prefix | `apps` |
| Subpath | `nativereel` |
| Proxy URL | `https://nativereel-43l4.onrender.com/proxy` |

Storefront path: `/apps/nativereel`  
Stats endpoint used after interaction: `https://nativereel-43l4.onrender.com/proxy/stats`

## Webhooks

API version: `2026-10`

| Topic | URL |
| --- | --- |
| `app/uninstalled` | `https://nativereel-43l4.onrender.com/webhooks/app/uninstalled` |
| `app/scopes_update` | `https://nativereel-43l4.onrender.com/webhooks/app/scopes_update` |
| `app_subscriptions/update` | `https://nativereel-43l4.onrender.com/webhooks/app/subscriptions_update` |
| `customers/data_request` | `https://nativereel-43l4.onrender.com/webhooks/customers/data_request` |
| `customers/redact` | `https://nativereel-43l4.onrender.com/webhooks/customers/redact` |
| `shop/redact` | `https://nativereel-43l4.onrender.com/webhooks/shop/redact` |

The dashboard version form may omit app proxy and compliance webhooks. Deploy those, and the theme app extension, with Shopify CLI. See `docs/shopify-deploy.md`.

## Secrets the host needs

- `SHOPIFY_API_KEY` — Client ID from the Dev Dashboard app
- `SHOPIFY_API_SECRET` — Client secret from the Dev Dashboard app
- `SHOPIFY_APP_URL` — `https://nativereel-43l4.onrender.com`
- `SCOPES` — the scope string above
- `DATABASE_URL` — the Neon pooled connection string

## Billing

Development stores use Shopify test charges. `SHOPIFY_BILLING_TEST` defaults to test mode unless it is explicitly set to `false`.
