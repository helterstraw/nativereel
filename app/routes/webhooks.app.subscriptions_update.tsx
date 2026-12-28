import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import {
  mapShopifySubscriptionStatus,
  resolvePlanFromSubscriptionName,
  watermarkForPlan,
} from "../lib/billing";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, payload, topic } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);

  const subscription = (payload as {
    app_subscription?: {
      admin_graphql_api_id?: string;
      name?: string;
      status?: string;
    };
  }).app_subscription;

  if (subscription) {
    const planTier = resolvePlanFromSubscriptionName(subscription.name);
    const billingStatus = mapShopifySubscriptionStatus(subscription.status);
    const active = billingStatus === "ACTIVE" || billingStatus === "TRIAL";
    await prisma.shopSettings.upsert({
      where: { shop },
      create: {
        shop,
        planTier: active ? planTier : "FREE",
        billingStatus,
        subscriptionId: subscription.admin_graphql_api_id || null,
        previewMode: !active,
        watermarkEnabled: watermarkForPlan(active ? planTier : "FREE", !active),
      },
      update: {
        planTier: active ? planTier : "FREE",
        billingStatus,
        subscriptionId: subscription.admin_graphql_api_id || null,
        previewMode: !active,
        watermarkEnabled: watermarkForPlan(active ? planTier : "FREE", !active),
      },
    });
  }

  return new Response();
};
