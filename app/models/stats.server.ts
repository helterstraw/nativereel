import prisma from "../db.server";
import { incrementForEvent, utcDateStamp, type StatEvent } from "../lib/stats";

export async function recordStat(options: {
  shop: string;
  widgetId: string;
  event: StatEvent;
}) {
  const widget = await prisma.reelWidget.findFirst({
    where: { id: options.widgetId, shop: options.shop },
  });
  if (!widget) {
    return null;
  }
  const date = utcDateStamp();
  const increments = incrementForEvent(options.event);
  return prisma.reelStat.upsert({
    where: {
      shop_widgetId_date: {
        shop: options.shop,
        widgetId: options.widgetId,
        date,
      },
    },
    create: {
      shop: options.shop,
      widgetId: options.widgetId,
      date,
      impressions: options.event === "impression" ? 1 : 0,
      plays: options.event === "play" ? 1 : 0,
      addToCartClicks: options.event === "add_to_cart" ? 1 : 0,
    },
    update: increments,
  });
}

export async function aggregateShopStats(shop: string) {
  const rows = await prisma.reelStat.findMany({ where: { shop } });
  return rows.reduce(
    (totals, row) => ({
      impressions: totals.impressions + row.impressions,
      plays: totals.plays + row.plays,
      addToCartClicks: totals.addToCartClicks + row.addToCartClicks,
    }),
    { impressions: 0, plays: 0, addToCartClicks: 0 },
  );
}
