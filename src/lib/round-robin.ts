import type { PlannedMatch } from "@/lib/brackets";
import type { MatchStatus } from "@/db/schema/shared";

export type RoundRobinMatchStatus = { round: number; status: MatchStatus };

export const MAX_ROUND_ROBIN_ROUNDS = 255;

/**
 * Nombre de tours nécessaires pour que chaque joueur affronte chacun une fois :
 * N pairs -> N - 1 tours ; N impairs -> N tours (un BYE par tour).
 */
export function fullCycleRounds(playerCount: number): number {
  if (playerCount < 2) return 0;
  return playerCount % 2 === 0 ? playerCount - 1 : playerCount;
}

/** Plafond de tours configurable pour un Round Robin simple. */
export function maxRoundRobinRounds(playerCount: number): number {
  return Math.min(MAX_ROUND_ROBIN_ROUNDS, Math.max(1, fullCycleRounds(playerCount)));
}

/** résout le nombre de tours cible (NULL = Round Robin complet). */
export function resolveRoundRobinTarget(
  configured: number | null,
  playerCount: number,
): number {
  const max = maxRoundRobinRounds(playerCount);
  if (configured === null) return max;
  return Math.min(Math.max(1, configured), max);
}

/**
 * Planifie UN SEUL tour selon la méthode du cercle (rotation des joueurs autour
 * d'un point fixe). L'ordre des joueurs est celui tiré au sort au démarrage.
 * Les tours suivants ne sont jamais construits à l'avance : les adversaires
 * restent inconnus jusqu'à la fin du tour en cours.
 */
export function buildRoundRobinRoundPlan(
  playerIds: string[],
  round: number,
  bestOf: number,
): PlannedMatch[] {
  const count = playerIds.length;
  if (count < 2 || round < 1 || round > fullCycleRounds(count)) return [];

  const ring: Array<string | null> = [...playerIds];
  if (count % 2 === 1) ring.push(null); // Joker : un joueur est exempt ce tour-ci.
  const size = ring.length;
  const rotation = (round - 1) % (size - 1);
  const rotated: Array<string | null> = [ring[0]];
  for (let i = 1; i < size; i++) {
    rotated.push(ring[1 + ((i - 1 + rotation) % (size - 1))]);
  }

  const plan: PlannedMatch[] = [];
  for (let i = 0; i < size / 2; i++) {
    plan.push({
      id: `rr-${round}-${i + 1}`,
      bracketSide: "round_robin",
      round,
      matchNumber: i + 1,
      bestOf,
      sources: [
        { type: "player", playerId: rotated[i] ?? null },
        { type: "player", playerId: rotated[size - 1 - i] ?? null },
      ],
      nextMatchId: null,
      nextSlot: null,
      loserNextMatchId: null,
      loserNextSlot: null,
    });
  }
  return plan;
}

/** État d'avancement déduit des matchs réellement générés en base. */
export function getRoundRobinProgress(matches: RoundRobinMatchStatus[], targetRounds: number) {
  const byRound = new Map<number, RoundRobinMatchStatus[]>();
  for (const match of matches) {
    const list = byRound.get(match.round) ?? [];
    list.push(match);
    byRound.set(match.round, list);
  }

  const generatedRounds = Math.max(0, ...byRound.keys());
  let completedRounds = 0;
  for (let round = 1; round <= generatedRounds; round++) {
    const list = byRound.get(round) ?? [];
    if (
      list.length === 0 ||
      !list.every((m) => m.status === "completed" || m.status === "bye")
    ) {
      break;
    }
    completedRounds = round;
  }

  return {
    byRound,
    generatedRounds,
    completedRounds,
    finished: targetRounds > 0 && completedRounds >= targetRounds,
    /** Prochain tour à révéler / jouer. */
    nextRound: Math.min(generatedRounds + 1, targetRounds),
  };
}

/** Libellé court du paramètre de tours (pour les badges et les cartes). */
export function formatRoundRobinRounds(
  roundRobinRounds: number | null,
  playerCount: number,
): string {
  const cycle = maxRoundRobinRounds(playerCount);
  if (roundRobinRounds === null) {
    return `Complet · ${cycle} tour${cycle > 1 ? "s" : ""}`;
  }
  return `${Math.min(roundRobinRounds, cycle)} tour${Math.min(roundRobinRounds, cycle) > 1 ? "s" : ""}`;
}
