export function supportEmail(env: NodeJS.ProcessEnv = process.env): string {
  return (env.SUPPORT_EMAIL || "support@nativereel.app").trim();
}

export const LEGAL_UPDATED = "28 December 2026";
