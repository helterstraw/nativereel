const MAX_RETURN_URL_LENGTH = 255;

export function resolveRequestOrigin(request: Request): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();

  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }

  const origin = new URL(request.url).origin;
  if (!origin || origin === "null") {
    throw new Error("Unable to resolve the app origin for the billing return URL.");
  }
  return origin;
}

export function resolveAppOrigin(request: Request): string {
  const configured = String(process.env.SHOPIFY_APP_URL || "")
    .trim()
    .replace(/\/$/, "");
  if (configured && !/localhost|127\.0\.0\.1/i.test(configured)) {
    return configured;
  }
  return resolveRequestOrigin(request);
}

export function billingReturnUrl(
  request: Request,
  shop: string,
  apiKey: string = process.env.SHOPIFY_API_KEY || "",
): string {
  const shopName = shop.replace(/\.myshopify\.com$/i, "");
  const url =
    apiKey && shopName
      ? new URL(
          `https://admin.shopify.com/store/${shopName}/apps/${apiKey}/app/billing/confirm`,
        )
      : new URL("/app/billing/confirm", `${resolveAppOrigin(request)}/`);
  if (shop) {
    url.searchParams.set("shop", shop);
  }
  const href = url.toString();
  if (href.length > MAX_RETURN_URL_LENGTH) {
    throw new Error("Billing return URL exceeds Shopify's 255 character limit.");
  }
  return href;
}
