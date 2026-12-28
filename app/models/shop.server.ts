import prisma from "../db.server";
import {
  billingTestFlag,
  asPlanTier,
  isPreviewShop,
  mapShopifySubscriptionStatus,
  resolvePlanFromSubscriptionName,
  watermarkForPlan,
} from "../lib/billing";
import { adminGraphql, SHOP_CONTEXT_QUERY } from "../lib/graphql.server";
import type { BillingStatus, PlanTier } from "../lib/types";

type AdminClient = {
  graphql: (
    query: string,
    options?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

type ShopContext = {
  shop: {
    id: string;
    myshopifyDomain: string;
    plan: { partnerDevelopment: boolean };
  };
  currentAppInstallation: {
    id: string;
    activeSubscriptions: Array<{
      id: string;
      name: string;
      status: string;
      test: boolean;
      trialDays: number | null;
      currentPeriodEnd: string | null;
    }>;
  };
};

export async function getOrCreateShopSettings(shop: string) {
  return prisma.shopSettings.upsert({
    where: { shop },
    update: {},
    create: { shop },
  });
}

export async function syncBillingFromShopify(admin: AdminClient, shop: string) {
  const settings = await getOrCreateShopSettings(shop);
  const data = await adminGraphql<ShopContext>(admin, SHOP_CONTEXT_QUERY);
  const preview = isPreviewShop(shop, data.shop.plan.partnerDevelopment);
  const subscription = data.currentAppInstallation.activeSubscriptions[0];

  let planTier: PlanTier = "FREE";
  let billingStatus: BillingStatus = preview ? "DEV" : "NONE";
  let subscriptionId: string | null = null;
  let trialEndsAt: Date | null = settings.trialEndsAt;

  if (subscription) {
    planTier = resolvePlanFromSubscriptionName(subscription.name);
    billingStatus = mapShopifySubscriptionStatus(subscription.status);
    subscriptionId = subscription.id;
    if (subscription.currentPeriodEnd && billingStatus === "TRIAL") {
      trialEndsAt = new Date(subscription.currentPeriodEnd);
    }
    if (subscription.test && billingTestFlag()) {
      billingStatus = billingStatus === "NONE" ? "ACTIVE" : billingStatus;
    }
  } else if (preview) {
    planTier = asPlanTier(settings.planTier);
    billingStatus = "DEV";
  } else if (settings.billingStatus === "PENDING") {
    billingStatus = "DECLINED";
    planTier = "FREE";
  }

  const previewMode = preview && !subscription;
  const updated = await prisma.shopSettings.update({
    where: { shop },
    data: {
      planTier: subscription ? planTier : previewMode ? asPlanTier(settings.planTier) : "FREE",
      billingStatus: subscription
        ? billingStatus
        : previewMode
          ? "DEV"
          : settings.billingStatus === "PENDING"
            ? "DECLINED"
            : billingStatus,
      subscriptionId,
      trialEndsAt,
      previewMode,
      watermarkEnabled: watermarkForPlan(
        subscription ? planTier : previewMode ? asPlanTier(settings.planTier) : "FREE",
        previewMode,
      ),
    },
  });

  return {
    settings: updated,
    shopId: data.shop.id,
    installationId: data.currentAppInstallation.id,
    partnerDevelopment: data.shop.plan.partnerDevelopment,
    subscription: subscription || null,
  };
}

export async function deleteShopData(shop: string) {
  await prisma.reelStat.deleteMany({ where: { shop } });
  await prisma.reelVideo.deleteMany({
    where: { widget: { shop } },
  });
  await prisma.reelWidget.deleteMany({ where: { shop } });
  await prisma.shopSettings.deleteMany({ where: { shop } });
  await prisma.session.deleteMany({ where: { shop } });
}
