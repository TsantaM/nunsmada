import { z } from "zod";
import { winsNeeded } from "@/lib/best-of";
import { isCharacterId, type Character } from "@/lib/characters";

const characterIdSchema = z.string().refine(isCharacterId, "Personnage inconnu du roster.");

/** Une équipe = les personnages alignés par un joueur pour une manche (1 à 3). */
export const matchTeamSchema = z
  .array(characterIdSchema)
  .min(1, "Une équipe doit contenir au moins 1 personnage.")
  .max(3, "Une équipe ne peut pas contenir plus de 3 personnages.")
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Un même personnage ne peut apparaître qu'une fois dans une équipe.",
  );

export const matchCharacterTeamsSchema = z.object({
  player1: z.array(matchTeamSchema),
  player2: z.array(matchTeamSchema),
});

export type MatchCharacterTeamsInput = z.infer<typeof matchCharacterTeamsSchema>;

export type MatchCharacterTeams = {
  player1: Character[][];
  player2: Character[][];
};

export const EMPTY_MATCH_TEAMS: MatchCharacterTeams = { player1: [], player2: [] };

/** Nombre de manches au maximum dans une série (Ft1 → 1, Ft2 → 3, Ft3 → 5). */
export function maxGamesInSeries(bestOf: number): number {
  return 2 * winsNeeded(bestOf) - 1;
}

/**
 * Nombre maximal d'équipes qu'un joueur peut renseigner selon le score de la série.
 *
 * Chaque joueur commence avec 1 équipe et peut changer de team à chaque défaite,
 * à condition qu'une manche suive : `1 + nombre de défaites suivies d'une manche jouée`.
 * Le total reste borné par le nombre de manches jouées et par la limite du format.
 *
 * Exemple en BO3 · Ft2 à 2-1 : le gagnant (1 défaite) peut déclarer 2 équipes,
 * le perdant (2 défaites) jusqu'à 3 équipes.
 */
export function maxMatchTeamsForSide(
  bestOf: number,
  sideScore: number,
  opponentScore: number,
): number {
  const gamesPlayed = Math.max(1, Math.min(maxGamesInSeries(bestOf), sideScore + opponentScore));
  const changes = Math.min(opponentScore, gamesPlayed - 1);
  return 1 + changes;
}

/** Valide les équipes saisies avec le score et le format FT du match. */
export function validateMatchTeams(
  raw: unknown,
  bestOf: number,
  score1: number,
  score2: number,
):
  | { ok: true; data: MatchCharacterTeamsInput }
  | { ok: false; message: string } {
  const parsed = matchCharacterTeamsSchema.safeParse(raw ?? { player1: [], player2: [] });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Équipes invalides." };
  }

  const { player1, player2 } = parsed.data;
  const hasAny = player1.length > 0 || player2.length > 0;
  if (hasAny && (player1.length === 0 || player2.length === 0)) {
    return {
      ok: false,
      message: "Renseigne au moins une équipe pour chaque joueur, ou aucune pour les deux.",
    };
  }

  const max1 = maxMatchTeamsForSide(bestOf, score1, score2);
  const max2 = maxMatchTeamsForSide(bestOf, score2, score1);
  if (player1.length > max1 || player2.length > max2) {
    return {
      ok: false,
      message:
        `Trop d'équipes pour ce score : 1 équipe de départ + 1 équipe après chaque défaite ` +
        `suivie d'une manche jouée (maximum ${max1} pour Joueur 1, ${max2} pour Joueur 2).`,
    };
  }

  return { ok: true, data: parsed.data };
}
