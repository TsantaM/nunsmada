import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { PLATFORMS } from "@/db/schema/shared";
import { normalizeUsername } from "@/lib/utils";

const appUrl = (process.env.BETTER_AUTH_URL ?? "http://localhost:3000")
  .trim()
  .replace(/\/+$/, "");
const secret = process.env.BETTER_AUTH_SECRET;

if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
  throw new Error(
    "BETTER_AUTH_SECRET doit être défini avec au moins 32 caractères aléatoires en production.",
  );
}

/** Origines autorisées pour les requêtes auth (CSRF / callbacks). */
function getTrustedOrigins(): string[] {
  const origins = new Set<string>(["http://localhost:3000", "http://127.0.0.1:3000"]);
  for (const raw of (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(",")) {
    const value = raw.trim().replace(/\/+$/, "");
    if (value) origins.add(value);
  }
  const publicSite = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (publicSite) {
    try {
      const parsed = new URL(publicSite);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignoré : NEXT_PUBLIC_SITE_URL sert aussi aux liens de partage.
    }
  }
  return [...origins];
}

const DISPLAY_USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+(?: [a-zA-Z0-9_.-]+)*$/;
const SYNTHETIC_EMAIL_DOMAIN = "@players.nunsmada.local";

function isDisplayUsernameValid(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 3 && trimmed.length <= 20 && DISPLAY_USERNAME_PATTERN.test(trimmed);
}

export const auth = betterAuth({
  appName: "NUNSMADA",
  baseURL: appUrl,
  secret,
  trustedOrigins: getTrustedOrigins(),
  rateLimit: {
    enabled: true,
    window: 60,
    max: 120,
    customRules: {
      "/sign-in/username": { window: 60, max: 8 },
      "/sign-up/email": { window: 60, max: 5 },
      "/change-password": { window: 60, max: 5 },
      "/update-user": { window: 60, max: 15 },
      "/is-username-available": { window: 60, max: 30 },
    },
  },
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  socialProviders: {
    discord: {
      clientId: process.env.DISCORD_CLIENT_ID ?? "",
      clientSecret: process.env.DISCORD_CLIENT_SECRET ?? "",
      enabled: Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET),
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      enabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    },
  },
  user: {
    additionalFields: {
      platform: {
        type: "string",
        required: true,
        defaultValue: "pc",
        input: true,
        validator: { input: z.enum(PLATFORMS) },
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "player",
        input: false,
      },
      teamId: {
        type: "string",
        required: false,
        input: false,
      },
      teamTag: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          const raw = (user as { username?: string | null; name?: string | null }).username;
          const base = normalizeUsername(raw || user.name || "joueur") || "joueur";
          const usernameValue = base;
          const display =
            (user as { displayUsername?: string | null }).displayUsername ||
            user.name ||
            base;
          // L'application est pseudo-only : on n'accepte jamais d'email fourni par
          // le client lors d'une inscription (risque d'usurpation d'identité).
          // Un email interne stable est généré à partir du pseudo normalisé.
          const isCredentialSignup = context?.path === "/sign-up/email";
          const email =
            isCredentialSignup ||
            !user.email ||
            user.email.endsWith(SYNTHETIC_EMAIL_DOMAIN)
              ? `${usernameValue}${SYNTHETIC_EMAIL_DOMAIN}`
              : user.email;
          return {
            data: {
              ...user,
              email,
              name: display,
              username: usernameValue,
              displayUsername: display,
            },
          };
        },
      },
      update: {
        before: async (user, context) => {
          // Que le client modifie `username`, `displayUsername` ou les deux, on
          // maintient l'unicité et la cohérence du triplet username / display / email.
          const raw =
            typeof user.username === "string"
              ? user.username
              : typeof user.displayUsername === "string"
                ? user.displayUsername
                : null;
          const nextUsername = raw ? normalizeUsername(raw) : null;
          if (!nextUsername) return;
          const current = context?.context?.session?.user as
            | { id?: string; email?: string }
            | undefined;
          // Les comptes pseudo-only gardent leur email interne synchronisé avec le
          // pseudo : cela libère l'ancienne adresse si un autre joueur reprend le pseudo.
          if (!current?.id || !current.email?.endsWith(SYNTHETIC_EMAIL_DOMAIN)) return;
          const desired = `${nextUsername}${SYNTHETIC_EMAIL_DOMAIN}`;
          const taken = await db.query.user.findFirst({
            where: and(eq(schema.user.email, desired), ne(schema.user.id, current.id)),
            columns: { id: true },
          });
          const email = taken
            ? `${nextUsername}-${randomUUID().slice(0, 8)}${SYNTHETIC_EMAIL_DOMAIN}`
            : desired;
          return { data: { ...user, username: nextUsername, email } };
        },
      },
    },
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 20,
      usernameValidator: (value) => /^[a-zA-Z0-9_.-]+$/.test(value),
      usernameNormalization: (value) => normalizeUsername(value),
      displayUsernameNormalization: (value) => value.trim(),
      displayUsernameValidator: isDisplayUsernameValid,
      validationOrder: { username: "post-normalization", displayUsername: "post-normalization" },
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
