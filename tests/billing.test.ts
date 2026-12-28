import { describe, expect, it } from "vitest";
import {
  PLANS,
  assertPlanSelection,
  billingTestFlag,
  canUseFeature,
  isBillingActive,
  mapShopifySubscriptionStatus,
  resolvePlanFromSubscriptionName,
  subscriptionCreateVariables,
  watermarkForPlan,
} from "../app/lib/billing";

describe("billing plan selection", () => {
  it("exposes Starter at $9 and Pro at $19 with 14-day trials", () => {
    expect(PLANS.STARTER.priceUsd).toBe(9);
    expect(PLANS.PRO.priceUsd).toBe(19);
    expect(PLANS.STARTER.trialDays).toBe(14);
    expect(PLANS.PRO.trialDays).toBe(14);
  });

  it("builds appSubscriptionCreate variables for a test trial", () => {
    const vars = subscriptionCreateVariables({
      plan: "STARTER",
      returnUrl: "https://example.com/app/billing/confirm",
      test: true,
    });
    expect(vars.name).toBe("NativeReel Starter");
    expect(vars.trialDays).toBe(14);
    expect(vars.test).toBe(true);
    expect(vars.lineItems[0].plan.appRecurringPricingDetails.price.amount).toBe(9);
  });

  it("maps subscription names back to plan tiers", () => {
    expect(resolvePlanFromSubscriptionName("NativeReel Pro")).toBe("PRO");
    expect(resolvePlanFromSubscriptionName("NativeReel Starter")).toBe("STARTER");
    expect(assertPlanSelection("PRO")).toBe("PRO");
  });
});

describe("subscription gating", () => {
  it("allows preview mode without a paid subscription", () => {
    expect(isBillingActive("FREE", "DEV", true)).toBe(true);
    expect(canUseFeature("FREE", "DEV", true, "unlimitedVideos")).toBe(true);
    expect(canUseFeature("FREE", "DEV", true, "watermarkFree")).toBe(false);
    expect(watermarkForPlan("FREE", true)).toBe(true);
  });

  it("gates Pro-only features", () => {
    expect(canUseFeature("STARTER", "ACTIVE", false, "multiProductTagging")).toBe(false);
    expect(canUseFeature("PRO", "TRIAL", false, "multiProductTagging")).toBe(true);
    expect(canUseFeature("PRO", "ACTIVE", false, "clickAnalytics")).toBe(true);
    expect(canUseFeature("STARTER", "CANCELLED", false, "unlimitedVideos")).toBe(false);
  });

  it("maps Shopify subscription statuses", () => {
    expect(mapShopifySubscriptionStatus("ACTIVE")).toBe("ACTIVE");
    expect(mapShopifySubscriptionStatus("CANCELLED")).toBe("CANCELLED");
    expect(mapShopifySubscriptionStatus("FROZEN")).toBe("FROZEN");
  });

  it("reads the SHOPIFY_BILLING_TEST flag", () => {
    expect(billingTestFlag({ SHOPIFY_BILLING_TEST: "true" })).toBe(true);
    expect(billingTestFlag({ SHOPIFY_BILLING_TEST: "false" })).toBe(false);
  });
});
