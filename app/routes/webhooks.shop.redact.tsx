import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { deleteShopData } from "../models/shop.server";
import { shopDomainFromPayload } from "../lib/compliance";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, topic, shop } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);
  const domain = shopDomainFromPayload(payload, shop);
  if (domain) {
    await deleteShopData(domain);
  }
  return new Response();
};
