import { execSync } from "node:child_process";

const databaseUrl =
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5432/visual_knowledge_mvp?schema=public";

execSync("npx prisma generate --schema packages/db/prisma/schema.prisma", {
  cwd: process.cwd(),
  env: {
    ...process.env,
    DATABASE_URL: databaseUrl
  },
  stdio: "inherit"
});
