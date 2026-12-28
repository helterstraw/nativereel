import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import { listWidgets } from "../models/widgets.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const widgets = await listWidgets(session.shop);
  return { widgets };
};

export default function WidgetsIndex() {
  const { widgets } = useLoaderData<typeof loader>();

  return (
    <s-page heading="Reels">
      <s-button slot="primary-action" href="/app/widgets/new">
        Create reel
      </s-button>
      <s-section heading="Saved reels">
        {widgets.length === 0 ? (
          <s-paragraph>
            No reels yet. Create an inline product reel, a floating bubble, or a
            homepage carousel.
          </s-paragraph>
        ) : (
          <s-stack gap="base">
            {widgets.map((widget) => (
              <s-box
                key={widget.id}
                padding="base"
                borderWidth="base"
                borderRadius="base"
              >
                <s-stack gap="small">
                  <s-heading>{widget.name}</s-heading>
                  <s-text>
                    {widget.layoutStyle} · {widget.placement} ·{" "}
                    {widget.videos.length} video
                    {widget.videos.length === 1 ? "" : "s"}
                  </s-text>
                  <s-link href={`/app/widgets/${widget.id}`}>Edit reel</s-link>
                </s-stack>
              </s-box>
            ))}
          </s-stack>
        )}
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
