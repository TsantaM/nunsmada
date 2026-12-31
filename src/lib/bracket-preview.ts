import { buildBracketPlan, type SlotSource } from "@/lib/brackets";
import { buildRoundRobinRoundPlan } from "@/lib/round-robin";
import { EMPTY_MATCH_TEAMS } from "@/lib/match-teams";
import type { BracketData, BracketMatch, BracketPlayer } from "@/lib/queries/brackets";
import type { TournamentFormat, TournamentStatus } from "@/db/schema/shared";

/**
 * Construit un `BracketData` en mémoire, sans écriture en base, à partir de l'ordre
 * actuel des inscrits (ou des cases personnalisées enregistrées). Permet de réutiliser
 * exactement le même composant `BracketView` en mode lecture seule avant le démarrage.
 */
export function buildPreviewBracketData(input: {
  tournamentId: string;
  slug: string;
  name: string;
  isMajor: boolean;
  majorPointsFinalizedAt?: Date | null;
  format: TournamentFormat;
  roundRobinRounds?: number | null;
  status: TournamentStatus;
  bestOf: number;
  finalsBestOf: number;
  organizerId: string;
  customBracket: boolean;
  customBracketSlots?: Array<string | null> | null;
  /** Participants triés par seed (puis date d'inscription). */
  participants: BracketPlayer[];
}): BracketData | null {
  const { participants, format, bestOf, finalsBestOf, customBracket, customBracketSlots } = input;
  if (participants.length < 2) return null;

  const customRound1Slots =
    customBracket && customBracketSlots?.length ? customBracketSlots : undefined;

  const plan =
    format === "round_robin"
      ? buildRoundRobinRoundPlan(
          participants.map((p) => p.id),
          1,
          bestOf,
        )
      : buildBracketPlan({
          participants: participants.map((p, index) => ({ userId: p.id, seed: index + 1 })),
          format,
          regularBestOf: bestOf,
          finalsBestOf,
          customRound1Slots,
        });
  if (plan.length === 0) return null;

  const roster = new Map(participants.map((p) => [p.id, p]));
  const resolvePlayer = (source: SlotSource): BracketPlayer | null =>
    source.type === "player" && source.playerId ? (roster.get(source.playerId) ?? null) : null;

  const matches: BracketMatch[] = plan.map((m) => ({
    id: m.id,
    bracketSide: m.bracketSide,
    round: m.round,
    matchNumber: m.matchNumber,
    bestOf: m.bestOf,
    status: "pending",
    player1: resolvePlayer(m.sources[0]),
    player2: resolvePlayer(m.sources[1]),
    winnerId: null,
    score1: null,
    score2: null,
    characterTeams: EMPTY_MATCH_TEAMS,
    slot1Bye: m.sources[0].type === "player" && m.sources[0].playerId === null,
    slot2Bye: m.sources[1].type === "player" && m.sources[1].playerId === null,
    nextMatchId: m.nextMatchId,
    nextSlot: m.nextSlot,
    loserNextMatchId: m.loserNextMatchId,
    loserNextSlot: m.loserNextSlot,
  }));

  // Propage les BYE en mémoire comme `checkAutoBye` le fait à la génération réelle.
  const byId = new Map(matches.map((m) => [m.id, m]));
  const plannedById = new Map(plan.map((m) => [m.id, m]));
  const setSlot = (matchId: string | null, slot: number | null, player: BracketPlayer | null) => {
    if (!matchId || !slot) return;
    const target = byId.get(matchId);
    if (!target) return;
    if (slot === 1) {
      target.player1 = player;
      target.slot1Bye = player === null;
    } else {
      target.player2 = player;
      target.slot2Bye = player === null;
    }
  };

  let changed = true;
  let guard = 0;
  while (changed && guard++ < 200) {
    changed = false;
    for (const match of matches) {
      if (match.status === "bye" || match.status === "completed") continue;
      if (!((match.slot1Bye && match.player2) || (match.slot2Bye && match.player1))) continue;
      const winner = match.slot1Bye ? match.player2 : match.player1;
      match.status = "bye";
      match.winnerId = winner?.id ?? null;
      const planned = plannedById.get(match.id);
      if (planned) {
        setSlot(planned.nextMatchId, planned.nextSlot, winner);
        setSlot(planned.loserNextMatchId, planned.loserNextSlot, null);
      }
      changed = true;
    }
  }

  return {
    tournament: {
      id: input.tournamentId,
      slug: input.slug,
      name: input.name,
      isMajor: input.isMajor,
      majorPointsFinalizedAt: input.majorPointsFinalizedAt ?? null,
      format,
      roundRobinRounds: input.roundRobinRounds ?? null,
      status: input.status,
      bestOf,
      finalsBestOf,
      organizerId: input.organizerId,
      bracketGeneratedAt: null,
      customBracket,
    },
    matches,
    participants,
    upperRounds: Math.max(0, ...matches.filter((m) => m.bracketSide === "upper").map((m) => m.round)),
    lowerRounds: Math.max(0, ...matches.filter((m) => m.bracketSide === "lower").map((m) => m.round)),
  };
}
