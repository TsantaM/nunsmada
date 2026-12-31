import { io } from "next/cache";
import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Platform, TournamentFormat, TournamentStatus } from "@/db/schema/shared";
import type { TournamentFilters } from "@/lib/validations/tournament";
import { formatPlayerDisplayName } from "@/lib/team-names";

export type TournamentSummary = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  format: TournamentFormat;
  roundRobinRounds: number | null;
  bestOf: number;
  finalsBestOf: number;
  maxParticipants: number;
  unlimitedParticipants: boolean;
  isMajor: boolean;
  majorPointsFinalizedAt: Date | null;
  status: TournamentStatus;
  platform: string;
  startDate: Date;
  registrationClosesAt: Date | null;
  organizerName: string;
  organizerUsername: string | null;
  participantCount: number;
};

export type TournamentParticipant = {
  id: string;
  userId: string | null;
  username: string | null;
  /** Pseudo brut du compte (sans préfixe d'équipe), utilisé pour reconstruire le roster. */
  rawDisplayName: string;
  displayName: string;
  teamTag: string | null;
  guestName: string | null;
  isGuest: boolean;
  platform: Platform;
  seed: number | null;
  registeredAt: Date;
};

export type TournamentDetail = TournamentSummary & {
  rules: string | null;
  game: string;
  bracketGeneratedAt: Date | null;
  isMajor: boolean;
  majorPointsFinalizedAt: Date | null;
  customBracket: boolean;
  customBracketSlots: string | null;
  organizerId: string;
  organizerEmail: string;
  participants: TournamentParticipant[];
};

export function isRegistrationClosed(
  tournament: Pick<TournamentDetail, "status" | "bracketGeneratedAt" | "registrationClosesAt">,
) {
  return (
    tournament.status !== "open" ||
    Boolean(tournament.bracketGeneratedAt) ||
    Boolean(tournament.registrationClosesAt && tournament.registrationClosesAt.getTime() < Date.now())
  );
}

async function getParticipantCounts(ids: string[]) {
  if (ids.length === 0) return new Map<string, number>();
  const rows = await db
    .select({
      tournamentId: schema.tournamentParticipants.tournamentId,
      total: count(),
    })
    .from(schema.tournamentParticipants)
    .where(inArray(schema.tournamentParticipants.tournamentId, ids))
    .groupBy(schema.tournamentParticipants.tournamentId);
  return new Map(rows.map((r) => [r.tournamentId, r.total]));
}

