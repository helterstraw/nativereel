import { describe, expect, it } from "vitest";
import {
  computeAppProxySignature,
  computeShopifyWebhookHmac,
  verifyAppProxySignature,
  verifyShopifyWebhookHmac,
} from "../app/lib/hmac";
import {
  handleCustomerDataRequest,
  handleCustomerRedact,
  shopDomainFromPayload,
} from "../app/lib/compliance";

describe("webhook HMAC verification", () => {
  const secret = "hush";
  const body = JSON.stringify({ shop_domain: "demo.myshopify.com" });

  it("accepts a valid Shopify HMAC header", () => {
    const hmac = computeShopifyWebhookHmac(body, secret);
    expect(verifyShopifyWebhookHmac(body, hmac, secret)).toBe(true);
  });

  it("rejects a tampered body or missing header", () => {
    const hmac = computeShopifyWebhookHmac(body, secret);
    expect(verifyShopifyWebhookHmac(body + "x", hmac, secret)).toBe(false);
    expect(verifyShopifyWebhookHmac(body, null, secret)).toBe(false);
    expect(verifyShopifyWebhookHmac(body, hmac, "other")).toBe(false);
  });
});

describe("app proxy signature", () => {
  it("verifies a signed storefront proxy query", () => {
    const secret = "proxy-secret";
    const query = {
      shop: "demo.myshopify.com",
      timestamp: "1710000000",
      widgetId: "widget_123456",
      event: "play",
    };
    const signature = computeAppProxySignature(query, secret);
    expect(verifyAppProxySignature({ ...query, signature }, secret)).toBe(true);
    expect(verifyAppProxySignature({ ...query, signature: "00" }, secret)).toBe(false);
  });
});

describe("compliance handlers", () => {
  it("acknowledges customer data requests without returning PII", () => {
    const result = handleCustomerDataRequest({
      shop_domain: "demo.myshopify.com",
      customer: { id: 1, email: "shopper@example.com" },
    });
    expect(result.storedCustomerData).toBe(false);
    expect(result.acknowledged).toBe(true);
  });

  it("acknowledges customer redaction and shop domain extraction", () => {
    const result = handleCustomerRedact({
      shop_domain: "demo.myshopify.com",
      customer: { id: 1 },
    });
    expect(result.storedCustomerData).toBe(false);
    expect(shopDomainFromPayload({ shop_domain: "demo.myshopify.com" })).toBe(
      "demo.myshopify.com",
    );
  });
});
