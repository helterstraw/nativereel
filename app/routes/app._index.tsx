import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { syncBillingFromShopify } from "../models/shop.server";
import { listShopVideos, listWidgets } from "../models/widgets.server";
import { aggregateShopStats } from "../models/stats.server";
import { themeEditorDeepLink } from "../lib/theme-links";
import { PLANS, planChecklistLabel, planChecklistStatus } from "../lib/billing";
import type { PlanTier } from "../lib/types";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const [widgets, videos, stats] = await Promise.all([
    listWidgets(session.shop),
    listShopVideos(admin).catch(() => []),
    aggregateShopStats(session.shop),
  ]);

  const apiKey = process.env.SHOPIFY_API_KEY || "";
  const plan = PLANS[(billing.settings.planTier as PlanTier) || "FREE"];

  return {
    shop: session.shop,
    settings: billing.settings,
    hasSubscription: Boolean(billing.subscription),
    planName: plan.name,
    widgetCount: widgets.length,
    videoCount: videos.length,
    stats,
    productBlockLink: themeEditorDeepLink({
      shop: session.shop,
      apiKey,
      blockHandle: "nativereel-player",
      template: "product",
    }),
    bubbleEmbedLink: themeEditorDeepLink({
      shop: session.shop,
      apiKey,
      blockHandle: "nativereel-bubble",
      activateEmbed: true,
    }),
  };
};

export default function Dashboard() {
  const data = useLoaderData<typeof loader>();
  const planChecklist = planChecklistStatus({
    billingStatus: data.settings.billingStatus,
    previewMode: data.settings.previewMode,
    hasSubscription: data.hasSubscription,
  });
  const planReady =
    planChecklist === "done" || planChecklist === "free_preview";
  const hasVideo = data.videoCount > 0;
  const hasReel = data.widgetCount > 0;

  return (
    <s-page heading="NativeReel">
      <s-button slot="primary-action" href="/app/widgets/new">
        Create reel
      </s-button>

      <s-section heading="Status">
        <s-stack direction="inline" gap="base">
          <s-badge tone={planReady ? "success" : "warning"}>
            {planReady ? "Ready to publish" : "Setup needed"}
          </s-badge>
          <s-badge>{data.planName}</s-badge>
          <s-badge tone="info">{data.settings.billingStatus}</s-badge>
        </s-stack>
        <s-paragraph>
          Videos stay on Shopify Files. The storefront block reads metafields in
          Liquid, so product pages do not call the NativeReel servers on load.
        </s-paragraph>
      </s-section>

      <s-section heading="Setup checklist">
        <s-stack gap="base">
          <s-paragraph>
            {planChecklistLabel(planChecklist)}: Choose a plan or start the 14-day
            trial. <s-link href="/app/billing">Open billing</s-link>
          </s-paragraph>
          <s-paragraph>
            {hasVideo ? "Done" : "To do"}: Pick or upload a Shopify-hosted
            video. <s-link href="/app/library">Open video library</s-link>
          </s-paragraph>
          <s-paragraph>
            {hasReel ? "Done" : "To do"}: Create a shoppable reel.{" "}
            <s-link href="/app/widgets/new">Open reel builder</s-link>
          </s-paragraph>
          <s-paragraph>
            Enable the NativeReel block in the theme editor.{" "}
            <s-link href={data.productBlockLink} target="_blank">
              Add product reel block
            </s-link>
            {" · "}
            <s-link href={data.bubbleEmbedLink} target="_blank">
              Enable floating bubble
            </s-link>
          </s-paragraph>
        </s-stack>
      </s-section>

      <s-section heading="Performance counters">
        <s-paragraph>
          Aggregate, non-personal totals only. NativeReel never stores customer
          names, emails, or order details.
        </s-paragraph>
        <s-stack direction="inline" gap="base">
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-heading>Plays</s-heading>
            <s-text>{data.stats.plays}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-heading>Add to Cart clicks</s-heading>
            <s-text>{data.stats.addToCartClicks}</s-text>
          </s-box>
          <s-box padding="base" borderWidth="base" borderRadius="base">
            <s-heading>Impressions</s-heading>
            <s-text>{data.stats.impressions}</s-text>
          </s-box>
        </s-stack>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
