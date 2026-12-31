export const BEST_OF_OPTIONS = [1, 3, 5] as const;
export type BestOf = (typeof BEST_OF_OPTIONS)[number];

export const DEFAULT_REGULAR_BEST_OF: BestOf = 3; // Ft2
export const DEFAULT_FINALS_BEST_OF: BestOf = 5; // Ft3 / Ft5

/** Nombre de manches à gagner pour remporter la série. */
export function winsNeeded(bestOf: number): number {
  return Math.ceil(bestOf / 2);
}

/** Convention de la commu Storm Madagascar : BO3 = Ft2, BO5 = Ft3 (aussi dite Ft5). */
export function bestOfLabels(bestOf: number) {
  switch (bestOf) {
    case 1:
      return { bo: "BO1", ft: "Ft1", alias: null as string | null };
    case 3:
      return { bo: "BO3", ft: "Ft2", alias: null as string | null };
    case 5:
      return { bo: "BO5", ft: "Ft3", alias: "Ft5" as string | null };
    default:
      return { bo: `BO${bestOf}`, ft: `Ft${winsNeeded(bestOf)}`, alias: null as string | null };
  }
}

export function formatBestOf(bestOf: number): string {
  const { bo, ft, alias } = bestOfLabels(bestOf);
  return alias ? `${bo} · ${ft} / ${alias}` : `${bo} · ${ft}`;
}

export function bestOfOptionLabel(bestOf: BestOf): string {
  const { bo, ft, alias } = bestOfLabels(bestOf);
  return alias ? `${bo} — ${ft} (${alias})` : `${bo} — ${ft}`;
}
