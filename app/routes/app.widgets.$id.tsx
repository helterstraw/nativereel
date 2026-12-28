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
  deleteWidget,
  getWidget,
  hydrateVideoProductCache,
  listShopVideos,
  saveWidget,
  searchCollections,
  searchProducts,
  syncShopMetafields,
} from "../models/widgets.server";
import { canUseFeature } from "../lib/billing";
import type { BillingStatus, PlanTier } from "../lib/types";
import { ReelForm, widgetInputFromForm } from "../components/ReelForm";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const widget = await getWidget(session.shop, params.id || "");
  if (!widget) {
    throw new Response("Reel not found", { status: 404 });
  }
  const billing = await syncBillingFromShopify(admin, session.shop);
  const [videos, products, collections] = await Promise.all([
    listShopVideos(admin),
    searchProducts(admin, ""),
    searchCollections(admin, ""),
  ]);
  return {
    widget,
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

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const form = await request.formData();
  if (form.get("intent") === "delete") {
    await deleteWidget(session.shop, params.id || "");
    await syncShopMetafields(admin, session.shop, billing.shopId);
    return redirect("/app/widgets");
  }
  const result = await saveWidget({
    shop: session.shop,
    widgetId: params.id,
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
  return redirect(`/app/widgets/${result.widget.id}`);
};

export default function EditWidget() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  return (
    <s-page heading={data.widget.name}>
      <ReelForm
        videos={data.videos}
        products={data.products}
        collections={data.collections}
        errors={actionData?.errors}
        allowMultiProduct={data.allowMultiProduct}
        submitLabel="Update reel"
        defaults={{
          name: data.widget.name,
          placement: data.widget.placement,
          layoutStyle: data.widget.layoutStyle,
          aspectRatio: data.widget.aspectRatio,
          autoplayMuted: data.widget.autoplayMuted,
          productGid: data.widget.productGid,
          collectionGid: data.widget.collectionGid,
          videos: data.widget.videos,
        }}
      />
      <form method="post">
        <input type="hidden" name="intent" value="delete" />
        <s-button type="submit" tone="critical">
          Delete reel
        </s-button>
      </form>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
