#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hosted = Boolean(process.env.RENDER || process.env.CURSOR_APP_ID);
const migrate = process.argv.slice(2)[0] === "migrate";
const runtimeUrl = process.env.DATABASE_URL || "";
const migrateUrl =
  migrate && process.env.DIRECT_URL ? process.env.DIRECT_URL : runtimeUrl;
const databaseUrl = migrateUrl || "file:./dev.sqlite";
const usePostgres =
  databaseUrl.startsWith("postgres://") ||
  databaseUrl.startsWith("postgresql://");

if (hosted && !usePostgres) {
  console.error(
    "DATABASE_URL must be a Postgres connection string on this host. Use the Neon pooled URL on Render.",
  );
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./dev.sqlite";
}

if (migrate && process.env.DIRECT_URL) {
  process.env.DATABASE_URL = process.env.DIRECT_URL;
}

const schema = usePostgres
  ? path.join(root, "prisma/postgresql/schema.prisma")
  : path.join(root, "prisma/sqlite/schema.prisma");

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/prisma.mjs <prisma args>");
  process.exit(1);
}

const result = spawnSync("npx", ["prisma", ...args, "--schema", schema], {
  stdio: "inherit",
  env: process.env,
  cwd: root,
});

process.exit(result.status ?? 1);
