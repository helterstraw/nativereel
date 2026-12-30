import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PLANS,
  assertPlanSelection,
  billingTestFlag,
  shouldCreateTestCharge,
  canUseFeature,
  isBillingActive,
  mapShopifySubscriptionStatus,
  resolvePlanFromSubscriptionName,
  planActionLabel,
  planChecklistLabel,
  planChecklistStatus,
  friendlyBillingError,
  BILLING_UNAVAILABLE_MESSAGE,
  subscriptionCreateVariables,
  watermarkForPlan,
} from "../app/lib/billing";
import { billingReturnUrl, resolveRequestOrigin } from "../app/lib/app-url";
import { shouldRequestReview } from "../app/lib/review";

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

  it("reads the SHOPIFY_BILLING_TEST flag and defaults to test charges", () => {
    expect(billingTestFlag({ SHOPIFY_BILLING_TEST: "true" })).toBe(true);
    expect(billingTestFlag({ SHOPIFY_BILLING_TEST: "false" })).toBe(false);
    expect(billingTestFlag({})).toBe(true);
  });

  it("uses test charges for development stores even if live billing is enabled", () => {
    expect(
      shouldCreateTestCharge(true, { SHOPIFY_BILLING_TEST: "false" }),
    ).toBe(true);
    expect(
      shouldCreateTestCharge(false, { SHOPIFY_BILLING_TEST: "false" }),
    ).toBe(false);
    expect(shouldCreateTestCharge(false, {})).toBe(true);
  });

  it("labels self-serve upgrade and downgrade actions", () => {
    expect(
      planActionLabel({
        target: "PRO",
        currentPlan: "STARTER",
        hasActiveSubscription: true,
      }),
    ).toBe("Upgrade to NativeReel Pro");
    expect(
      planActionLabel({
        target: "STARTER",
        currentPlan: "PRO",
        hasActiveSubscription: true,
      }),
    ).toBe("Downgrade to NativeReel Starter");
  });

  it("omits a second trial when changing an existing plan", () => {
    const vars = subscriptionCreateVariables({
      plan: "PRO",
      returnUrl: "https://app.example/app/billing/confirm?shop=demo.myshopify.com",
      test: true,
      changingPlan: true,
    });
    expect("trialDays" in vars).toBe(false);
    expect(vars.replacementBehavior).toBe("APPLY_IMMEDIATELY");
  });

  it("creates test trials for both Starter and Pro", () => {
    for (const plan of ["STARTER", "PRO"] as const) {
      const vars = subscriptionCreateVariables({
        plan,
        returnUrl:
          "https://admin.shopify.com/store/demo/apps/key/app/billing/confirm?shop=demo.myshopify.com",
        test: shouldCreateTestCharge(true, { SHOPIFY_BILLING_TEST: "false" }),
      });
      expect(vars.name).toBe(PLANS[plan].name);
      expect(vars.trialDays).toBe(14);
      expect(vars.test).toBe(true);
    }
    expect(
      shouldCreateTestCharge(false, { SHOPIFY_BILLING_TEST: "true" }),
    ).toBe(true);
  });
});

describe("setup checklist plan step", () => {
  it("marks the plan step done only for an active or trialing subscription", () => {
    expect(
      planChecklistStatus({
        billingStatus: "TRIAL",
        previewMode: false,
        hasSubscription: true,
      }),
    ).toBe("done");
    expect(
      planChecklistStatus({
        billingStatus: "ACTIVE",
        previewMode: false,
        hasSubscription: true,
      }),
    ).toBe("done");
    expect(
      planChecklistLabel(
        planChecklistStatus({
          billingStatus: "ACTIVE",
          previewMode: false,
          hasSubscription: true,
        }),
      ),
    ).toBe("Done");
  });

  it("shows free preview instead of done when a development store has no subscription", () => {
    const status = planChecklistStatus({
      billingStatus: "DEV",
      previewMode: true,
      hasSubscription: false,
    });
    expect(status).toBe("free_preview");
    expect(planChecklistLabel(status)).toBe("Free preview");
    expect(status).not.toBe("done");
  });

  it("does not treat a pending charge as an active plan", () => {
    expect(
      planChecklistStatus({
        billingStatus: "PENDING",
        previewMode: false,
        hasSubscription: true,
      }),
    ).toBe("todo");
  });
});

describe("billing unavailable message", () => {
  it("explains the public distribution Billing API error and keeps preview usable", () => {
    expect(
      friendlyBillingError(
        "Apps without a public distribution cannot use the Billing API",
      ),
    ).toBe(BILLING_UNAVAILABLE_MESSAGE);
    expect(BILLING_UNAVAILABLE_MESSAGE).toMatch(/free preview/);
    expect(friendlyBillingError("Card declined")).toBe("Card declined");
  });
});

describe("embedded billing redirect", () => {
  it("returns Shopify's confirmation URL through the admin redirect helper", () => {
    const source = readFileSync(
      path.resolve(__dirname, "../app/routes/app.billing.tsx"),
      "utf8",
    );
    expect(source).toContain("authenticate.admin(request)");
    expect(source).toContain('target: "_top"');
    expect(source).toContain("confirmationUrl");
    expect(source).not.toContain('from "react-router";\nimport { Form, redirect');
    expect(source).toContain("useActionData");
  });
});

describe("billing return URLs", () => {
  it("derives the return URL from the current request host and shop", () => {
    const request = new Request("https://nativereel.example/app/billing", {
      headers: {
        "x-forwarded-host": "nativereel.example",
        "x-forwarded-proto": "https",
      },
    });
    expect(resolveRequestOrigin(request)).toBe("https://nativereel.example");
    expect(billingReturnUrl(request, "demo.myshopify.com", "")).toBe(
      "https://nativereel.example/app/billing/confirm?shop=demo.myshopify.com",
    );
    expect(
      billingReturnUrl(request, "demo.myshopify.com", "test-api-key"),
    ).toBe(
      "https://admin.shopify.com/store/demo/apps/test-api-key/app/billing/confirm?shop=demo.myshopify.com",
    );
  });
});

describe("review prompt gating", () => {
  it("requests a review only after the first publish and only once", () => {
    expect(
      shouldRequestReview({ firstPublish: true, reviewPromptedAt: null }),
    ).toBe(true);
    expect(
      shouldRequestReview({
        firstPublish: true,
        reviewPromptedAt: new Date(),
      }),
    ).toBe(false);
    expect(
      shouldRequestReview({ firstPublish: false, reviewPromptedAt: null }),
    ).toBe(false);
  });
});
