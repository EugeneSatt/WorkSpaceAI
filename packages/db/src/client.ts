import { PrismaClient } from "@prisma/client";

declare global {
  var __workspacePrisma__: PrismaClient | undefined;
}

export const prisma =
  globalThis.__workspacePrisma__ ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__workspacePrisma__ = prisma;
}
