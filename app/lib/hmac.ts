import { createHmac, timingSafeEqual } from "node:crypto";

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

export function computeShopifyWebhookHmac(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
}

export function verifyShopifyWebhookHmac(
  rawBody: string,
  hmacHeader: string | null | undefined,
  secret: string,
): boolean {
  if (!hmacHeader || !secret) {
    return false;
  }
  const digest = computeShopifyWebhookHmac(rawBody, secret);
  return safeEqual(digest, hmacHeader);
}

export function computeAppProxySignature(
  query: Record<string, string | string[] | undefined>,
  secret: string,
): string {
  const message = Object.keys(query)
    .filter((key) => key !== "signature")
    .sort()
    .map((key) => {
      const value = query[key];
      const joined = Array.isArray(value) ? value.join(",") : (value ?? "");
      return `${key}=${joined}`;
    })
    .join("");
  return createHmac("sha256", secret).update(message).digest("hex");
}

export function verifyAppProxySignature(
  query: Record<string, string | string[] | undefined>,
  secret: string,
): boolean {
  const signature = query.signature;
  if (!signature || Array.isArray(signature) || !secret) {
    return false;
  }
  const digest = computeAppProxySignature(query, secret);
  return safeEqual(digest, signature);
}

export function queryFromUrl(url: URL): Record<string, string> {
  const query: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    query[key] = value;
  });
  return query;
}
