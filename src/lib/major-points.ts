import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { buildRoster, GUEST_PREFIX } from "@/lib/participants";
import {
  getPlacementBonus,
  getPointsYear,
  LOSER_LOSS_POINTS,
  LOSER_WIN_POINTS,
  STARTING_POINTS,
  WINNER_LOSS_POINTS,
  WINNER_WIN_POINTS,
} from "@/lib/points";
import { computeFinalStandings } from "@/lib/standings";
import { EMPTY_MATCH_TEAMS } from "@/lib/match-teams";
import type { BracketMatch } from "@/lib/queries/brackets";
import type { BracketSide } from "@/db/schema/shared";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Finalise une fois pour toutes les points d'un Major terminé.
 * Met à jour le total cumulé de l'année civile du tournoi (sans toucher aux
 * années précédentes, qui restent consultables) et écrit le détail des awards.
 */
export function finalizeMajorPointsInTx(tx: Tx, tournamentId: string): number {
  const [tournament] = tx
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, tournamentId))
    .limit(1)
    .all();

  if (!tournament || !tournament.isMajor || tournament.status !== "completed") return 0;
  if (tournament.majorPointsFinalizedAt) return 0;

  const [dbMatches, dbParticipants] = [
    tx.select().from(schema.matches).where(eq(schema.matches.tournamentId, tournamentId)).all(),
    tx
      .select()
      .from(schema.tournamentParticipants)
      .where(eq(schema.tournamentParticipants.tournamentId, tournamentId))
      .all(),
  ];

  const teamTags = new Map<string, string | null>();
  const participantUserIds = dbParticipants
    .map((p) => p.userId)
    .filter((id): id is string => Boolean(id));
  if (participantUserIds.length > 0) {
    const rows = tx
      .select({ id: schema.user.id, teamTag: schema.user.teamTag })
      .from(schema.user)
      .where(inArray(schema.user.id, participantUserIds))
      .all();
    for (const r of rows) teamTags.set(r.id, r.teamTag);
  }

  const roster = buildRoster(
    dbParticipants.map((p) => ({
      id: p.id,
      userId: p.userId,
      guestName: p.guestName,
      teamTag: p.userId ? (teamTags.get(p.userId) ?? null) : null,
    })),
  );
  const rosterByKey = new Map(roster);

  const upperCount = dbMatches.filter((m) => m.bracketSide === "upper").length;
  const upperRounds = upperCount > 0 ? Math.log2(upperCount * 2) : 1;

  const bracketMatches: BracketMatch[] = dbMatches.map((m) => ({
    id: m.id,
    bracketSide: m.bracketSide as BracketSide,
    round: m.round,
    matchNumber: m.matchNumber,
    bestOf: m.bestOf,
    status: m.status as BracketMatch["status"],
    player1: m.player1Id ? (rosterByKey.get(m.player1Id) ?? null) : null,
    player2: m.player2Id ? (rosterByKey.get(m.player2Id) ?? null) : null,
    winnerId: m.winnerId,
    score1: m.score1,
    score2: m.score2,
    characterTeams: EMPTY_MATCH_TEAMS,
    slot1Bye: m.slot1Bye,
    slot2Bye: m.slot2Bye,
    nextMatchId: m.nextMatchId,
    nextSlot: m.nextSlot,
    loserNextMatchId: m.loserNextMatchId,
    loserNextSlot: m.loserNextSlot,
  }));

  const participants = [...roster.values()];
  const standings = computeFinalStandings(
    bracketMatches,
    participants,
    upperRounds,
    tournament.format as "single_elimination" | "double_elimination",
  );

  // Signature locale : on veut les user IDs réels, pas les clés de roster.
  const userIdByKey = new Map<string, string>();
  for (const p of dbParticipants) {
    if (p.userId) userIdByKey.set(p.userId, p.userId);
  }

  const awards = standings
    .filter((entry) => !entry.player.id.startsWith(GUEST_PREFIX))
    .map((entry) => {
      const userId = userIdByKey.get(entry.player.id);
      if (!userId) return null;

      let matchPoints = STARTING_POINTS;
      for (const match of bracketMatches) {
        if (match.status !== "completed" || !match.winnerId) continue;
        if (match.bracketSide === "grand_final") continue;
        const loser = [match.player1?.id, match.player2?.id].find(
          (id) => id !== null && id !== match.winnerId,
        );
        if (match.winnerId !== entry.player.id && loser !== entry.player.id) continue;
        const isWinnerSide = match.bracketSide === "upper";
        matchPoints +=
          match.winnerId === entry.player.id
            ? isWinnerSide
              ? WINNER_WIN_POINTS
              : LOSER_WIN_POINTS
            : isWinnerSide
              ? WINNER_LOSS_POINTS
              : LOSER_LOSS_POINTS;
      }

      const placementBonus = getPlacementBonus(entry.rank);
      return {
        id: crypto.randomUUID(),
        tournamentId,
        userId,
        year: getPointsYear(tournament.startDate),
        rank: entry.rank,
        matchPoints,
        placementBonus,
        totalPoints: matchPoints + placementBonus,
        createdAt: new Date(),
      };
    })
    .filter((a): a is NonNullable<typeof a> => a !== null);

  const now = new Date();
  for (const award of awards) {
    tx.insert(schema.majorPointAwards).values(award).run();

    const [existing] = tx
      .select()
      .from(schema.playerYearlyPoints)
      .where(
        and(
          eq(schema.playerYearlyPoints.userId, award.userId),
          eq(schema.playerYearlyPoints.year, award.year),
        ),
      )
      .limit(1)
      .all();

    if (existing) {
      tx.update(schema.playerYearlyPoints)
        .set({
          totalPoints: existing.totalPoints + award.totalPoints,
          majorsPlayed: existing.majorsPlayed + 1,
          updatedAt: now,
        })
        .where(eq(schema.playerYearlyPoints.id, existing.id))
        .run();
    } else {
      tx.insert(schema.playerYearlyPoints)
        .values({
          id: crypto.randomUUID(),
          userId: award.userId,
          year: award.year,
          totalPoints: award.totalPoints,
          majorsPlayed: 1,
          updatedAt: now,
        })
        .run();
    }
  }

  tx.update(schema.tournaments)
    .set({ majorPointsFinalizedAt: now, updatedAt: now })
    .where(eq(schema.tournaments.id, tournamentId))
    .run();

  return awards.length;
}

/** Lit le détail des points attribués pour un Major (pour l'affichage du classement final). */
export async function getMajorPointAwards(tournamentId: string) {
  const rows = await db
    .select({
      userId: schema.majorPointAwards.userId,
      rank: schema.majorPointAwards.rank,
      matchPoints: schema.majorPointAwards.matchPoints,
      placementBonus: schema.majorPointAwards.placementBonus,
      totalPoints: schema.majorPointAwards.totalPoints,
    })
    .from(schema.majorPointAwards)
    .where(eq(schema.majorPointAwards.tournamentId, tournamentId))
    .orderBy(asc(schema.majorPointAwards.rank));
  return new Map(rows.map((r) => [r.userId, r]));
}