export async function getTournaments(
  filters: TournamentFilters = { status: "all", format: "all", platform: "all" },
): Promise<TournamentSummary[]> {
  await io();
  const conditions = [];
  if (filters.status !== "all") {
    conditions.push(eq(schema.tournaments.status, filters.status));
  }
  if (filters.format !== "all") {
    conditions.push(eq(schema.tournaments.format, filters.format));
  }
  if (filters.platform !== "all") {
    conditions.push(eq(schema.tournaments.platform, filters.platform));
  }

  const rows = await db
    .select({
      id: schema.tournaments.id,
      isMajor: schema.tournaments.isMajor,
      majorPointsFinalizedAt: schema.tournaments.majorPointsFinalizedAt,
      slug: schema.tournaments.slug,
      name: schema.tournaments.name,
      description: schema.tournaments.description,
      format: schema.tournaments.format,
      roundRobinRounds: schema.tournaments.roundRobinRounds,
      bestOf: schema.tournaments.bestOf,
      finalsBestOf: schema.tournaments.finalsBestOf,
      maxParticipants: schema.tournaments.maxParticipants,
      unlimitedParticipants: schema.tournaments.unlimitedParticipants,
      status: schema.tournaments.status,
      platform: schema.tournaments.platform,
      startDate: schema.tournaments.startDate,
      registrationClosesAt: schema.tournaments.registrationClosesAt,
      organizerName: schema.user.name,
      organizerUsername: schema.user.username,
    })
    .from(schema.tournaments)
    .innerJoin(schema.user, eq(schema.tournaments.organizerId, schema.user.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(schema.tournaments.startDate));

  const counts = await getParticipantCounts(rows.map((r) => r.id));
  return rows.map((row) => ({
    ...row,
    isMajor: row.isMajor,
    majorPointsFinalizedAt: row.majorPointsFinalizedAt,
    format: row.format as TournamentFormat,
    status: row.status as TournamentStatus,
    participantCount: counts.get(row.id) ?? 0,
  }));
}

export async function getTournamentBySlug(slug: string): Promise<TournamentDetail | null> {
  await io();
  const [row] = await db
    .select({
      id: schema.tournaments.id,
      slug: schema.tournaments.slug,
      name: schema.tournaments.name,
      description: schema.tournaments.description,
      rules: schema.tournaments.rules,
      game: schema.tournaments.game,
      format: schema.tournaments.format,
      roundRobinRounds: schema.tournaments.roundRobinRounds,
      bestOf: schema.tournaments.bestOf,
      finalsBestOf: schema.tournaments.finalsBestOf,
      maxParticipants: schema.tournaments.maxParticipants,
      unlimitedParticipants: schema.tournaments.unlimitedParticipants,
      status: schema.tournaments.status,
      platform: schema.tournaments.platform,
      startDate: schema.tournaments.startDate,
      registrationClosesAt: schema.tournaments.registrationClosesAt,
      organizerId: schema.tournaments.organizerId,
      organizerName: schema.user.name,
      organizerUsername: schema.user.username,
      organizerEmail: schema.user.email,
      isMajor: schema.tournaments.isMajor,
      majorPointsFinalizedAt: schema.tournaments.majorPointsFinalizedAt,
      customBracket: schema.tournaments.customBracket,
      customBracketSlots: schema.tournaments.customBracketSlots,
      bracketGeneratedAt: schema.tournaments.bracketGeneratedAt,
    })
    .from(schema.tournaments)
    .innerJoin(schema.user, eq(schema.tournaments.organizerId, schema.user.id))
    .where(eq(schema.tournaments.slug, slug))
    .limit(1);

  if (!row) return null;

  const participants = await db
    .select({
      id: schema.tournamentParticipants.id,
      userId: schema.tournamentParticipants.userId,
      guestName: schema.tournamentParticipants.guestName,
      username: schema.user.username,
      displayName: schema.user.displayUsername,
      userName: schema.user.name,
      teamTag: schema.user.teamTag,
      platform: schema.tournamentParticipants.platform,
      seed: schema.tournamentParticipants.seed,
      registeredAt: schema.tournamentParticipants.registeredAt,
    })
    .from(schema.tournamentParticipants)
    .leftJoin(schema.user, eq(schema.tournamentParticipants.userId, schema.user.id))
    .where(eq(schema.tournamentParticipants.tournamentId, row.id))
    .orderBy(asc(schema.tournamentParticipants.registeredAt));

  return {
    ...row,
    format: row.format as TournamentFormat,
    status: row.status as TournamentStatus,
    participantCount: participants.length,
    participants: participants.map((p) => {
      const rawDisplayName = p.displayName ?? p.userName ?? p.username ?? p.guestName ?? "Joueur";
      return {
        id: p.id,
        userId: p.userId,
        username: p.username,
        guestName: p.guestName,
        isGuest: p.userId === null,
        platform: p.platform as Platform,
        seed: p.seed,
        registeredAt: p.registeredAt,
        rawDisplayName,
        displayName: formatPlayerDisplayName(rawDisplayName, p.teamTag),
        teamTag: p.teamTag ?? null,
      };
    }),
  };
}

export async function getTournamentsForUser(userId: string) {
  await io();
  const organized = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.organizerId, userId))
    .orderBy(desc(schema.tournaments.createdAt));

  const registeredRows = await db
    .select({
      id: schema.tournaments.id,
      slug: schema.tournaments.slug,
      name: schema.tournaments.name,
      description: schema.tournaments.description,
      format: schema.tournaments.format,
      roundRobinRounds: schema.tournaments.roundRobinRounds,
      bestOf: schema.tournaments.bestOf,
      finalsBestOf: schema.tournaments.finalsBestOf,
      maxParticipants: schema.tournaments.maxParticipants,
      unlimitedParticipants: schema.tournaments.unlimitedParticipants,
      isMajor: schema.tournaments.isMajor,
      majorPointsFinalizedAt: schema.tournaments.majorPointsFinalizedAt,
      status: schema.tournaments.status,
      platform: schema.tournaments.platform,
      startDate: schema.tournaments.startDate,
      registrationClosesAt: schema.tournaments.registrationClosesAt,
      organizerName: schema.user.name,
      organizerUsername: schema.user.username,
      seed: schema.tournamentParticipants.seed,
      registeredAt: schema.tournamentParticipants.registeredAt,
    })
    .from(schema.tournamentParticipants)
    .innerJoin(schema.tournaments, eq(schema.tournamentParticipants.tournamentId, schema.tournaments.id))
    .innerJoin(schema.user, eq(schema.tournaments.organizerId, schema.user.id))
    .where(eq(schema.tournamentParticipants.userId, userId))
    .orderBy(desc(schema.tournamentParticipants.registeredAt));

  const counts = await getParticipantCounts(registeredRows.map((r) => r.id));

  return {
    organized: organized.map((t) => ({
      ...t,
      format: t.format as TournamentFormat,
      status: t.status as TournamentStatus,
      participantCount: counts.get(t.id) ?? 0,
    })),
    registered: registeredRows.map((r) => ({
      ...r,
      format: r.format as TournamentFormat,
      status: r.status as TournamentStatus,
      participantCount: counts.get(r.id) ?? 0,
    })),
  };
}
