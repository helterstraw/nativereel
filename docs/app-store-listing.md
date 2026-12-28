# NativeReel — App Store listing draft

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

Development stores can preview NativeReel before approving a charge.

## SEO keywords

shoppable video, product video, Shopify video, UGC reel, product page video, add to cart video, Shopify CDN video

## App Review submission checklist

- [ ] App uses GraphQL Admin API only
- [ ] Mandatory compliance webhooks respond: `customers/data_request`, `customers/redact`, `shop/redact`
- [ ] `app/uninstalled` deletes shop sessions and NativeReel data
- [ ] Billing uses Shopify Billing API with a clear return URL
- [ ] Test charges succeed on a development store with `SHOPIFY_BILLING_TEST=true`
- [ ] Theme App Extension installs, renders, and is removed on uninstall
- [ ] Privacy policy, terms, and support URLs are public
- [ ] Screencast shows install, billing approval, video upload, reel publish, storefront Add to Cart, and uninstall
- [ ] Listing does not claim medical, income, or guaranteed conversion results
- [ ] Support email is monitored

## Screencast script (about 3 minutes)

1. **Install (20s).** From the development store, open NativeReel. Show the dashboard checklist and preview/trial status.
2. **Billing (20s).** Open Billing, start the Starter trial, approve the Shopify test charge, return to the app.
3. **Upload (30s).** Open Video library, upload an MP4, wait until status is READY, show the Shopify CDN poster.
4. **Build a reel (40s).** Create an inline product reel, attach the video, tag a product and variant, save. Mention metafields, not a storefront API.
5. **Theme editor (25s).** Use the deep link to add the Shoppable reel block on the product template. Save the theme.
6. **Storefront (30s).** Open the product page, play the reel, unmute, tap Add to Cart, open the cart drawer.
7. **Bubble (15s).** Enable the floating bubble embed and open it on the homepage.
8. **Uninstall (15s).** Uninstall NativeReel and refresh the product page to show the block is gone.

## Public URLs to supply at listing

Replace the host after first-launch deploy:

- Privacy: `https://YOUR_APP_HOST/legal/privacy`
- Terms: `https://YOUR_APP_HOST/legal/terms`
- Support: `https://YOUR_APP_HOST/support`
- FAQ / support email: value of `SUPPORT_EMAIL`
