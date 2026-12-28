import type {
  AspectRatio,
  LayoutStyle,
  Placement,
  PlanTier,
  StorefrontPayload,
  StorefrontSettings,
  StorefrontVideo,
  StorefrontWidget,
  TaggedProduct,
} from "./types";
import {
  ASPECT_RATIOS,
  LAYOUT_STYLES,
  PLACEMENTS,
} from "./types";
import { watermarkForPlan } from "./billing";

export const METAFIELD_NAMESPACE = "$app:nativereel";
export const SHOP_WIDGETS_KEY = "widgets";
export const SHOP_SETTINGS_KEY = "settings";
export const RESOURCE_REEL_KEY = "reel";

export type WidgetRecord = {
  id: string;
  name: string;
  placement: string;
  layoutStyle: string;
  aspectRatio: string;
  autoplayMuted: boolean;
  productGid: string | null;
  collectionGid: string | null;
  enabled: boolean;
  videos: VideoRecord[];
};

export type VideoRecord = {
  id: string;
  shopifyFileGid: string;
  hlsUrl: string | null;
  mp4Url: string | null;
  posterUrl: string | null;
  durationMs: number | null;
  sortOrder: number;
  productGid: string | null;
  variantGid: string | null;
  productTitle: string | null;
  productHandle: string | null;
  variantTitle: string | null;
  priceAmount: string | null;
  currencyCode: string | null;
  extraProducts: string | null;
};

export type SettingsRecord = {
  planTier: string;
  previewMode: boolean;
  accentColor: string;
  bubblePosition: string;
  defaultAspectRatio: string;
  defaultAutoplayMuted: boolean;
};

export type WidgetInput = {
  name: string;
  placement: string;
  layoutStyle: string;
  aspectRatio: string;
  autoplayMuted: boolean;
  productGid?: string | null;
  collectionGid?: string | null;
  videos: Array<{
    shopifyFileGid: string;
    hlsUrl?: string | null;
    mp4Url?: string | null;
    posterUrl?: string | null;
    durationMs?: number | null;
    productGid?: string | null;
    variantGid?: string | null;
    extraProducts?: TaggedProduct[];
  }>;
};

const GID_PATTERN = /^gid:\/\/shopify\/[A-Za-z]+\/\d+$/;
const MAX_VIDEOS = 10;
const MIN_VIDEOS = 1;

export function isShopifyGid(value: string | null | undefined): boolean {
  return Boolean(value && GID_PATTERN.test(value));
}

export function aspectRatioCss(ratio: AspectRatio): string {
  switch (ratio) {
    case "RATIO_1_1":
      return "1 / 1";
    case "RATIO_16_9":
      return "16 / 9";
    default:
      return "9 / 16";
  }
}

export function parseExtraProducts(raw: string | null | undefined): TaggedProduct[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as TaggedProduct[];
    return Array.isArray(parsed) ? parsed.filter((item) => isShopifyGid(item.productGid)) : [];
  } catch {
    return [];
  }
}

export function taggedProductsForVideo(video: VideoRecord): TaggedProduct[] {
  const products: TaggedProduct[] = [];
  if (video.productGid && isShopifyGid(video.productGid)) {
    products.push({
      productGid: video.productGid,
      variantGid: video.variantGid,
      title: video.productTitle || "Product",
      handle: video.productHandle || "",
      variantTitle: video.variantTitle,
      priceAmount: video.priceAmount,
      currencyCode: video.currencyCode,
    });
  }
  for (const extra of parseExtraProducts(video.extraProducts)) {
    if (!products.some((item) => item.productGid === extra.productGid)) {
      products.push(extra);
    }
  }
  return products;
}

