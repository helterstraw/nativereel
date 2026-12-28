#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const databaseUrl = process.env.DATABASE_URL || "file:./dev.sqlite";
const usePostgres =
  databaseUrl.startsWith("postgres://") ||
  databaseUrl.startsWith("postgresql://");

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./dev.sqlite";
}

const schema = usePostgres
  ? path.join(root, "prisma/postgresql/schema.prisma")
  : path.join(root, "prisma/sqlite/schema.prisma");

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error("Usage: node scripts/prisma.mjs <prisma args>");
  process.exit(1);
}

const result = spawnSync(
  "npx",
  ["prisma", ...args, "--schema", schema],
  {
    stdio: "inherit",
    env: process.env,
    cwd: root,
  },
);

process.exit(result.status ?? 1);
