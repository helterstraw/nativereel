import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getOrCreateShopSettings } from "../models/shop.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  await getOrCreateShopSettings(session.shop);
  await prisma.shopSettings.update({
    where: { shop: session.shop },
    data: { reviewPromptedAt: new Date() },
  });
  return Response.json({ ok: true });
};
