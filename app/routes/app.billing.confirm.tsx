import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { redirect } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { syncBillingFromShopify } from "../models/shop.server";
import { syncShopMetafields } from "../models/widgets.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  await syncShopMetafields(admin, session.shop, billing.shopId);

  const url = new URL(request.url);
  const chargeId = url.searchParams.get("charge_id");
  if (!chargeId) {
    return redirect("/app/billing?declined=1");
  }
  return redirect("/app/billing?approved=1");
};

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
