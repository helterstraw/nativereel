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

export default function TermsPage() {
  const { email } = useLoaderData<typeof loader>();
  return (
    <LegalLayout title="Terms of service">
      <p>Last updated: {LEGAL_UPDATED}</p>
      <p>
        These terms govern use of NativeReel by Shopify merchants. NativeReel is
        a business-to-business software service provided by {DEVELOPER_NAME}, a
        company in the {DEVELOPER_COUNTRY}. If you install the app you confirm
        that you are acting in the course of a business.
      </p>
      <h2>The service</h2>
      <p>
        NativeReel lets a merchant publish shoppable product videos using
        Shopify Files and a Theme App Extension. Videos remain on Shopify’s
        infrastructure. We do not sell video bandwidth, impose view caps, or
        place watermarks on paid plans.
      </p>
      <h2>Plans and trials</h2>
      <p>
        Paid plans are billed through the Shopify Billing API. Starter is $9 USD
        every 30 days and Pro is $19 USD every 30 days, each with a 14-day free
        trial unless a trial has already been used. Development stores may use
        preview mode. Shopify is the merchant of record for app charges.
        VAT treatment for UK merchants is pending confirmation. These terms do
        not state a VAT rate or a tax-inclusive price.
      </p>
      <h2>Merchant responsibilities</h2>
      <ul>
        <li>You must have the rights to the videos and product content you publish.</li>
        <li>You remain responsible for your storefront, pricing, and customer service.</li>
        <li>You must not use NativeReel for unlawful, harmful, or infringing material.</li>
      </ul>
      <h2>Acceptable use</h2>
      <p>
        You may not reverse engineer the service except as permitted by law,
        interfere with other merchants, or attempt to bypass billing.
      </p>
      <h2>Availability</h2>
      <p>
        We aim to keep the admin app available, but Shopify platform outages,
        theme changes, or maintenance may interrupt access. Storefront playback
        depends on Shopify Files and the merchant’s theme.
      </p>
      <h2>Liability</h2>
      <p>
        Nothing in these terms limits liability for death or personal injury
        caused by negligence, fraud, or any liability that cannot be limited
        under English law. Subject to that, NativeReel is not liable for
        indirect or consequential loss, loss of profit, or loss of data arising
        from use of the app. Our aggregate liability is limited to the fees paid
        for NativeReel in the three months before the claim.
      </p>
      <p>
        If you are a consumer, the Consumer Rights Act 2015 may give you rights
        that these terms cannot exclude. NativeReel is intended for business
        users installing a Shopify app.
      </p>
      <h2>Ending the service</h2>
      <p>
        You may uninstall NativeReel at any time from Shopify Admin. Uninstalling
        removes the Theme App Extension from the theme. We may suspend access if
        these terms are breached or if Shopify requires it.
      </p>
      <h2>Governing law</h2>
      <p>
        These terms are governed by the laws of England and Wales. The courts of
        England and Wales have exclusive jurisdiction, without affecting any
        mandatory rights you may have.
      </p>
      <h2>Contact</h2>
      <p>
        {DEVELOPER_NAME}, {DEVELOPER_COUNTRY}. Support:{" "}
        <a href={`mailto:${email}`}>{email}</a>
      </p>
    </LegalLayout>
  );
}
