import { PrismaClient } from "@prisma/client";
import { isHostedRuntime, isPostgresUrl } from "./lib/config";

const building =
  process.env.npm_lifecycle_event === "build" ||
  process.env.npm_lifecycle_event === "typecheck";

if (isHostedRuntime() && !building && !isPostgresUrl(process.env.DATABASE_URL)) {
  throw new Error(
    "Hosted NativeReel requires a Postgres DATABASE_URL. SQLite files do not persist on Grok Build or Render.",
  );
}

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: PrismaClient;
}

if (process.env.NODE_ENV !== "production") {
  if (!global.prismaGlobal) {
    global.prismaGlobal = new PrismaClient();
  }
}

const prisma = global.prismaGlobal ?? new PrismaClient();

export default prisma;
