import type { LoaderFunctionArgs } from "react-router";
import { redirect, Form, useLoaderData } from "react-router";
import { login } from "../../shopify.server";
import styles from "./styles.module.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }
  return { showForm: Boolean(login) };
};

export default function Index() {
  const { showForm } = useLoaderData<typeof loader>();

  return (
    <div className={styles.index}>
      <div className={styles.content}>
        <h1 className={styles.heading}>NativeReel</h1>
        <p className={styles.text}>
          Shoppable product videos hosted on Shopify’s own CDN. Flat monthly
          pricing, no view caps, and no third-party video scripts.
        </p>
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
