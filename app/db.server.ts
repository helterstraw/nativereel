import { PrismaClient } from "@prisma/client";
import { isPostgresUrl, isPublishedHost } from "./lib/config";

const building =
  process.env.npm_lifecycle_event === "build" ||
  process.env.npm_lifecycle_event === "typecheck";

if (isPublishedHost() && !building && !isPostgresUrl(process.env.DATABASE_URL)) {
  throw new Error(
    "Published NativeReel requires the platform Postgres DATABASE_URL. SQLite files do not persist on Grok Build.",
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
