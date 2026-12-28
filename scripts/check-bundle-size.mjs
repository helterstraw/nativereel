#!/usr/bin/env node
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jsPath = path.join(
  root,
  "extensions/nativereel-theme-extension/assets/nativereel.js",
);
const cssPath = path.join(
  root,
  "extensions/nativereel-theme-extension/assets/nativereel.css",
);

const js = readFileSync(jsPath);
const css = readFileSync(cssPath);
const gzipped = gzipSync(Buffer.concat([js, css])).length;
const budget = 15 * 1024;

console.log(
  `NativeReel storefront assets: ${js.length + css.length} bytes raw, ${gzipped} bytes gzipped (budget ${budget}).`,
);

if (gzipped >= budget) {
  console.error("Storefront JS + CSS exceed the 15 KB gzipped budget.");
  process.exit(1);
}
