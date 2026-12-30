import { describe, expect, it } from "vitest";
import {
  isShopifyConfigured,
  missingShopifyEnv,
} from "../app/lib/config";

describe("Shopify configuration", () => {
  it("lists missing Shopify secrets", () => {
    expect(missingShopifyEnv({})).toEqual([
      "SHOPIFY_API_KEY",
      "SHOPIFY_API_SECRET",
      "SHOPIFY_APP_URL",
    ]);
    expect(
      isShopifyConfigured({
        SHOPIFY_API_KEY: "key",
        SHOPIFY_API_SECRET: "secret",
        SHOPIFY_APP_URL: "https://nativereel.example",
      }),
    ).toBe(true);
  });

  it("rejects a localhost app URL on the published host", () => {
    expect(
      missingShopifyEnv({
        CURSOR_APP_ID: "app_123",
        SHOPIFY_API_KEY: "key",
        SHOPIFY_API_SECRET: "secret",
        SHOPIFY_APP_URL: "https://localhost",
      }),
    ).toEqual(["SHOPIFY_APP_URL"]);
  });

  it("rejects a localhost app URL on Render", () => {
    expect(
      missingShopifyEnv({
        RENDER: "true",
        SHOPIFY_API_KEY: "key",
        SHOPIFY_API_SECRET: "secret",
        SHOPIFY_APP_URL: "https://localhost",
      }),
    ).toEqual(["SHOPIFY_APP_URL"]);
  });
});
