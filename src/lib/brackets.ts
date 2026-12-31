import type { BracketSide, MatchStatus, TournamentFormat } from "@/db/schema/shared";

export type SlotSource =
  | { type: "player"; playerId: string | null }
  | { type: "winner" | "loser"; matchId: string }
  | { type: "empty" };

export type PlannedMatch = {
  id: string;
  bracketSide: BracketSide;
  round: number;
  matchNumber: number;
  bestOf: number;
  sources: [SlotSource, SlotSource];
  nextMatchId: string | null;
  nextSlot: number | null;
  loserNextMatchId: string | null;
  loserNextSlot: number | null;
};

export function nextPowerOfTwo(n: number): number {
  let size = 2;
  while (size < n) size *= 2;
  return size;
}

/** Ordre de seeding standard : 1 vs N, 2 vs N-1, etc. */
export function seedOrder(size: number): number[] {
  let order = [1, 2];
  while (order.length < size) {
    const next: number[] = [];
    const mirror = 2 * order.length + 1;
    for (const seed of order) {
      next.push(seed, mirror - seed);
    }
    order = next;
  }
  return order;
}

export function buildBracketPlan({
  participants,
  format,
  regularBestOf,
  finalsBestOf,
  customRound1Slots,
}: {
  participants: Array<{ userId: string | null; seed: number }>;
  format: TournamentFormat;
  regularBestOf: number;
  finalsBestOf: number;
  /** Ordre exact des cases du premier tour (paires de joueurs ou null pour un BYE). */
  customRound1Slots?: Array<string | null>;
}): PlannedMatch[] {
  const count = customRound1Slots?.length ?? participants.length;
  if (count < 2) return [];

  const seedToUser = new Map(participants.map((p) => [p.seed, p.userId]));
  const size = nextPowerOfTwo(count);
  const upperRounds = Math.log2(size);
  const order = seedOrder(size);
  const upperId = (round: number, matchNumber: number) => `u-${round}-${matchNumber}`;
  const lowerId = (round: number, matchNumber: number) => `l-${round}-${matchNumber}`;
  const plan: PlannedMatch[] = [];

  // Cas particulier : 2 joueurs → un seul match de Grande Finale.
  if (size === 2) {
    return [
      {
        id: "gf-1",
        bracketSide: "grand_final",
        round: 1,
        matchNumber: 1,
        bestOf: finalsBestOf,
        sources: customRound1Slots
          ? [
              { type: "player", playerId: customRound1Slots[0] ?? null },
              { type: "player", playerId: customRound1Slots[1] ?? null },
            ]
          : [
              { type: "player", playerId: seedToUser.get(1) ?? null },
              { type: "player", playerId: seedToUser.get(2) ?? null },
            ],
        nextMatchId: null,
        nextSlot: null,
        loserNextMatchId: null,
        loserNextSlot: null,
      },
    ];
  }

  // Upper bracket
  for (let round = 1; round <= upperRounds; round++) {
    const matchCount = size / 2 ** round;
    const isFinals = round === upperRounds;
    for (let i = 0; i < matchCount; i++) {
      const matchNumber = i + 1;
      const sources: [SlotSource, SlotSource] =
        round === 1
          ? customRound1Slots
            ? [
                { type: "player", playerId: customRound1Slots[2 * i] ?? null },
                { type: "player", playerId: customRound1Slots[2 * i + 1] ?? null },
              ]
            : [
                { type: "player", playerId: seedToUser.get(order[2 * i]) ?? null },
                { type: "player", playerId: seedToUser.get(order[2 * i + 1]) ?? null },
              ]
          : [
              { type: "winner", matchId: upperId(round - 1, 2 * i + 1) },
              { type: "winner", matchId: upperId(round - 1, 2 * i + 2) },
            ];

      plan.push({
        id: upperId(round, matchNumber),
        bracketSide: "upper",
        round,
        matchNumber,
        bestOf: isFinals ? finalsBestOf : regularBestOf,
        sources,
        nextMatchId:
          round < upperRounds
            ? upperId(round + 1, Math.floor(i / 2) + 1)
            : format === "double_elimination"
              ? "gf-1"
              : null,
        nextSlot:
          round < upperRounds
            ? (i % 2) + 1
            : format === "double_elimination"
              ? 1
              : null,
        loserNextMatchId:
          format === "double_elimination"
            ? round === 1
              ? lowerId(1, Math.floor(i / 2) + 1)
              : lowerId(2 * (round - 1), i + 1)
            : null,
        loserNextSlot:
          format === "double_elimination" ? (round === 1 ? (i % 2) + 1 : 2) : null,
      });
    }
  }

  if (format === "double_elimination") {
    // Lower bracket : alternance tours de fusion (perdants de l'upper) et tours de appariement.
    // Nb de tours = 2*k - 2 ; nb de matchs au tour r = size / 2^(floor((r-1)/2) + 2).
    const lowerRounds = 2 * upperRounds - 2;
    const lowerCount = (round: number) =>
      size / 2 ** (Math.floor((round - 1) / 2) + 2);

    for (let round = 1; round <= lowerRounds; round++) {
      const matchCount = lowerCount(round);
      const isLosersFinal = round === lowerRounds;
      for (let i = 0; i < matchCount; i++) {
        const matchNumber = i + 1;
        let sources: [SlotSource, SlotSource];
        if (round === 1) {
          sources = [
            { type: "loser", matchId: upperId(1, 2 * i + 1) },
            { type: "loser", matchId: upperId(1, 2 * i + 2) },
          ];
        } else if (round % 2 === 0) {
          // Tour de fusion : gagnants du tour précédent vs perdants de l'upper round (round/2 + 1).
          sources = [
            { type: "winner", matchId: lowerId(round - 1, i + 1) },
            { type: "loser", matchId: upperId(round / 2 + 1, i + 1) },
          ];
        } else {
          // Tour d'appariement : les gagnants du tour précédent s'affrontent entre eux.
          sources = [
            { type: "winner", matchId: lowerId(round - 1, 2 * i + 1) },
            { type: "winner", matchId: lowerId(round - 1, 2 * i + 2) },
          ];
        }

        const nextMatchId = isLosersFinal
          ? "gf-1"
          : round % 2 === 0
            ? lowerId(round + 1, Math.floor(i / 2) + 1)
            : lowerId(round + 1, i + 1);
        const nextSlot = isLosersFinal
          ? 2
          : round % 2 === 0
            ? (i % 2) + 1
            : 1;

        plan.push({
          id: lowerId(round, matchNumber),
          bracketSide: "lower",
          round,
          matchNumber,
          bestOf: isLosersFinal ? finalsBestOf : regularBestOf,
          sources,
          nextMatchId,
          nextSlot,
          loserNextMatchId: null,
          loserNextSlot: null,
        });
      }
    }

    const gfRound = upperRounds + lowerRounds;
    plan.push({
      id: "gf-1",
      bracketSide: "grand_final",
      round: gfRound,
      matchNumber: 1,
      bestOf: finalsBestOf,
      sources: [
        { type: "winner", matchId: upperId(upperRounds, 1) },
        { type: "winner", matchId: lowerId(lowerRounds, 1) },
      ],
      nextMatchId: null,
      nextSlot: null,
      loserNextMatchId: null,
      loserNextSlot: null,
    });

    // Set 2 (reset) : n'est joué que si le joueur issu du Loser gagne le Set 1.
    // Le joueur du Winner n'a besoin que d'un set ; celui du Loser de deux.
    plan.push({
      id: "gf-2",
      bracketSide: "grand_final",
      round: gfRound,
      matchNumber: 2,
      bestOf: finalsBestOf,
      sources: [{ type: "empty" }, { type: "empty" }],
      nextMatchId: null,
      nextSlot: null,
      loserNextMatchId: null,
      loserNextSlot: null,
    });
  }

  return plan;
}

