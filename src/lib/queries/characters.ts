import { io } from "next/cache";
import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCharacters, isCharacterId, type Character } from "@/lib/characters";

export type CharacterLineup = {
  id: string;
  name: string;
  characters: Character[];
  isPublic: boolean;
};

export type PlayerCharacters = {
  mains: Character[];
  lineups: CharacterLineup[];
};

function parseCharacterIds(raw: string, max: number): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.filter((v): v is string => typeof v === "string" && isCharacterId(v));
    return [...new Set(ids)].slice(0, max);
  } catch {
    return [];
  }
}

function readPlayerCharacters(userId: string, publicOnly = false): PlayerCharacters {
  const [mainsRow] = db
    .select({ characterIds: schema.playerMains.characterIds })
    .from(schema.playerMains)
    .where(eq(schema.playerMains.userId, userId))
    .limit(1)
    .all();

  const lineupRows = db
    .select()
    .from(schema.characterLineups)
    .where(
      publicOnly
        ? and(eq(schema.characterLineups.userId, userId), eq(schema.characterLineups.isPublic, true))
        : eq(schema.characterLineups.userId, userId),
    )
    .orderBy(asc(schema.characterLineups.createdAt))
    .all();

  return {
    mains: getCharacters(parseCharacterIds(mainsRow?.characterIds ?? "[]", 3)),
    lineups: lineupRows.map((row) => ({
      id: row.id,
      name: row.name,
      characters: getCharacters(parseCharacterIds(row.characterIds, 3)),
      isPublic: row.isPublic,
    })),
  };
}

/** Fiche publique : seules les équipes explicitement rendues visibles sont renvoyées. */
export async function getPlayerCharactersByUsername(username: string): Promise<PlayerCharacters> {
  await io();
  const [player] = db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.username, username.toLowerCase()))
    .limit(1)
    .all();
  if (!player) return { mains: [], lineups: [] };
  return readPlayerCharacters(player.id, true);
}

/** Espace personnel : toutes les équipes, avec leur état de visibilité. */
export async function getPlayerCharacters(userId: string): Promise<PlayerCharacters> {
  await io();
  return readPlayerCharacters(userId);
}
