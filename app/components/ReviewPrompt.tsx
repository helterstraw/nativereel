import { useEffect } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";

export function ReviewPrompt({ enabled }: { enabled: boolean }) {
  const shopify = useAppBridge();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    async function requestReview() {
      await fetch("/app/review-prompt", { method: "POST" });
      if (cancelled) {
        return;
      }
      try {
        await shopify.reviews.request();
      } catch {
        // Shopify decides whether the native modal can appear.
      }
    }

    void requestReview();
    return () => {
      cancelled = true;
    };
  }, [enabled, shopify]);

  return null;
}
