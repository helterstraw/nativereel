import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "..");

describe("expiring offline access tokens", () => {
  it("enables the Shopify expiringOfflineAccessTokens flag", () => {
    const source = readFileSync(path.join(root, "app/shopify.server.ts"), "utf8");
    expect(source).toContain("expiringOfflineAccessTokens: true");
    expect(source).toContain("PrismaSessionStorage");
  });

  it("stores refresh token fields on Session in both Prisma schemas", () => {
    for (const schema of [
      "prisma/sqlite/schema.prisma",
      "prisma/postgresql/schema.prisma",
    ]) {
      const source = readFileSync(path.join(root, schema), "utf8");
      expect(source).toContain("refreshToken");
      expect(source).toContain("refreshTokenExpires");
      expect(source).toContain("expires");
    }
  });
});
