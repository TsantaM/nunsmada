import { io } from "next/cache";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getPointsYear } from "@/lib/points";
import { formatPlayerDisplayName } from "@/lib/team-names";

export type YearlyPointsEntry = {
  year: number;
  totalPoints: number;
  majorsPlayed: number;
};

export type MajorAwardHistoryEntry = {
  tournamentSlug: string;
  tournamentName: string;
  startDate: Date;
  year: number;
  rank: number;
  matchPoints: number;
  placementBonus: number;
  totalPoints: number;
};

export type PlayerMajorPoints = {
  currentYear: number;
  years: YearlyPointsEntry[];
  awards: MajorAwardHistoryEntry[];
};

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  totalPoints: number;
  majorsPlayed: number;
};

/** Totaux annuels + historique détaillé d'un joueur (années précédentes conservées). */
export async function getPlayerMajorPoints(userId: string): Promise<PlayerMajorPoints> {
  await io();
  const yearly = await db
    .select({
      year: schema.playerYearlyPoints.year,
      totalPoints: schema.playerYearlyPoints.totalPoints,
      majorsPlayed: schema.playerYearlyPoints.majorsPlayed,
    })
    .from(schema.playerYearlyPoints)
    .where(eq(schema.playerYearlyPoints.userId, userId))
    .orderBy(desc(schema.playerYearlyPoints.year));

  const awards = await db
    .select({
      tournamentSlug: schema.tournaments.slug,
      tournamentName: schema.tournaments.name,
      startDate: schema.tournaments.startDate,
      year: schema.majorPointAwards.year,
      rank: schema.majorPointAwards.rank,
      matchPoints: schema.majorPointAwards.matchPoints,
      placementBonus: schema.majorPointAwards.placementBonus,
      totalPoints: schema.majorPointAwards.totalPoints,
    })
    .from(schema.majorPointAwards)
    .innerJoin(schema.tournaments, eq(schema.majorPointAwards.tournamentId, schema.tournaments.id))
    .where(eq(schema.majorPointAwards.userId, userId))
    .orderBy(desc(schema.tournaments.startDate));

  return {
    currentYear: getPointsYear(),
    years: yearly,
    awards,
  };
}

/**
 * Classement des joueurs pour une saison (année civile).
 * Tous les comptes joueurs apparaissent, même à 0 point, afin que la recherche
 * et la position du joueur courant fonctionnent dès l'ouverture des inscriptions.
 */
export async function getMajorLeaderboard(year?: number): Promise<{
  year: number;
  availableYears: number[];
  entries: LeaderboardEntry[];
}> {
  await io();
  const targetYear = year ?? getPointsYear();
  const allYears = await db
    .selectDistinct({ year: schema.playerYearlyPoints.year })
    .from(schema.playerYearlyPoints)
    .orderBy(desc(schema.playerYearlyPoints.year));

  const rows = await db
    .select({
      userId: schema.user.id,
      username: schema.user.username,
      displayName: schema.user.displayUsername,
      userName: schema.user.name,
      teamTag: schema.user.teamTag,
      totalPoints: schema.playerYearlyPoints.totalPoints,
      majorsPlayed: schema.playerYearlyPoints.majorsPlayed,
    })
    .from(schema.user)
    .leftJoin(
      schema.playerYearlyPoints,
      and(
        eq(schema.playerYearlyPoints.userId, schema.user.id),
        eq(schema.playerYearlyPoints.year, targetYear),
      ),
    )
    .where(eq(schema.user.role, "player"))
    .orderBy(
      desc(schema.playerYearlyPoints.totalPoints),
      desc(schema.playerYearlyPoints.majorsPlayed),
      asc(schema.user.displayUsername),
      asc(schema.user.username),
    );

  return {
    year: targetYear,
    availableYears: allYears.map((r) => r.year),
    entries: rows.map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      username: r.username ?? r.userId,
      displayName: formatPlayerDisplayName(r.displayName ?? r.userName, r.teamTag),
      totalPoints: r.totalPoints ?? 0,
      majorsPlayed: r.majorsPlayed ?? 0,
    })),
  };
}
