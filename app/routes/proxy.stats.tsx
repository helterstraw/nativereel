import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { recordStat } from "../models/stats.server";
import { isStatEvent, sanitiseWidgetId } from "../lib/stats";

async function handle(request: Request) {
  const context = await authenticate.public.appProxy(request);
  const url = new URL(request.url);
  const widgetId = sanitiseWidgetId(url.searchParams.get("widgetId"));
  const event = url.searchParams.get("event");
  const shop =
    (context.session && "shop" in context.session
      ? context.session.shop
      : null) || url.searchParams.get("shop");

  if (!shop || !widgetId || !isStatEvent(event)) {
    return Response.json({ ok: false }, { status: 400 });
  }

  await recordStat({ shop, widgetId, event });
  return Response.json(
    { ok: true },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    },
  );
}

export const loader = async ({ request }: LoaderFunctionArgs) => handle(request);
export const action = async ({ request }: ActionFunctionArgs) => handle(request);
