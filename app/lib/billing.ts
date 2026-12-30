import type { BillingStatus, Feature, PlanTier } from "./types";

export const TRIAL_DAYS = 14;

export type PlanDefinition = {
  id: PlanTier;
  name: string;
  priceUsd: number;
  trialDays: number;
  description: string;
  features: Record<Feature, boolean>;
};

export const PLANS: Record<PlanTier, PlanDefinition> = {
  FREE: {
    id: "FREE",
    name: "NativeReel Preview",
    priceUsd: 0,
    trialDays: 0,
    description:
      "Development and preview mode with a storefront watermark. Use this on a development store before approving a paid plan.",
    features: {
      unlimitedVideos: true,
      watermarkFree: false,
      singleProductTag: true,
      multiProductTagging: false,
      clickAnalytics: false,
    },
  },
  STARTER: {
    id: "STARTER",
    name: "NativeReel Starter",
    priceUsd: 9,
    trialDays: TRIAL_DAYS,
    description:
      "Unlimited Shopify-hosted videos and views, zero watermarks, single-product Add to Cart tagging.",
    features: {
      unlimitedVideos: true,
      watermarkFree: true,
      singleProductTag: true,
      multiProductTagging: false,
      clickAnalytics: false,
    },
  },
  PRO: {
    id: "PRO",
    name: "NativeReel Pro",
    priceUsd: 19,
    trialDays: TRIAL_DAYS,
    description:
      "Everything in Starter, plus multi-product tagging and click analytics.",
    features: {
      unlimitedVideos: true,
      watermarkFree: true,
      singleProductTag: true,
      multiProductTagging: true,
      clickAnalytics: true,
    },
  },
};

const ACTIVE_STATUSES: BillingStatus[] = ["TRIAL", "ACTIVE", "DEV"];

export function isPaidPlan(plan: PlanTier): boolean {
  return plan === "STARTER" || plan === "PRO";
}

export function isBillingActive(
  plan: PlanTier,
  status: BillingStatus,
  previewMode: boolean,
): boolean {
  if (previewMode || plan === "FREE" || status === "DEV") {
    return true;
  }
  return isPaidPlan(plan) && ACTIVE_STATUSES.includes(status);
}

export function canUseFeature(
  plan: PlanTier,
  status: BillingStatus,
  previewMode: boolean,
  feature: Feature,
): boolean {
  if (!isBillingActive(plan, status, previewMode)) {
    return false;
  }
  if (previewMode && plan === "FREE") {
    return PLANS.FREE.features[feature] || feature === "unlimitedVideos";
  }
  return PLANS[plan].features[feature];
}

export function watermarkForPlan(plan: PlanTier, previewMode: boolean): boolean {
  if (previewMode && plan === "FREE") {
    return true;
  }
  return !PLANS[plan].features.watermarkFree;
}

export function resolvePlanFromSubscriptionName(name: string | null | undefined): PlanTier {
  const normalised = (name || "").toLowerCase();
  if (normalised.includes("pro")) {
    return "PRO";
  }
  if (normalised.includes("starter") || normalised.includes("nativereel")) {
    return "STARTER";
  }
  return "FREE";
}

export function mapShopifySubscriptionStatus(
  status: string | null | undefined,
  trialDaysRemaining?: number | null,
): BillingStatus {
  switch ((status || "").toUpperCase()) {
    case "ACTIVE":
      return trialDaysRemaining && trialDaysRemaining > 0 ? "TRIAL" : "ACTIVE";
    case "PENDING":
      return "PENDING";
    case "FROZEN":
      return "FROZEN";
    case "CANCELLED":
    case "CANCELED":
      return "CANCELLED";
    case "DECLINED":
      return "DECLINED";
    case "EXPIRED":
      return "EXPIRED";
    default:
      return "NONE";
  }
}

export function billingTestFlag(env: NodeJS.ProcessEnv = process.env): boolean {
  // Default to Shopify test charges unless live billing is explicitly enabled.
  return String(env.SHOPIFY_BILLING_TEST ?? "true").toLowerCase() !== "false";
}

