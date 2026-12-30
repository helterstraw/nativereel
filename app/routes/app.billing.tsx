import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useActionData, useLoaderData } from "react-router";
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
  asPlanTier,
  assertPlanSelection,
  shouldCreateTestCharge,
  friendlyBillingError,
  isActivePaidStatus,
  planActionLabel,
  subscriptionCreateVariables,
} from "../lib/billing";
import { billingReturnUrl } from "../lib/app-url";
import type { PlanTier } from "../lib/types";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const url = new URL(request.url);
  return {
    settings: billing.settings,
    subscription: billing.subscription,
    testMode: shouldCreateTestCharge(billing.partnerDevelopment),
    plans: [PLANS.STARTER, PLANS.PRO],
    declined: url.searchParams.get("declined") === "1" || billing.settings.billingStatus === "DECLINED",
    approved: url.searchParams.get("approved") === "1",
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session, redirect } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const form = await request.formData();
  const intent = String(form.get("intent") || "");

  if (intent === "preview") {
    if (billing.subscription?.id) {
      const data = await adminGraphql<{
        appSubscriptionCancel: { userErrors: Array<{ message: string }> };
      }>(admin, APP_SUBSCRIPTION_CANCEL, { id: billing.subscription.id });
      if (data.appSubscriptionCancel.userErrors.length) {
        return {
          error: data.appSubscriptionCancel.userErrors[0].message,
          confirmationUrl: null,
        };
      }
    }
    await prisma.shopSettings.update({
      where: { shop: session.shop },
      data: {
        planTier: "FREE",
        billingStatus: billing.partnerDevelopment ? "DEV" : "NONE",
        previewMode: true,
        watermarkEnabled: true,
        subscriptionId: null,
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
    await prisma.shopSettings.update({
      where: { shop: session.shop },
      data: {
        planTier: "FREE",
        billingStatus: "CANCELLED",
        previewMode: billing.partnerDevelopment,
        watermarkEnabled: true,
        subscriptionId: null,
      },
    });
    await syncBillingFromShopify(admin, session.shop);
    return { confirmationUrl: null, error: null };
  }

  const plan = assertPlanSelection(String(form.get("plan") || ""));
  if (plan === "FREE") {
    return { error: "Choose Starter or Pro to continue.", confirmationUrl: null };
  }

  const currentPlan = asPlanTier(billing.settings.planTier);
  const changingPlan = Boolean(billing.subscription?.id) && currentPlan !== plan;
  if (billing.subscription?.id && currentPlan === plan) {
    return { error: null, confirmationUrl: null };
  }

  const variables = subscriptionCreateVariables({
    plan,
    returnUrl: billingReturnUrl(request, session.shop),
    test: shouldCreateTestCharge(billing.partnerDevelopment),
    changingPlan,
  });

  let data: {
    appSubscriptionCreate: {
      confirmationUrl: string | null;
      userErrors: Array<{ message: string }>;
    };
  };
  try {
    data = await adminGraphql(admin, APP_SUBSCRIPTION_CREATE, variables);
  } catch (error) {
    return {
      error: friendlyBillingError(
        error instanceof Error ? error.message : "Billing request failed.",
      ),
      confirmationUrl: null,
    };
  }

  if (data.appSubscriptionCreate.userErrors.length) {
    return {
      error: friendlyBillingError(data.appSubscriptionCreate.userErrors[0].message),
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
    // Embedded apps must leave the iframe. authenticate.admin's redirect with
    // target _top asks App Bridge to open Shopify's charge approval screen.
    return redirect(data.appSubscriptionCreate.confirmationUrl, {
      target: "_top",
    });
  }

  return {
    confirmationUrl: null,
    error: "Shopify did not return a confirmation URL.",
  };
};

export default function BillingPage() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const currentPlan = asPlanTier(data.settings.planTier);
  const hasActiveSubscription = Boolean(data.subscription) && isActivePaidStatus(data.settings.billingStatus);
  const actionError =
    actionData && "error" in actionData ? actionData.error : null;

  return (
    <s-page heading="Billing">
      {actionError ? (
        <s-banner tone={actionError.includes("free preview") ? "warning" : "critical"}>
          {actionError}
        </s-banner>
      ) : null}
      {data.declined ? (
        <s-banner tone="warning">
          The Shopify charge was declined or not completed. Choose a plan again
          below. You do not need to contact support to retry, upgrade, downgrade,
          or cancel.
        </s-banner>
      ) : null}
      {data.approved ? (
        <s-banner tone="success">Your NativeReel plan is active.</s-banner>
      ) : null}

      <s-section heading="Current plan">
        <s-paragraph>
          {data.settings.planTier} · {data.settings.billingStatus}
          {data.testMode ? " · test charges enabled" : ""}
        </s-paragraph>
        {data.subscription ? (
          <s-paragraph>
            Shopify subscription {data.subscription.name} is {data.subscription.status}.
            You can upgrade, downgrade, or cancel from this page.
          </s-paragraph>
        ) : (
          <s-paragraph>
            No active Shopify subscription. Start a trial, or stay in free preview
            mode on a development store.
          </s-paragraph>
        )}
      </s-section>

      <s-section heading="Plans">
        <s-stack gap="base">
          {data.plans.map((plan) => {
            const label = planActionLabel({
              target: plan.id as Exclude<PlanTier, "FREE">,
              currentPlan,
              hasActiveSubscription,
            });
            const isCurrent = hasActiveSubscription && currentPlan === plan.id;
            return (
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
                <s-paragraph>
                  {hasActiveSubscription
                    ? "Plan changes are billed by Shopify and take effect immediately."
                    : `Includes a ${plan.trialDays}-day free trial.`}
                </s-paragraph>
                {isCurrent ? (
                  <s-badge tone="success">Current plan</s-badge>
                ) : (
                  <Form method="post">
                    <input type="hidden" name="plan" value={plan.id} />
                    <s-button type="submit" variant="primary">
                      {label}
                    </s-button>
                  </Form>
                )}
              </s-box>
            );
          })}
        </s-stack>
      </s-section>

      <s-section heading="Development preview">
        <s-paragraph>
          Preview mode keeps NativeReel usable on a development store with a
          storefront watermark. Choosing preview cancels an active test
          subscription if one exists.
        </s-paragraph>
        <Form method="post">
          <input type="hidden" name="intent" value="preview" />
          <s-button type="submit">Use free preview mode</s-button>
        </Form>
      </s-section>

      {data.subscription ? (
        <s-section heading="Cancel">
          <s-paragraph>
            Cancel here to stop the Shopify subscription. Uninstalling NativeReel
            also cancels billing automatically.
          </s-paragraph>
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
