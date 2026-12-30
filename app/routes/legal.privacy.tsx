import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { LegalLayout } from "../components/LegalLayout";
import {
  DEVELOPER_COUNTRY,
  DEVELOPER_NAME,
  LEGAL_UPDATED,
  supportEmail,
} from "../lib/legal";

export const loader = async (_args: LoaderFunctionArgs) => {
  return { email: supportEmail() };
};

export default function PrivacyPage() {
  const { email } = useLoaderData<typeof loader>();
  return (
    <LegalLayout title="Privacy notice">
      <p>Last updated: {LEGAL_UPDATED}</p>
      <p>
        This notice explains how NativeReel (“we”, “us”) handles information when
        a Shopify merchant installs the NativeReel app. NativeReel is supplied
        by {DEVELOPER_NAME}, a company in the {DEVELOPER_COUNTRY}. It is written
        to align with the UK General Data Protection Regulation (UK GDPR) and
        the expectations of the Information Commissioner’s Office (ICO).
      </p>
      <h2>Who we are</h2>
      <p>
        {DEVELOPER_NAME} ({DEVELOPER_COUNTRY}) provides NativeReel, a shoppable
        product video app for Shopify stores. For questions about this notice,
        contact <a href={`mailto:${email}`}>{email}</a>.
      </p>
      <h2>What we collect</h2>
      <p>
        NativeReel is built to collect as little as possible. We store:
      </p>
      <ul>
        <li>The shop domain and Shopify session tokens needed to run the embedded app.</li>
        <li>Merchant configuration: plan, billing status, widget layout, and Shopify file IDs.</li>
        <li>
          Aggregate, non-personal counters: daily impressions, plays, and Add to
          Cart clicks per widget.
        </li>
      </ul>
      <p>
        We do not collect customer names, emails, phone numbers, postal
        addresses, payment card details, or order histories. Storefront playback
        uses Shopify’s CDN. Page-load rendering reads Shopify metafields in
        Liquid and does not require a call to NativeReel servers.
      </p>
      <h2>Lawful basis</h2>
      <p>
        We process merchant account and configuration data to perform the
        contract for the app, and for legitimate interests in operating a secure
        service. Aggregate counters help the merchant understand widget
        performance and do not identify shoppers.
      </p>
      <h2>Shopify as a platform</h2>
      <p>
        Shopify hosts the videos, processes app billing, and sends mandatory
        privacy webhooks. Shopify’s own privacy notice applies to data Shopify
        processes as a platform. When Shopify sends a customer data request or
        redaction webhook, NativeReel confirms that no customer personal data is
        stored.
      </p>
      <h2>Retention</h2>
      <p>
        Session and configuration data are kept while the app is installed. When
        a shop uninstalls NativeReel, or Shopify sends a shop redaction webhook,
        we delete sessions, settings, reels, and aggregate statistics for that
        shop.
      </p>
      <h2>International transfers</h2>
      <p>
        Hosting may use infrastructure in the UK, EEA, or other regions with
        appropriate safeguards. Shopify’s CDN is used for storefront media.
      </p>
      <h2>Your rights</h2>
      <p>
        Merchants may request access, correction, or deletion of shop
        configuration by contacting {email}. Shoppers should contact the
        merchant, who is the controller of their store customer data. You may
        also complain to the ICO at ico.org.uk.
      </p>
      <h2>Cookies</h2>
      <p>
        The embedded admin app uses Shopify session cookies required for
        authentication. The storefront widget does not set advertising cookies
        and does not load third-party trackers.
      </p>
    </LegalLayout>
  );
}
