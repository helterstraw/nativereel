# NativeReel — App Store listing draft

Developer: Strawberry Productions Ltd (United Kingdom)

## Listing title

NativeReel: Shoppable Product Videos

## Tagline

Shopify-hosted shoppable videos. Flat monthly price. No view caps.

## Short description

Turn Shopify-hosted product videos into shoppable reels, floating bubbles, and homepage carousels. NativeReel stores video on Shopify Files, renders from theme metafields, and uninstalls cleanly with Online Store 2.0.

## Full description

NativeReel is a shoppable video app built for Shopify storefront performance.

Upload MP4 or MOV files straight into Shopify Files. Shopify transcodes them to HLS/MP4 on its own CDN. NativeReel never proxies video bytes, so there is no third-party video bandwidth bill and no view cap.

On the product page, homepage, or as a floating bubble, shoppers can watch a reel and add the tagged product to the cart with Shopify’s native Ajax Cart.

The Theme App Extension reads reel configuration from app-owned metafields in Liquid. Page load does not depend on a NativeReel API call. When you uninstall the app, the OS 2.0 blocks leave with it.

### Features

- Shopify Files upload and library picker for existing videos
- Inline product page reel, floating shoppable bubble, homepage carousel
- 1–10 Shopify-hosted videos per reel
- Product and variant tagging with Add to Cart
- Muted autoplay, 9:16 / 1:1 / 16:9 aspect ratios
- Starter: unlimited videos and views, no watermark
- Pro: multi-product tagging and click analytics
- Aggregate play and Add to Cart counters with no customer PII
- 14-day free trial on paid plans

### Pricing copy

- **Starter — $9 / month.** 14-day free trial. Unlimited Shopify-hosted videos and views. No watermarks. Single-product Add to Cart tagging.
- **Pro — $19 / month.** 14-day free trial. Everything in Starter, plus multi-product tagging and click analytics.

VAT treatment for UK merchants is pending confirmation. Do not add a VAT rate or tax-inclusive price until that is confirmed.

Development stores can preview NativeReel before approving a charge. Billing uses Shopify test charges on development stores.

## SEO keywords

shoppable video, product video, Shopify video, UGC reel, product page video, add to cart video, Shopify CDN video

## App Review submission checklist

- [ ] App uses GraphQL Admin API only
- [ ] Mandatory compliance webhooks respond: `customers/data_request`, `customers/redact`, `shop/redact`
- [ ] `app/uninstalled` deletes shop sessions and NativeReel data
- [ ] Billing uses Shopify Billing API with a clear return URL
- [ ] Merchant can upgrade, downgrade, cancel, and retry a declined charge without contacting support
- [ ] Uninstall + reinstall works; billing is cancelled and shop data is cleared
- [ ] Test charges succeed on a development store with `SHOPIFY_BILLING_TEST=true`
- [ ] Theme App Extension installs, renders, and is removed on uninstall
- [ ] Privacy policy, terms, and support URLs are public
- [ ] Screencast shows install, billing approval, video upload, reel publish, storefront Add to Cart, and uninstall
- [ ] Listing does not claim medical, income, or guaranteed conversion results
- [ ] Support email is monitored
- [ ] `future.expiringOfflineAccessTokens` is enabled and Session stores refresh tokens (required 1 January 2027)
- [ ] Dev Dashboard IP allowlist is created, tested, and **Enforced** before submission (required 15 January 2027)
- [ ] `[network_access] allowed_sources = []` is deployed with the theme app extension

## IP allowlist setup (Fly.io / Render)

Complete this only after the first approved production deploy. Full steps are in `README.md`.

1. In the Shopify Dev Dashboard, open the app → **Settings** → **IP allowlist** → **Create policy**.
2. Choose **Allow some external requests**.
3. **Fly.io:** prefer static egress IPs from `fly ips allocate-egress --app nativereel -r lhr` (paid, currently $3.60/month per IPv4). Add the allocated IPv4 and IPv6 addresses. If static egress is not used, allow Fly.io ASN **AS40509** and narrow it to the host country (`GB` for `lhr`). Do not use `fly ips allocate-v4`; that address is inbound only.
4. **Render:** open the service → **Connect** → **Outbound** and add the listed CIDR ranges for the service region (`frankfurt` in `render.yaml`). Dedicated Render outbound IPs are optional and paid.
5. Assign NativeReel to the policy, **Test policy**, then set **Enforcement** to **Enforced**.
6. Wait for **All changes applied**, then confirm unknown IPs get `403` and NativeReel’s own Admin API calls succeed.

Shopify public-app deadline: **15 January 2027**. Without an enforced allowlist, Shopify revokes API access, uninstalls the app, and removes it from the App Store.

## Screencast script (about 3 minutes)

1. **Install (20s).** From the development store, open NativeReel. Show the dashboard checklist and preview/trial status.
2. **Billing (20s).** Open Billing, start the Starter trial, approve the Shopify test charge, return to the app. Show upgrade to Pro, downgrade to Starter, and Cancel on the same page.
3. **Upload (30s).** Open Video library, upload an MP4, wait until status is READY, show the Shopify CDN poster.
4. **Build a reel (40s).** Create an inline product reel, attach the video, tag a product and variant, save. Mention metafields, not a storefront API.
5. **Theme editor (25s).** Use the deep link to add the Shoppable reel block on the product template. Save the theme.
6. **Storefront (30s).** Open the product page, play the reel, unmute, tap Add to Cart, open the cart drawer.
7. **Bubble (15s).** Enable the floating bubble embed and open it on the homepage.
8. **Uninstall (15s).** Uninstall NativeReel and refresh the product page to show the block is gone.

## Public URLs to supply at listing

Replace `APP_URL` with the published HTTPS origin:

- Privacy: `APP_URL/legal/privacy`
- Terms: `APP_URL/legal/terms`
- Support: `APP_URL/support`
- FAQ / support email: value of `SUPPORT_EMAIL`
- Developer: Strawberry Productions Ltd, United Kingdom
