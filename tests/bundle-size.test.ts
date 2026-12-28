import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("storefront bundle size", () => {
  it("keeps NativeReel JS + CSS under 15 KB gzipped", () => {
    const root = path.resolve(__dirname, "..");
    const js = readFileSync(
      path.join(root, "extensions/nativereel-theme-extension/assets/nativereel.js"),
    );
    const css = readFileSync(
      path.join(root, "extensions/nativereel-theme-extension/assets/nativereel.css"),
    );
    const gzipped = gzipSync(Buffer.concat([js, css])).length;
    expect(gzipped).toBeLessThan(15 * 1024);
  });
});
