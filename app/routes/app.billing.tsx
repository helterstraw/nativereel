import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, redirect, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { syncBillingFromShopify } from "../models/shop.server";
import {
  APP_SUBSCRIPTION_CANCEL,
  APP_SUBSCRIPTION_CREATE,
  adminGraphql,
} from "../lib/graphql.server";
import {
  PLANS,
  assertPlanSelection,
  billingTestFlag,
  subscriptionCreateVariables,
} from "../lib/billing";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  return {
    settings: billing.settings,
    subscription: billing.subscription,
    testMode: billingTestFlag() || billing.partnerDevelopment,
    plans: [PLANS.STARTER, PLANS.PRO],
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const form = await request.formData();
  const intent = String(form.get("intent") || "");

  if (intent === "preview") {
    await prisma.shopSettings.update({
      where: { shop: session.shop },
      data: {
        planTier: "FREE",
        billingStatus: "DEV",
        previewMode: true,
        watermarkEnabled: true,
      },
    });
    return { confirmationUrl: null, error: null, preview: true };
  }

  if (intent === "cancel" && billing.subscription?.id) {
    const data = await adminGraphql<{
      appSubscriptionCancel: { userErrors: Array<{ message: string }> };
    }>(admin, APP_SUBSCRIPTION_CANCEL, { id: billing.subscription.id });
    if (data.appSubscriptionCancel.userErrors.length) {
      return {
        error: data.appSubscriptionCancel.userErrors[0].message,
        confirmationUrl: null,
      };
    }
    await syncBillingFromShopify(admin, session.shop);
    return { confirmationUrl: null, error: null };
  }

  const plan = assertPlanSelection(String(form.get("plan") || ""));
  if (plan === "FREE") {
    return { error: "Choose Starter or Pro to start a trial.", confirmationUrl: null };
  }

  const appUrl = process.env.SHOPIFY_APP_URL || "";
  const variables = subscriptionCreateVariables({
    plan,
    returnUrl: `${appUrl}/app/billing/confirm`,
    test: billingTestFlag() || billing.partnerDevelopment,
  });

  const data = await adminGraphql<{
    appSubscriptionCreate: {
      confirmationUrl: string | null;
      userErrors: Array<{ message: string }>;
    };
  }>(admin, APP_SUBSCRIPTION_CREATE, variables);

  if (data.appSubscriptionCreate.userErrors.length) {
    return {
      error: data.appSubscriptionCreate.userErrors[0].message,
      confirmationUrl: null,
    };
  }

  await prisma.shopSettings.update({
    where: { shop: session.shop },
    data: {
      planTier: plan,
      billingStatus: "PENDING",
      previewMode: false,
    },
  });

  if (data.appSubscriptionCreate.confirmationUrl) {
    return redirect(data.appSubscriptionCreate.confirmationUrl);
  }

  return {
    confirmationUrl: null,
    error: "Shopify did not return a confirmation URL.",
  };
};

export default function BillingPage() {
  const data = useLoaderData<typeof loader>();

  return (
    <s-page heading="Billing">
      <s-section heading="Current plan">
        <s-paragraph>
          {data.settings.planTier} · {data.settings.billingStatus}
          {data.testMode ? " · test charges enabled" : ""}
        </s-paragraph>
        {data.subscription ? (
          <s-paragraph>
            Shopify subscription {data.subscription.name} is {data.subscription.status}.
          </s-paragraph>
        ) : (
          <s-paragraph>
            No active Shopify subscription. Development stores can stay in free
            preview mode.
          </s-paragraph>
        )}
      </s-section>

      <s-section heading="Plans">
        <s-stack gap="base">
          {data.plans.map((plan) => (
            <s-box
              key={plan.id}
              padding="base"
              borderWidth="base"
              borderRadius="base"
            >
              <s-heading>
                {plan.name} — ${plan.priceUsd}/month
              </s-heading>
              <s-paragraph>{plan.description}</s-paragraph>
              <s-paragraph>Includes a {plan.trialDays}-day free trial.</s-paragraph>
              <Form method="post">
                <input type="hidden" name="plan" value={plan.id} />
                <s-button type="submit" variant="primary">
                  Start {plan.name} trial
                </s-button>
              </Form>
            </s-box>
          ))}
        </s-stack>
      </s-section>

      <s-section heading="Development preview">
        <s-paragraph>
          Preview mode keeps NativeReel usable on a development store with a
          storefront watermark and without a paid subscription.
        </s-paragraph>
        <Form method="post">
          <input type="hidden" name="intent" value="preview" />
          <s-button type="submit">Use free preview mode</s-button>
        </Form>
      </s-section>

      {data.subscription ? (
        <s-section heading="Cancel">
          <Form method="post">
            <input type="hidden" name="intent" value="cancel" />
            <s-button type="submit" tone="critical">
              Cancel subscription
            </s-button>
          </Form>
        </s-section>
      ) : null}
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
