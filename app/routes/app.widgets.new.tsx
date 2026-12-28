import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { redirect, useActionData, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { syncBillingFromShopify } from "../models/shop.server";
import {
  hydrateVideoProductCache,
  listShopVideos,
  listWidgets,
  saveWidget,
  searchCollections,
  searchProducts,
  syncShopMetafields,
} from "../models/widgets.server";
import { canUseFeature } from "../lib/billing";
import type { BillingStatus, PlanTier } from "../lib/types";
import { ReelForm, widgetInputFromForm } from "../components/ReelForm";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const [videos, products, collections] = await Promise.all([
    listShopVideos(admin),
    searchProducts(admin, ""),
    searchCollections(admin, ""),
  ]);
  return {
    videos,
    products,
    collections,
    allowMultiProduct: canUseFeature(
      billing.settings.planTier as PlanTier,
      billing.settings.billingStatus as BillingStatus,
      billing.settings.previewMode,
      "multiProductTagging",
    ),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const existing = await listWidgets(session.shop);
  const form = await request.formData();
  const result = await saveWidget({
    shop: session.shop,
    input: widgetInputFromForm(form),
    planTier: billing.settings.planTier as PlanTier,
    billingStatus: billing.settings.billingStatus as BillingStatus,
    previewMode: billing.settings.previewMode,
  });
  if (result.errors.length || !result.widget) {
    return { errors: result.errors };
  }
  await hydrateVideoProductCache(admin, result.widget.id);
  await syncShopMetafields(admin, session.shop, billing.shopId);
  const firstPublish = existing.length === 0 ? "?firstPublish=1" : "";
  return redirect(`/app/widgets/${result.widget.id}${firstPublish}`);
};

export default function NewWidget() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <s-page heading="Create reel">
      <ReelForm
        videos={data.videos}
        products={data.products}
        collections={data.collections}
        errors={actionData?.errors}
        allowMultiProduct={data.allowMultiProduct}
        submitLabel="Save reel to Shopify metafields"
      />
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
