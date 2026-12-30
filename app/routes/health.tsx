import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { isShopifyConfigured, missingShopifyEnv } from "../lib/config";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const missing = missingShopifyEnv();
  const configured = isShopifyConfigured();
  const payload = {
    ok: true,
    service: "nativereel",
    configured,
    missing,
  };
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/html")) {
    return payload;
  }
  return Response.json(payload, { status: 200 });
};

export default function HealthPage() {
  const data = useLoaderData<typeof loader>();
  return (
    <main
      style={{
        maxWidth: 640,
        margin: "48px auto",
        fontFamily: "Inter, system-ui, sans-serif",
        lineHeight: 1.5,
      }}
    >
      <h1>NativeReel health</h1>
      {data.configured ? (
        <p>NativeReel is configured and ready for Shopify development-store testing.</p>
      ) : (
        <>
          <p>
            <strong>Not configured.</strong> The public URL is live, but Shopify
            install and admin auth stay disabled until the required secrets are
            added.
          </p>
          <p>Missing environment variables:</p>
          <ul>
            {data.missing.map((name) => (
              <li key={name}>
                <code>{name}</code>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
