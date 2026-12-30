export const REQUIRED_SHOPIFY_ENV = [
  "SHOPIFY_API_KEY",
  "SHOPIFY_API_SECRET",
  "SHOPIFY_APP_URL",
] as const;

export function missingShopifyEnv(
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const missing = REQUIRED_SHOPIFY_ENV.filter(
    (name) => !String(env[name] || "").trim(),
  );
  const appUrl = String(env.SHOPIFY_APP_URL || "").trim();
  if (
    isHostedRuntime(env) &&
    appUrl &&
    /localhost|127\.0\.0\.1/i.test(appUrl) &&
    !missing.includes("SHOPIFY_APP_URL")
  ) {
    missing.push("SHOPIFY_APP_URL");
  }
  return missing;
}

export function isShopifyConfigured(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return missingShopifyEnv(env).length === 0;
}

export function isPublishedHost(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(String(env.CURSOR_APP_ID || "").trim());
}

export function isRenderHost(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(String(env.RENDER || "").trim());
}

export function isHostedRuntime(env: NodeJS.ProcessEnv = process.env): boolean {
  return isPublishedHost(env) || isRenderHost(env);
}

export function isPostgresUrl(url: string | undefined): boolean {
  const value = String(url || "");
  return value.startsWith("postgres://") || value.startsWith("postgresql://");
}
