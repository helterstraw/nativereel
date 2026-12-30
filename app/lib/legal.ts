export function supportEmail(env: NodeJS.ProcessEnv = process.env): string {
  return (env.SUPPORT_EMAIL || "support@nativereel.app").trim();
}

export const LEGAL_UPDATED = "30 December 2026";
export const DEVELOPER_NAME = "Strawberry Productions Ltd";
export const DEVELOPER_COUNTRY = "United Kingdom";