export type MatchLabel = {
  title: string;
  subtitle: string;
  isFinals: boolean;
};

export function getMatchLabel(
  bracketSide: BracketSide,
  round: number,
  matchNumber: number,
  upperRounds: number,
  format: TournamentFormat,
): MatchLabel {
  if (bracketSide === "round_robin") {
    return { title: `Tour ${round}`, subtitle: "Round Robin", isFinals: false };
  }
  if (bracketSide === "grand_final") {
    if (matchNumber === 2) {
      return { title: "Grande Finale — Reset", subtitle: "Set 2 · Finales", isFinals: true };
    }
    return { title: "Grande Finale", subtitle: "Finales", isFinals: true };
  }
  if (bracketSide === "lower") {
    if (round === 2 * upperRounds - 2) {
      return { title: "Losers Final", subtitle: "Finales", isFinals: true };
    }
    return { title: `Loser Round ${round}`, subtitle: "Loser", isFinals: false };
  }
  if (round === upperRounds) {
    return format === "double_elimination"
      ? { title: "Winners Final", subtitle: "Finales", isFinals: true }
      : { title: "Grande Finale", subtitle: "Finales", isFinals: true };
  }
  return { title: `Winner Round ${round}`, subtitle: "Winner", isFinals: false };
}

const sideOrder: Record<BracketSide, number> = {
  upper: 0,
  lower: 1,
  grand_final: 2,
  round_robin: 3,
};