export function validateWidgetInput(
  input: WidgetInput,
  options: { allowMultiProduct: boolean },
): string[] {
  const errors: string[] = [];
  const name = input.name?.trim() || "";
  if (name.length < 2 || name.length > 80) {
    errors.push("Widget name must be between 2 and 80 characters.");
  }
  if (!PLACEMENTS.includes(input.placement as Placement)) {
    errors.push("Choose a valid placement.");
  }
  if (!LAYOUT_STYLES.includes(input.layoutStyle as LayoutStyle)) {
    errors.push("Choose a valid layout style.");
  }
  if (!ASPECT_RATIOS.includes(input.aspectRatio as AspectRatio)) {
    errors.push("Choose a valid aspect ratio.");
  }
  if (input.placement === "PRODUCT" && !isShopifyGid(input.productGid || "")) {
    errors.push("Product placement requires a Shopify product.");
  }
  if (input.placement === "COLLECTION" && !isShopifyGid(input.collectionGid || "")) {
    errors.push("Collection placement requires a Shopify collection.");
  }
  if (!Array.isArray(input.videos) || input.videos.length < MIN_VIDEOS) {
    errors.push("Attach at least one Shopify-hosted video.");
  }
  if (input.videos.length > MAX_VIDEOS) {
    errors.push("A reel can include at most 10 videos.");
  }
  input.videos.forEach((video, index) => {
    if (!isShopifyGid(video.shopifyFileGid)) {
      errors.push(`Video ${index + 1} is missing a Shopify file ID.`);
    }
    if (video.productGid && !isShopifyGid(video.productGid)) {
      errors.push(`Video ${index + 1} has an invalid product ID.`);
    }
    if (video.variantGid && !isShopifyGid(video.variantGid)) {
      errors.push(`Video ${index + 1} has an invalid variant ID.`);
    }
    const extraCount = video.extraProducts?.length || 0;
    if (extraCount > 0 && !options.allowMultiProduct) {
      errors.push("Multi-product tagging is available on NativeReel Pro.");
    }
    if (extraCount > 8) {
      errors.push(`Video ${index + 1} can tag at most 8 extra products.`);
    }
  });
  return errors;
}

export function serializeSettings(settings: SettingsRecord): StorefrontSettings {
  const planTier = (["FREE", "STARTER", "PRO"].includes(settings.planTier)
    ? settings.planTier
    : "FREE") as PlanTier;
  return {
    planTier,
    watermarkEnabled: watermarkForPlan(planTier, settings.previewMode),
    accentColor: settings.accentColor || "#111111",
    bubblePosition: settings.bubblePosition || "bottom-right",
    defaultAspectRatio: (ASPECT_RATIOS.includes(settings.defaultAspectRatio as AspectRatio)
      ? settings.defaultAspectRatio
      : "RATIO_9_16") as AspectRatio,
    defaultAutoplayMuted: settings.defaultAutoplayMuted,
    analyticsEnabled: planTier === "PRO",
  };
}

export function serializeVideo(video: VideoRecord): StorefrontVideo {
  return {
    id: video.id,
    fileGid: video.shopifyFileGid,
    hlsUrl: video.hlsUrl,
    mp4Url: video.mp4Url,
    posterUrl: video.posterUrl,
    durationMs: video.durationMs,
    sortOrder: video.sortOrder,
    products: taggedProductsForVideo(video),
  };
}

export function serializeWidget(widget: WidgetRecord): StorefrontWidget {
  return {
    id: widget.id,
    name: widget.name,
    placement: widget.placement as Placement,
    layoutStyle: widget.layoutStyle as LayoutStyle,
    aspectRatio: widget.aspectRatio as AspectRatio,
    autoplayMuted: widget.autoplayMuted,
    productGid: widget.productGid,
    collectionGid: widget.collectionGid,
    enabled: widget.enabled,
    videos: [...widget.videos]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(serializeVideo),
  };
}

export function serializeStorefrontPayload(
  settings: SettingsRecord,
  widgets: WidgetRecord[],
): StorefrontPayload {
  return {
    version: 1,
    settings: serializeSettings(settings),
    widgets: widgets.filter((widget) => widget.enabled).map(serializeWidget),
  };
}

export function serializeProductReel(
  settings: SettingsRecord,
  widgets: WidgetRecord[],
  productGid: string,
): StorefrontPayload {
  const matching = widgets.filter(
    (widget) =>
      widget.enabled &&
      widget.placement === "PRODUCT" &&
      widget.productGid === productGid,
  );
  return serializeStorefrontPayload(settings, matching);
}

export function serializeCollectionReel(
  settings: SettingsRecord,
  widgets: WidgetRecord[],
  collectionGid: string,
): StorefrontPayload {
  const matching = widgets.filter(
    (widget) =>
      widget.enabled &&
      widget.placement === "COLLECTION" &&
      widget.collectionGid === collectionGid,
  );
  return serializeStorefrontPayload(settings, matching);
}

export function metafieldJsonValue(payload: unknown): string {
  return JSON.stringify(payload);
}

export function parseStorefrontPayload(raw: string | null | undefined): StorefrontPayload | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as StorefrontPayload;
    if (parsed?.version !== 1 || !Array.isArray(parsed.widgets) || !parsed.settings) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
