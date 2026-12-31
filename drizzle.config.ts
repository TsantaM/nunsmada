import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "sqlite",
  schema: [
    "./src/db/schema/auth-sqlite.ts",
    "./src/db/schema/domain-sqlite.ts",
    "./src/db/schema/teams-sqlite.ts",
    "./src/db/schema/characters-sqlite.ts",
  ],
  out: "./src/db/migrations/sqlite",
  dbCredentials: {
    url: process.env.DATABASE_URL?.replace(/^file:/, "") ?? "./data/nunsmada.db",
  },
  strict: true,
  verbose: true,
});
