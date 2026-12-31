import { io } from "next/cache";
import { asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getTournamentBySlug } from "@/lib/queries/tournaments";
import { getCharacters } from "@/lib/characters";
import { buildRoster, GUEST_PREFIX } from "@/lib/participants";
import { formatPlayerDisplayName } from "@/lib/team-names";
import type { MatchCharacterTeams } from "@/lib/match-teams";
import type { BracketSide, MatchStatus, TournamentFormat, TournamentStatus } from "@/db/schema/shared";

export type BracketPlayer = {
  id: string;
  username: string | null;
  displayName: string;
};

export type BracketMatch = {
  id: string;
  bracketSide: BracketSide;
  round: number;
  matchNumber: number;
  bestOf: number;
  status: MatchStatus;
  player1: BracketPlayer | null;
  player2: BracketPlayer | null;
  winnerId: string | null;
  score1: number | null;
  score2: number | null;
  characterTeams: MatchCharacterTeams;
  slot1Bye: boolean;
  slot2Bye: boolean;
  nextMatchId: string | null;
  nextSlot: number | null;
  loserNextMatchId: string | null;
  loserNextSlot: number | null;
};

export type BracketData = {
  tournament: {
    id: string;
    slug: string;
    name: string;
    isMajor: boolean;
    majorPointsFinalizedAt: Date | null;
    format: TournamentFormat;
    roundRobinRounds: number | null;
    status: TournamentStatus;
    bestOf: number;
    finalsBestOf: number;
    organizerId: string;
    bracketGeneratedAt: Date | null;
    customBracket: boolean;
  };
  matches: BracketMatch[];
  participants: BracketPlayer[];
  upperRounds: number;
  lowerRounds: number;
};

export async function getTournamentBracket(slug: string): Promise<BracketData | null> {
  await io();
  const tournament = await getTournamentBySlug(slug);
  if (!tournament) return null;

  // Les identifiants des matchs peuvent être soit un user.id, soit "guest:<participantId>".
  const roster = buildRoster(
    tournament.participants.map((p) => ({
      id: p.id,
      userId: p.userId,
      guestName: p.guestName,
      username: p.username,
      displayUsername: p.rawDisplayName,
      teamTag: p.teamTag,
    })),
  );
  // Compatibilité avec d'anciens matchs dont les IDs étaient des user.id hors liste de participants.
  const legacyUsers = db.select().from(schema.user).all();
  for (const u of legacyUsers) {
    if (!roster.has(u.id)) {
      roster.set(u.id, {
        id: u.id,
        username: u.username,
        displayName: formatPlayerDisplayName(u.displayUsername ?? u.name, u.teamTag),
        isGuest: false,
      });
    }
  }

  const rows = await db
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.tournamentId, tournament.id))
    .orderBy(asc(schema.matches.bracketSide), asc(schema.matches.round), asc(schema.matches.matchNumber));

  const teamRows = rows.length
    ? db
        .select()
        .from(schema.matchCharacterTeams)
        .where(inArray(schema.matchCharacterTeams.matchId, rows.map((r) => r.id)))
        .orderBy(asc(schema.matchCharacterTeams.teamOrder))
        .all()
    : [];
  const rawTeamsByMatch = new Map<string, { player1: string[][]; player2: string[][] }>();
  for (const row of teamRows) {
    let ids: string[] = [];
    try {
      const parsed: unknown = JSON.parse(row.characterIds);
      if (Array.isArray(parsed)) {
        ids = parsed.filter((v): v is string => typeof v === "string");
      }
    } catch {
      ids = [];
    }
    const entry = rawTeamsByMatch.get(row.matchId) ?? { player1: [], player2: [] };
    const list = row.side === "player2" ? entry.player2 : entry.player1;
    list[Math.max(0, row.teamOrder - 1)] = ids;
    rawTeamsByMatch.set(row.matchId, entry);
  }

  const toBracketPlayer = (id: string | null) => {
    if (!id) return null;
    const p = roster.get(id);
    return p ? { id: p.id, username: p.username, displayName: p.displayName } : null;
  };

  const matches: BracketMatch[] = rows.map((r) => {
    const raw = rawTeamsByMatch.get(r.id);
    const characterTeams: MatchCharacterTeams = {
      player1: (raw?.player1 ?? []).map((ids) => getCharacters(ids)),
      player2: (raw?.player2 ?? []).map((ids) => getCharacters(ids)),
    };
    return {
      id: r.id,
      bracketSide: r.bracketSide as BracketSide,
      round: r.round,
      matchNumber: r.matchNumber,
      bestOf: r.bestOf,
      status: r.status as MatchStatus,
      winnerId: r.winnerId,
      score1: r.score1,
      score2: r.score2,
      characterTeams,
      slot1Bye: r.slot1Bye,
      slot2Bye: r.slot2Bye,
      nextMatchId: r.nextMatchId,
      nextSlot: r.nextSlot,
      loserNextMatchId: r.loserNextMatchId,
      loserNextSlot: r.loserNextSlot,
      player1: toBracketPlayer(r.player1Id),
      player2: toBracketPlayer(r.player2Id),
    };
  });

  const upperRounds = Math.max(0, ...matches.filter((m) => m.bracketSide === "upper").map((m) => m.round));
  const lowerRounds = Math.max(0, ...matches.filter((m) => m.bracketSide === "lower").map((m) => m.round));

  return {
    tournament: {
      id: tournament.id,
      slug: tournament.slug,
      name: tournament.name,
      isMajor: tournament.isMajor,
      majorPointsFinalizedAt: tournament.majorPointsFinalizedAt,
      format: tournament.format,
      roundRobinRounds: tournament.roundRobinRounds,
      status: tournament.status,
      bestOf: tournament.bestOf,
      finalsBestOf: tournament.finalsBestOf,
      organizerId: tournament.organizerId,
      bracketGeneratedAt: tournament.bracketGeneratedAt,
      customBracket: tournament.customBracket,
    },
    matches,
    participants: tournament.participants.map((p) => ({
      id: p.isGuest ? `${GUEST_PREFIX}${p.id}` : (p.userId ?? p.id),
      username: p.username,
      displayName: p.displayName,
    })),
    upperRounds,
    lowerRounds,
  };
}
