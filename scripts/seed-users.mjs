/**
 * Peuple la base locale avec les comptes de test NUNSMADA.
 * Usage : pnpm db:seed:users  (ou node scripts/seed-users.mjs)
 * Idempotent : relancer le script réinitialise le mot de passe et le rôle des comptes.
 */
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");

const root = path.resolve(import.meta.dirname, "..");
const envFile = path.join(root, ".env.local");
const env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
const envDbUrl = env.match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/m)?.[1];
const dbPath = (process.env.DATABASE_URL ?? envDbUrl ?? "file:./data/nunsmada.db")
  .replace(/^file:/, "");
const resolvedDb = path.isAbsolute(dbPath) ? dbPath : path.join(root, dbPath);

const password = process.env.SEED_PASSWORD ?? "test12345";

const accounts = [
  { display: "nunsmada", role: "admin", password: "nunsmada12345" },
  { display: "Starteo", role: "organizer" },
  { display: "Osea Gaming", role: "organizer" },
  { display: "TGS", role: "organizer" },
  { display: "Kazami", role: "player" },
  { display: "Kirua", role: "player" },
  { display: "Nanadaime", role: "player" },
  { display: "King", role: "player" },
  { display: "Shiro", role: "player" },
  { display: "Bot", role: "player" },
  { display: "Plasma", role: "player" },
  { display: "Crazy", role: "player" },
];

function normalizeUsername(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_.-]/g, "")
    .slice(0, 20);
}

const db = new Database(resolvedDb);
const passwordHash = await hashPassword(password);
const adminPasswordHash = await hashPassword("nunsmada12345");
const now = Date.now();

const findUser = db.prepare("select id, username from user where username = ?");
const insertUser = db.prepare(`
  insert into user (id, name, email, email_verified, created_at, updated_at, username, display_username, platform, role)
  values (?, ?, ?, 0, ?, ?, ?, ?, 'pc', ?)
`);
const updateUser = db.prepare(
  "update user set name = ?, display_username = ?, role = ?, updated_at = ? where id = ?",
);
const findAccount = db.prepare("select id from account where user_id = ? and provider_id = 'credential'");
const insertAccount = db.prepare(`
  insert into account (id, account_id, provider_id, user_id, password, created_at, updated_at)
  values (?, ?, 'credential', ?, ?, ?, ?)
`);
const updateAccount = db.prepare("update account set password = ?, updated_at = ? where id = ?");

const seed = db.transaction(() => {
  for (const account of accounts) {
    const username = normalizeUsername(account.display);
    const email = `${username}@players.nunsmada.local`;
    let existing = findUser.get(username);

    if (existing) {
      updateUser.run(account.display, account.display, account.role, now, existing.id);
    } else {
      const id = randomUUID();
      insertUser.run(id, account.display, email, now, now, username, account.display, account.role);
      existing = { id, username };
    }

    const accountPassword = account.password ?? password;
    const hash = account.password ? adminPasswordHash : passwordHash;
    const credential = findAccount.get(existing.id);
    if (credential) {
      updateAccount.run(hash, now, credential.id);
    } else {
      insertAccount.run(randomUUID(), existing.id, existing.id, hash, now, now);
    }

    console.log(
      `${account.role.padEnd(10)} ${account.display.padEnd(14)} pseudo=${username}  mot de passe=${accountPassword}`,
    );
  }
});

seed();
console.log(`\n${accounts.length} comptes prêts dans ${resolvedDb}`);
