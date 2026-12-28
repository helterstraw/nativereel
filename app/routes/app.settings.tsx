import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { getOrCreateShopSettings, syncBillingFromShopify } from "../models/shop.server";
import { syncShopMetafields } from "../models/widgets.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await getOrCreateShopSettings(session.shop);
  return { settings };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await syncBillingFromShopify(admin, session.shop);
  const form = await request.formData();
  await prisma.shopSettings.update({
    where: { shop: session.shop },
    data: {
      accentColor: String(form.get("accentColor") || "#111111"),
      bubblePosition: String(form.get("bubblePosition") || "bottom-right"),
      defaultAspectRatio: String(form.get("defaultAspectRatio") || "RATIO_9_16"),
      defaultAutoplayMuted: form.get("defaultAutoplayMuted") === "on",
      defaultLayout: String(form.get("defaultLayout") || "INLINE"),
    },
  });
  await syncShopMetafields(admin, session.shop, billing.shopId);
  return { ok: true };
};

export default function SettingsPage() {
  const { settings } = useLoaderData<typeof loader>();
  return (
    <s-page heading="Settings">
      <s-section heading="Default widget appearance">
        <Form method="post">
          <s-stack gap="base">
            <label>
              Accent colour
              <input
                type="color"
                name="accentColor"
                defaultValue={settings.accentColor}
              />
            </label>
            <label>
              Bubble position
              <select name="bubblePosition" defaultValue={settings.bubblePosition}>
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
              </select>
            </label>
            <label>
              Default layout
              <select name="defaultLayout" defaultValue={settings.defaultLayout}>
                <option value="INLINE">Inline</option>
                <option value="BUBBLE">Bubble</option>
                <option value="CAROUSEL">Carousel</option>
              </select>
            </label>
            <label>
              Default aspect ratio
              <select
                name="defaultAspectRatio"
                defaultValue={settings.defaultAspectRatio}
              >
                <option value="RATIO_9_16">9:16</option>
                <option value="RATIO_1_1">1:1</option>
                <option value="RATIO_16_9">16:9</option>
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                name="defaultAutoplayMuted"
                defaultChecked={settings.defaultAutoplayMuted}
              />{" "}
              Autoplay muted by default
            </label>
            <s-button type="submit" variant="primary">
              Save settings
            </s-button>
          </s-stack>
        </Form>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
