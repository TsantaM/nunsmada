import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import * as authSchema from "./schema/auth-sqlite";
import * as domainSchema from "./schema/domain-sqlite";
import * as teamsSchema from "./schema/teams-sqlite";
import * as charactersSchema from "./schema/characters-sqlite";

const dbPath =
  process.env.DATABASE_URL?.replace(/^file:/, "") ??
  path.join(process.cwd(), "data", "nunsmada.db");

const dir = path.dirname(dbPath);
if (!existsSync(dir)) {
  mkdirSync(dir, { recursive: true });
}

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const schema = {
  ...authSchema,
  ...domainSchema,
  ...teamsSchema,
  ...charactersSchema,
};

export const db = drizzle({ client: sqlite, schema });
