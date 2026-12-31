"use server";

import { headers } from "next/headers";
import { desc, like, or } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import type { Platform, Role } from "@/db/schema/shared";
import { formatPlayerDisplayName, stripTeamPrefix } from "@/lib/team-names";

export type UserSearchResult = {
  username: string;
  /** Pseudo brut (sans préfixe d'équipe), utilisé pour l'initiale de l'avatar. */
  pseudo: string;
  displayName: string;
  role: Role;
  platform: Platform;
};

const searchQuerySchema = z.string().trim().max(60);

export async function searchUsersAction(rawQuery: string): Promise<UserSearchResult[]> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return [];

  const parsed = searchQuerySchema.safeParse(rawQuery);
  if (!parsed.success) return [];
  // « ID | Kazami » doit retrouver Kazami, et « ID » tous les membres d'Indomitus.
  const query = stripTeamPrefix(parsed.data).replace(/[%_]/g, "");

  const pattern = query ? `%${query}%` : "%";
  const rows = await db
    .select({
      username: schema.user.username,
      displayUsername: schema.user.displayUsername,
      name: schema.user.name,
      teamTag: schema.user.teamTag,
      role: schema.user.role,
      platform: schema.user.platform,
    })
    .from(schema.user)
    .where(
      query
        ? or(
            like(schema.user.displayUsername, pattern),
            like(schema.user.username, pattern),
            like(schema.user.teamTag, pattern),
          )
        : undefined,
    )
    .orderBy(desc(schema.user.createdAt))
    .limit(8)
    .all();

  return rows
    .filter((r) => Boolean(r.username))
    .map((r) => {
      const pseudo = r.displayUsername ?? r.name;
      return {
        username: r.username!,
        pseudo,
        displayName: formatPlayerDisplayName(pseudo, r.teamTag),
        role: (r.role === "organizer" || r.role === "admin" ? r.role : "player") as Role,
        platform: (r.platform ?? "pc") as Platform,
      };
    });
}
