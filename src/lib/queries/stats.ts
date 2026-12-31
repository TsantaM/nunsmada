import { io } from "next/cache";
import { and, asc, eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { getPlayerMajorPoints, type PlayerMajorPoints } from "@/lib/queries/major-points";
import { getPlayerPodiums, type PlayerPodiumBadge } from "@/lib/queries/podiums";
import { formatPlayerDisplayName, stripTeamPrefix } from "@/lib/team-names";
import type { Platform, Role, TournamentFormat, TournamentStatus } from "@/db/schema/shared";

export type PlayerHistoryEntry = {
  tournamentSlug: string;
  tournamentName: string;
  startDate: Date;
  status: TournamentStatus;
  format: TournamentFormat;
  bestOf: number;
  platform: Platform;
  seed: number | null;
};

export type OrganizedTournamentEntry = {
  tournamentSlug: string;
  tournamentName: string;
  startDate: Date;
  status: TournamentStatus;
  format: TournamentFormat;
};

export type PlayerProfileData = {
  username: string;
  /** Pseudo brut (sans préfixe d'équipe), pour l'initiale de l'avatar. */
  pseudo: string;
  displayName: string;
  team: { slug: string; name: string; tag: string } | null;
  platform: Platform;
  role: Role;
  memberSince: Date;
  stats: {
    tournamentsRegistered: number;
    tournamentsPlayed: number;
    wins: number;
    matchesPlayed: number;
    winRate: number | null;
  };
  history: PlayerHistoryEntry[];
  organized: OrganizedTournamentEntry[];
  majorPoints: PlayerMajorPoints;
  podiums: PlayerPodiumBadge[];
};

export async function getPlayerProfile(rawUsername: string): Promise<PlayerProfileData | null> {
  await io();
  const [player] = await db
    .select({
      id: schema.user.id,
      username: schema.user.username,
      name: schema.user.name,
      displayUsername: schema.user.displayUsername,
      teamTag: schema.user.teamTag,
      teamSlug: schema.teams.slug,
      teamName: schema.teams.name,
      platform: schema.user.platform,
      role: schema.user.role,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .leftJoin(schema.teams, eq(schema.user.teamId, schema.teams.id))
    .where(eq(schema.user.username, stripTeamPrefix(rawUsername).toLowerCase()))
    .limit(1);

  if (!player) return null;

  const rows = await db
    .select({
      slug: schema.tournaments.slug,
      name: schema.tournaments.name,
      startDate: schema.tournaments.startDate,
      status: schema.tournaments.status,
      format: schema.tournaments.format,
      bestOf: schema.tournaments.bestOf,
      platform: schema.tournamentParticipants.platform,
      seed: schema.tournamentParticipants.seed,
    })
    .from(schema.tournamentParticipants)
    .innerJoin(schema.tournaments, eq(schema.tournamentParticipants.tournamentId, schema.tournaments.id))
    .where(eq(schema.tournamentParticipants.userId, player.id))
    .orderBy(asc(schema.tournaments.startDate));

  const history: PlayerHistoryEntry[] = rows.map((r) => ({
    tournamentSlug: r.slug,
    tournamentName: r.name,
    startDate: r.startDate,
    status: r.status as TournamentStatus,
    format: r.format as TournamentFormat,
    bestOf: r.bestOf,
    platform: r.platform as Platform,
    seed: r.seed,
  }));

  const tournamentsPlayed = history.filter(
    (h) => h.status === "in_progress" || h.status === "completed",
  ).length;

  const playedMatches = await db
    .select({
      winnerId: schema.matches.winnerId,
      score1: schema.matches.score1,
      score2: schema.matches.score2,
    })
    .from(schema.matches)
    .where(
      and(
        eq(schema.matches.status, "completed"),
        or(eq(schema.matches.player1Id, player.id), eq(schema.matches.player2Id, player.id)),
      ),
    );

  const wins = playedMatches.filter((m) => m.winnerId === player.id).length;
  const matchesPlayed = playedMatches.length;

  const organizedRows = await db
    .select({
      slug: schema.tournaments.slug,
      name: schema.tournaments.name,
      startDate: schema.tournaments.startDate,
      status: schema.tournaments.status,
      format: schema.tournaments.format,
    })
    .from(schema.tournaments)
    .where(eq(schema.tournaments.organizerId, player.id))
    .orderBy(asc(schema.tournaments.startDate));

  const role = (player.role === "organizer" || player.role === "admin"
    ? player.role
    : "player") as Role;

  const pseudo = stripTeamPrefix(player.displayUsername ?? player.name);

  return {
    username: player.username ?? stripTeamPrefix(rawUsername),
    pseudo,
    displayName: formatPlayerDisplayName(pseudo, player.teamTag),
    team:
      player.teamSlug && player.teamName && player.teamTag
        ? { slug: player.teamSlug, name: player.teamName, tag: player.teamTag }
        : null,
    platform: (player.platform ?? "pc") as Platform,
    role,
    memberSince: player.createdAt,
    stats: {
      tournamentsRegistered: history.length,
      tournamentsPlayed,
      wins,
      matchesPlayed,
      winRate: matchesPlayed > 0 ? wins / matchesPlayed : null,
    },
    history,
    podiums: await getPlayerPodiums(player.id),
    majorPoints: role === "player" ? await getPlayerMajorPoints(player.id) : {
      currentYear: new Date().getFullYear(),
      years: [],
      awards: [],
    },
    organized: organizedRows.map((r) => ({
      tournamentSlug: r.slug,
      tournamentName: r.name,
      startDate: r.startDate,
      status: r.status as TournamentStatus,
      format: r.format as TournamentFormat,
    })),
  };
}
