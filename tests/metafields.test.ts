import { describe, expect, it } from "vitest";
import {
  parseStorefrontPayload,
  serializeProductReel,
  serializeStorefrontPayload,
  validateWidgetInput,
} from "../app/lib/metafields";

const settings = {
  planTier: "STARTER",
  previewMode: false,
  accentColor: "#111111",
  bubblePosition: "bottom-right",
  defaultAspectRatio: "RATIO_9_16",
  defaultAutoplayMuted: true,
};

const widget = {
  id: "widget_123456",
  name: "Hero reel",
  placement: "PRODUCT",
  layoutStyle: "INLINE",
  aspectRatio: "RATIO_9_16",
  autoplayMuted: true,
  productGid: "gid://shopify/Product/11",
  collectionGid: null,
  enabled: true,
  videos: [
    {
      id: "video_1",
      shopifyFileGid: "gid://shopify/Video/99",
      hlsUrl: "https://cdn.shopify.com/video.m3u8",
      mp4Url: "https://cdn.shopify.com/video.mp4",
      posterUrl: "https://cdn.shopify.com/poster.jpg",
      durationMs: 12000,
      sortOrder: 0,
      productGid: "gid://shopify/Product/11",
      variantGid: "gid://shopify/ProductVariant/22",
      productTitle: "Linen Shirt",
      productHandle: "linen-shirt",
      variantTitle: "M",
      priceAmount: "48.00",
      currencyCode: "GBP",
      extraProducts: null,
    },
  ],
};

describe("metafield payload serialization", () => {
  it("serializes a storefront payload with Shopify CDN URLs and tagged products", () => {
    const payload = serializeStorefrontPayload(settings, [widget]);
    expect(payload.version).toBe(1);
    expect(payload.settings.watermarkEnabled).toBe(false);
    expect(payload.widgets).toHaveLength(1);
    expect(payload.widgets[0].videos[0].mp4Url).toContain("cdn.shopify.com");
    expect(payload.widgets[0].videos[0].products[0].variantGid).toBe(
      "gid://shopify/ProductVariant/22",
    );
  });

  it("filters product reels to the matching product GID", () => {
    const payload = serializeProductReel(settings, [widget], "gid://shopify/Product/11");
    expect(payload.widgets).toHaveLength(1);
    const other = serializeProductReel(settings, [widget], "gid://shopify/Product/12");
    expect(other.widgets).toHaveLength(0);
  });

  it("round-trips JSON stored in a metafield", () => {
    const payload = serializeStorefrontPayload(settings, [widget]);
    const parsed = parseStorefrontPayload(JSON.stringify(payload));
    expect(parsed?.widgets[0].name).toBe("Hero reel");
  });
});

describe("metafield payload validation", () => {
  it("accepts a valid product reel", () => {
    const errors = validateWidgetInput(
      {
        name: "Hero reel",
        placement: "PRODUCT",
        layoutStyle: "INLINE",
        aspectRatio: "RATIO_9_16",
        autoplayMuted: true,
        productGid: "gid://shopify/Product/11",
        videos: [{ shopifyFileGid: "gid://shopify/Video/99" }],
      },
      { allowMultiProduct: false },
    );
    expect(errors).toEqual([]);
  });

  it("rejects missing videos, bad GIDs, and Starter multi-product tags", () => {
    const errors = validateWidgetInput(
      {
        name: "A",
        placement: "PRODUCT",
        layoutStyle: "INLINE",
        aspectRatio: "RATIO_9_16",
        autoplayMuted: true,
        videos: [
          {
            shopifyFileGid: "not-a-gid",
            extraProducts: [
              {
                productGid: "gid://shopify/Product/33",
                variantGid: null,
                title: "Hat",
                handle: "hat",
                variantTitle: null,
                priceAmount: null,
                currencyCode: null,
              },
            ],
          },
        ],
      },
      { allowMultiProduct: false },
    );
    expect(errors.length).toBeGreaterThan(2);
    expect(errors.join(" ")).toMatch(/Multi-product tagging/);
  });
});
