import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { deleteShopData } from "../models/shop.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic } = await authenticate.webhook(request);
  console.log(`Received ${topic} webhook for ${shop}`);
  // Drop sessions, settings, reels, and stats so a later reinstall starts clean.
  // Shopify cancels the app subscription on uninstall.
  await deleteShopData(shop);
  return new Response();
};
