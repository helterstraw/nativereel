import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { LegalLayout } from "../components/LegalLayout";
import { DEVELOPER_COUNTRY, DEVELOPER_NAME, supportEmail } from "../lib/legal";

export const loader = async (_args: LoaderFunctionArgs) => {
  return { email: supportEmail() };
};

export default function SupportPage() {
  const { email } = useLoaderData<typeof loader>();
  return (
    <LegalLayout title="Support">
      <p>
        NativeReel is provided by {DEVELOPER_NAME} ({DEVELOPER_COUNTRY}).
        Support is available by email at{" "}
        <a href={`mailto:${email}`}>{email}</a>. We aim to reply within two UK
        working days.
      </p>
      <h2>Before you write</h2>
      <ul>
        <li>Confirm the NativeReel app block or bubble embed is enabled in the theme editor.</li>
        <li>Confirm the Shopify video status is READY in Content → Files.</li>
        <li>Confirm the reel is saved and the product or homepage metafield has updated.</li>
      </ul>
      <h2>Billing</h2>
      <p>
        App charges appear on the Shopify invoice. Start, change, or cancel a
        plan from NativeReel → Billing. Development stores can use preview mode
        without a live charge.
      </p>
      <h2>Privacy requests</h2>
      <p>
        NativeReel stores no customer personal data. Merchants can request
        deletion of shop configuration by uninstalling the app or emailing{" "}
        {email}.
      </p>
    </LegalLayout>
  );
}
