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
  return redirect("/app/billing");
};

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
