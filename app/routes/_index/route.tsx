import type { LoaderFunctionArgs } from "react-router";
import { redirect, Form, useLoaderData } from "react-router";
import { login } from "../../shopify.server";
import { isShopifyConfigured, missingShopifyEnv } from "../../lib/config";
import styles from "./styles.module.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const configured = isShopifyConfigured();
  if (configured && url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }
  return {
    showForm: configured && Boolean(login),
    configured,
    missing: missingShopifyEnv(),
  };
};

export default function Index() {
  const { showForm, configured, missing } = useLoaderData<typeof loader>();

  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>NativeReel</h1>
        <p className={styles.text}>
          Shoppable product videos hosted on Shopify’s own CDN. Flat monthly
          pricing, no view caps, and no third-party video scripts.
        </p>
        {!configured && (
          <p className={styles.text}>
            <strong>Not configured.</strong> Add Shopify app secrets before
            installing on a store. Missing: {missing.join(", ")}. See{" "}
            <a href="/health">/health</a>.
          </p>
        )}
        {showForm && (
          <Form className={styles.form} method="post" action="/auth/login">
            <label className={styles.label}>
              <span>Shop domain</span>
              <input className={styles.input} type="text" name="shop" />
              <span>e.g. my-shop-domain.myshopify.com</span>
            </label>
            <button className={styles.button} type="submit">
              Log in
            </button>
          </Form>
        )}
        <ul className={styles.list}>
          <li>
            <strong>Shopify-hosted video</strong>. Upload MP4 or MOV files
            straight into Shopify Files. Playback uses Shopify’s HLS/MP4 CDN.
          </li>
          <li>
            <strong>Metafield storefront</strong>. Theme App Extension blocks
            render from Liquid with no NativeReel server call on page load.
          </li>
          <li>
            <strong>Clean uninstall</strong>. OS 2.0 app blocks leave the theme
            when the app is removed.
          </li>
        </ul>
        <p>
          <a href="/legal/privacy">Privacy</a>
          {" · "}
          <a href="/legal/terms">Terms</a>
          {" · "}
          <a href="/support">Support</a>
        </p>
      </div>
    </div>
  );
}
