import { io } from "next/cache";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { buildRoster } from "@/lib/participants";
import { getPointsYear } from "@/lib/points";
import { computeFinalStandings, computeRoundRobinStandings } from "@/lib/standings";
import type { BracketMatch, BracketPlayer } from "@/lib/queries/brackets";
import type { BracketSide, MatchStatus, TournamentFormat } from "@/db/schema/shared";

export type PlayerPodiumBadge = {
  tournamentSlug: string;
  tournamentName: string;
  startDate: Date;
  year: number;
  rank: 1 | 2 | 3;
  /** Libellé du badge, ex. « Top 2 Moor1ng 2026 ». */
  label: string;
};

/**
 * Badges de palmarès d'un joueur : chaque classement dans le top 3 d'un tournoi
 * terminé (Major ou non, élimination directe / double élimination / Round Robin).
 * Le rang est déduit du classement final officiel du bracket.
 */
export async function getPlayerPodiums(userId: string): Promise<PlayerPodiumBadge[]> {
  await io();

  const tournaments = await db
    .select({
      id: schema.tournaments.id,
      slug: schema.tournaments.slug,
      name: schema.tournaments.name,
      startDate: schema.tournaments.startDate,
      format: schema.tournaments.format,
    })
    .from(schema.tournamentParticipants)
    .innerJoin(schema.tournaments, eq(schema.tournamentParticipants.tournamentId, schema.tournaments.id))
    .where(
      and(
        eq(schema.tournamentParticipants.userId, userId),
        eq(schema.tournaments.status, "completed"),
      ),
    )
    .orderBy(asc(schema.tournaments.startDate));

  if (tournaments.length === 0) return [];
  const tournamentIds = tournaments.map((t) => t.id);

  const participantRows = await db
    .select({
      tournamentId: schema.tournamentParticipants.tournamentId,
      id: schema.tournamentParticipants.id,
      userId: schema.tournamentParticipants.userId,
      guestName: schema.tournamentParticipants.guestName,
      username: schema.user.username,
      displayUsername: schema.user.displayUsername,
      name: schema.user.name,
      teamTag: schema.user.teamTag,
    })
    .from(schema.tournamentParticipants)
    .leftJoin(schema.user, eq(schema.tournamentParticipants.userId, schema.user.id))
    .where(inArray(schema.tournamentParticipants.tournamentId, tournamentIds))
    .all();

  const matchRows = await db
    .select()
    .from(schema.matches)
    .where(inArray(schema.matches.tournamentId, tournamentIds))
    .all();

  const participantsByTournament = new Map<string, typeof participantRows>();
  for (const row of participantRows) {
    const list = participantsByTournament.get(row.tournamentId) ?? [];
    list.push(row);
    participantsByTournament.set(row.tournamentId, list);
  }

  const matchesByTournament = new Map<string, typeof matchRows>();
  for (const row of matchRows) {
    const list = matchesByTournament.get(row.tournamentId) ?? [];
    list.push(row);
    matchesByTournament.set(row.tournamentId, list);
  }

  const badges: PlayerPodiumBadge[] = [];

  for (const tournament of tournaments) {
    const roster = buildRoster(participantsByTournament.get(tournament.id) ?? []);
    const participants: BracketPlayer[] = [...roster.values()];
    const rows = matchesByTournament.get(tournament.id) ?? [];
    const matches: BracketMatch[] = rows.map((m) => ({
      id: m.id,
      bracketSide: m.bracketSide as BracketSide,
      round: m.round,
      matchNumber: m.matchNumber,
      bestOf: m.bestOf,
      status: m.status as MatchStatus,
      player1: m.player1Id ? (roster.get(m.player1Id) ?? null) : null,
      player2: m.player2Id ? (roster.get(m.player2Id) ?? null) : null,
      winnerId: m.winnerId,
      score1: m.score1,
      score2: m.score2,
      characterTeams: { player1: [], player2: [] },
      slot1Bye: m.slot1Bye,
      slot2Bye: m.slot2Bye,
      nextMatchId: m.nextMatchId,
      nextSlot: m.nextSlot,
      loserNextMatchId: m.loserNextMatchId,
      loserNextSlot: m.loserNextSlot,
    }));

    const upperRounds = Math.max(0, ...matches.filter((m) => m.bracketSide === "upper").map((m) => m.round));
    const format = tournament.format as TournamentFormat;
    const standings =
      format === "round_robin"
        ? computeRoundRobinStandings(matches, participants)
        : computeFinalStandings(matches, participants, upperRounds, format);

    const entry = standings.find((s) => s.player.id === userId);
    if (!entry || entry.rank > 3) continue;

    const year = getPointsYear(tournament.startDate);
    const eventName = tournament.name.includes(String(year))
      ? tournament.name
      : `${tournament.name} ${year}`;

    badges.push({
      tournamentSlug: tournament.slug,
      tournamentName: tournament.name,
      startDate: tournament.startDate,
      year,
      rank: entry.rank as 1 | 2 | 3,
      label: `Top ${entry.rank} ${eventName}`,
    });
  }

  return badges.sort(
    (a, b) => b.startDate.getTime() - a.startDate.getTime() || a.rank - b.rank,
  );
}