export type DestinationMatch = {
  id: string;
  bracketSide: BracketSide;
  round: number;
  matchNumber: number;
  nextMatchId: string | null;
  nextSlot: number | null;
  loserNextMatchId: string | null;
  loserNextSlot: number | null;
};

/**
 * Numérote les matchs dans l'ordre du bracket : Winner (rounds croissants),
 * puis Loser en poursuivant le compteur, puis Finales.
 */
export function numberMatches<
  T extends Pick<DestinationMatch, "id" | "bracketSide" | "round" | "matchNumber">,
>(matches: T[]): Map<string, number> {
  const ordered = [...matches].sort(
    (a, b) =>
      sideOrder[a.bracketSide] - sideOrder[b.bracketSide] ||
      a.round - b.round ||
      a.matchNumber - b.matchNumber,
  );
  return new Map(ordered.map((match, index) => [match.id, index + 1]));
}

/** Déduit « Vainqueur N » / « Perdant N » pour chaque case encore vide d'un match. */
export function getPendingSlotLabels(
  matches: DestinationMatch[],
  numbers: Map<string, number>,
): Map<string, [string | null, string | null]> {
  const labels = new Map<string, [string | null, string | null]>();
  for (const match of matches) labels.set(match.id, [null, null]);

  for (const match of matches) {
    const number = numbers.get(match.id);
    if (!number) continue;
    if (match.nextMatchId && match.nextSlot && match.nextSlot >= 1 && match.nextSlot <= 2) {
      const target = labels.get(match.nextMatchId);
      if (target) target[match.nextSlot - 1] = `Vainqueur ${number}`;
    }
    if (
      match.loserNextMatchId &&
      match.loserNextSlot &&
      match.loserNextSlot >= 1 &&
      match.loserNextSlot <= 2
    ) {
      const target = labels.get(match.loserNextMatchId);
      if (target) target[match.loserNextSlot - 1] = `Perdant ${number}`;
    }
  }
  return labels;
}

type ScoreLockMatch = Pick<
  DestinationMatch,
  "id" | "bracketSide" | "round" | "matchNumber" | "nextMatchId" | "loserNextMatchId"
> & { status: MatchStatus };

/**
 * Matchs dont le score ne peut plus être modifié : tournoi clos,
 * ou au moins un match suivant (y compris le reset de la Grande Finale) déjà joué.
 */
export function getScoreLockedMatchIds(
  matches: ScoreLockMatch[],
  tournamentClosed: boolean,
): Set<string> {
  if (tournamentClosed) return new Set(matches.map((m) => m.id));

  // En Round Robin, un tour est figé dès que le tour suivant a été révélé.
  const maxRevealedRoundRobinRound = Math.max(
    0,
    ...matches.filter((m) => m.bracketSide === "round_robin").map((m) => m.round),
  );

  const byId = new Map(matches.map((m) => [m.id, m]));
  const locked = new Set<string>();

  for (const match of matches) {
    if (match.bracketSide === "round_robin") {
      if (match.round < maxRevealedRoundRobinRound) locked.add(match.id);
      continue;
    }
    const resetMatch =
      match.bracketSide === "grand_final" && match.matchNumber === 1
        ? matches.find(
            (m) => m.bracketSide === "grand_final" && m.matchNumber === 2,
          )
        : undefined;
    const targets = [
      match.nextMatchId,
      match.loserNextMatchId,
      resetMatch?.id,
    ].filter(Boolean) as string[];

    if (
      targets.some((id) => {
        const target = byId.get(id);
        return target?.status === "completed" || target?.status === "bye";
      })
    ) {
      locked.add(match.id);
    }
  }
  return locked;
}
