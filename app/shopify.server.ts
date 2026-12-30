import "@shopify/shopify-app-react-router/adapters/node";
import {
  ApiVersion,
  AppDistribution,
  shopifyApp,
} from "@shopify/shopify-app-react-router/server";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import { redirect } from "react-router";
import prisma from "./db.server";
import { isShopifyConfigured } from "./lib/config";

export const DEFAULT_SCOPES =
  "read_products,write_products,read_files,write_files,write_app_proxy";

function createShopify() {
  return shopifyApp({
    apiKey: process.env.SHOPIFY_API_KEY || "unconfigured",
    apiSecretKey: process.env.SHOPIFY_API_SECRET || "unconfigured",
    apiVersion: ApiVersion.October26,
    scopes: (process.env.SCOPES || DEFAULT_SCOPES)
      .split(",")
      .map((scope) => scope.trim())
      .filter(Boolean),
    appUrl: process.env.SHOPIFY_APP_URL || "https://localhost",
    authPathPrefix: "/auth",
    sessionStorage: new PrismaSessionStorage(prisma),
    distribution: AppDistribution.AppStore,
    // Required for public apps from 1 January 2027. The React Router adapter
    // requests expiring offline tokens, stores refreshToken / refreshTokenExpires
    // via PrismaSessionStorage, and refreshes them before Admin API calls.
    future: {
      expiringOfflineAccessTokens: true,
    },
    ...(process.env.SHOP_CUSTOM_DOMAIN
      ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] }
      : {}),
  });
}

const shopify = createShopify();

function assertConfigured(kind: "page" | "webhook") {
  if (isShopifyConfigured()) {
    return;
  }
  if (kind === "webhook") {
    throw new Response("NativeReel is not configured", { status: 503 });
  }
  throw redirect("/health");
}

export default shopify;
export const apiVersion = ApiVersion.October26;
export const addDocumentResponseHeaders = (
  request: Request,
  headers: Headers,
) => {
  if (!isShopifyConfigured()) {
    return;
  }
  shopify.addDocumentResponseHeaders(request, headers);
};
export const authenticate = {
  admin: ((request: Request) => {
    assertConfigured("page");
    return shopify.authenticate.admin(request);
  }) as typeof shopify.authenticate.admin,
  webhook: ((request: Request) => {
    assertConfigured("webhook");
    return shopify.authenticate.webhook(request);
  }) as typeof shopify.authenticate.webhook,
  public: shopify.authenticate.public,
};
export const unauthenticated = shopify.unauthenticated;
export const login = ((request: Request) => {
  assertConfigured("page");
  return shopify.login(request);
}) as typeof shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;