export function shouldCreateTestCharge(
  partnerDevelopment: boolean,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return partnerDevelopment || billingTestFlag(env);
}

export function isPreviewShop(
  shop: string,
  partnerDevelopment: boolean,
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  if (partnerDevelopment) {
    return true;
  }
  const listed = (env.NATIVEREEL_PREVIEW_SHOPS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return listed.includes(shop.toLowerCase());
}

export function subscriptionCreateVariables(options: {
  plan: Exclude<PlanTier, "FREE">;
  returnUrl: string;
  test: boolean;
  changingPlan?: boolean;
}) {
  const plan = PLANS[options.plan];
  return {
    name: plan.name,
    returnUrl: options.returnUrl,
    ...(options.changingPlan ? {} : { trialDays: plan.trialDays }),
    test: options.test,
    replacementBehavior: options.changingPlan
      ? ("APPLY_IMMEDIATELY" as const)
      : ("STANDARD" as const),
    lineItems: [
      {
        plan: {
          appRecurringPricingDetails: {
            price: {
              amount: plan.priceUsd,
              currencyCode: "USD",
            },
            interval: "EVERY_30_DAYS",
          },
        },
      },
    ],
  };
}

export function planActionLabel(options: {
  target: Exclude<PlanTier, "FREE">;
  currentPlan: PlanTier;
  hasActiveSubscription: boolean;
}): string {
  if (options.hasActiveSubscription && options.currentPlan === options.target) {
    return "Current plan";
  }
  if (options.hasActiveSubscription && options.currentPlan === "STARTER" && options.target === "PRO") {
    return "Upgrade to NativeReel Pro";
  }
  if (options.hasActiveSubscription && options.currentPlan === "PRO" && options.target === "STARTER") {
    return "Downgrade to NativeReel Starter";
  }
  return `Start ${PLANS[options.target].name} trial`;
}

export function isActivePaidStatus(status: string | null | undefined): boolean {
  return status === "ACTIVE" || status === "TRIAL" || status === "PENDING";
}

export type PlanChecklistStatus = "done" | "free_preview" | "todo";

export function planChecklistStatus(options: {
  billingStatus: string | null | undefined;
  previewMode: boolean;
  hasSubscription: boolean;
}): PlanChecklistStatus {
  const trialingOrActive =
    options.billingStatus === "ACTIVE" || options.billingStatus === "TRIAL";
  if (options.hasSubscription && trialingOrActive) {
    return "done";
  }
  if (options.previewMode || options.billingStatus === "DEV") {
    return "free_preview";
  }
  return "todo";
}

export function planChecklistLabel(status: PlanChecklistStatus): string {
  if (status === "done") {
    return "Done";
  }
  if (status === "free_preview") {
    return "Free preview";
  }
  return "To do";
}

export function assertPlanSelection(plan: string): PlanTier {
  if (plan === "STARTER" || plan === "PRO" || plan === "FREE") {
    return plan;
  }
  throw new Error("Unknown NativeReel plan");
}

export function asPlanTier(plan: string | null | undefined): PlanTier {
  if (plan === "STARTER" || plan === "PRO" || plan === "FREE") {
    return plan;
  }
  return "FREE";
}

export const BILLING_UNAVAILABLE_MESSAGE =
  "Shopify billing is unavailable until this app uses public distribution. NativeReel stays in free preview, so you can keep uploading videos and publishing reels.";

export function friendlyBillingError(message: string | null | undefined): string {
  const text = (message || "").trim();
  if (
    /public distribution/i.test(text) ||
    /cannot use the Billing API/i.test(text)
  ) {
    return BILLING_UNAVAILABLE_MESSAGE;
  }
  return text || "Shopify could not start the subscription. NativeReel stays in free preview.";
}

export function gatedFeatureMessage(feature: Feature): string {
  if (feature === "multiProductTagging" || feature === "clickAnalytics") {
    return "Upgrade to NativeReel Pro to use this feature.";
  }
  if (feature === "watermarkFree") {
    return "Start the Starter or Pro trial to remove the preview watermark.";
  }
  return "Choose a NativeReel plan to continue.";
}
