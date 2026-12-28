export const PLAN_TIERS = ["FREE", "STARTER", "PRO"] as const;
export type PlanTier = (typeof PLAN_TIERS)[number];

export const BILLING_STATUSES = [
  "NONE",
  "PENDING",
  "TRIAL",
  "ACTIVE",
  "CANCELLED",
  "FROZEN",
  "DECLINED",
  "EXPIRED",
  "DEV",
] as const;
export type BillingStatus = (typeof BILLING_STATUSES)[number];

export const PLACEMENTS = ["PRODUCT", "COLLECTION", "GLOBAL", "HOMEPAGE"] as const;
export type Placement = (typeof PLACEMENTS)[number];

export const LAYOUT_STYLES = ["INLINE", "BUBBLE", "CAROUSEL"] as const;
export type LayoutStyle = (typeof LAYOUT_STYLES)[number];

export const ASPECT_RATIOS = ["RATIO_9_16", "RATIO_1_1", "RATIO_16_9"] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export const FEATURES = [
  "unlimitedVideos",
  "watermarkFree",
  "singleProductTag",
  "multiProductTagging",
  "clickAnalytics",
] as const;
export type Feature = (typeof FEATURES)[number];

export type TaggedProduct = {
  productGid: string;
  variantGid: string | null;
  title: string;
  handle: string;
  variantTitle: string | null;
  priceAmount: string | null;
  currencyCode: string | null;
};

export type StorefrontVideo = {
  id: string;
  fileGid: string;
  hlsUrl: string | null;
  mp4Url: string | null;
  posterUrl: string | null;
  durationMs: number | null;
  sortOrder: number;
  products: TaggedProduct[];
};

export type StorefrontWidget = {
  id: string;
  name: string;
  placement: Placement;
  layoutStyle: LayoutStyle;
  aspectRatio: AspectRatio;
  autoplayMuted: boolean;
  productGid: string | null;
  collectionGid: string | null;
  enabled: boolean;
  videos: StorefrontVideo[];
};

export type StorefrontSettings = {
  planTier: PlanTier;
  watermarkEnabled: boolean;
  accentColor: string;
  bubblePosition: string;
  defaultAspectRatio: AspectRatio;
  defaultAutoplayMuted: boolean;
  analyticsEnabled: boolean;
};

export type StorefrontPayload = {
  version: 1;
  settings: StorefrontSettings;
  widgets: StorefrontWidget[];
};
