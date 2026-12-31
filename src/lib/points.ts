/**
 * Barème officiel des points NUNSMADA.
 *
 * ⚠️ FICHIER À MODIFIER POUR AJUSTER LES BONUS ET LES POINTS ⚠️
 * Les bonus de fin de tournoi et les gains/pertes par match sont définis ici,
 * uniquement pour les tournois labellisés « Major ».
 * Les conditions de promotion Major sont isolées dans `src/lib/major-eligibility.ts`.
 */

/** Points de départ de chaque joueur dans un Major (tous en Winner). */
export const STARTING_POINTS = 4;

/** Points par match dans le Winner bracket. */
export const WINNER_WIN_POINTS = 2;
export const WINNER_LOSS_POINTS = -2;

/** Points par match dans le Loser bracket. */
export const LOSER_WIN_POINTS = 1;
export const LOSER_LOSS_POINTS = -1;

/**
 * Bonus de classement final (1er, 2e, 3e, puis 4e et au-delà).
 * Exemple actuel : 1er = +4, 2e = +3, 3e = +1, 4e+ = 0.
 */
export const PLACEMENT_BONUSES: Record<number, number> = {
  1: 4,
  2: 3,
  3: 1,
};

export const DEFAULT_PLACEMENT_BONUS = 0;

export function getPlacementBonus(rank: number): number {
  return PLACEMENT_BONUSES[rank] ?? DEFAULT_PLACEMENT_BONUS;
}

/** Barème lisible pour l'affichage des règles dans l'interface. */
export const POINTS_RULES = {
  starting: STARTING_POINTS,
  winnerWin: WINNER_WIN_POINTS,
  winnerLoss: WINNER_LOSS_POINTS,
  loserWin: LOSER_WIN_POINTS,
  loserLoss: LOSER_LOSS_POINTS,
  bonuses: { 1: getPlacementBonus(1), 2: getPlacementBonus(2), 3: getPlacementBonus(3) },
} as const;

export function formatSignedPoints(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

/** Année civile d'un événement (les totaux Majors sont reset au 1er janvier). */
export function getPointsYear(date: Date | number = new Date()): number {
  return new Date(date).getFullYear();
}

export function formatPointsYear(year: number): string {
  return `Saison ${year}`;
}
