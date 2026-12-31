import type { Role, TournamentFormat, TournamentStatus } from "@/db/schema/shared";

export const MAJOR_FORMAT_MESSAGE =
  "Seuls les tournois en Double Elimination (Winner + Loser) peuvent être déclarés Major.";

export const MAJOR_ADMIN_MESSAGE =
  "Seul l'administrateur nunsmada peut déclarer un tournoi Major.";

export function getMajorAdminError(role: Role | null | undefined): string | null {
  return role === "admin" ? null : MAJOR_ADMIN_MESSAGE;
}

/**
 * Conditions isolées de promotion Major :
 * administrateur unique, Double Elimination, tournoi non annulé.
 * Aucune restriction de statut : open, in_progress et completed sont tous promouvables
 * (le calcul rétroactif des points se fait à la promotion d'un tournoi terminé).
 */
export function getMajorEligibility(input: {
  role: Role | null | undefined;
  format: TournamentFormat | string;
  status?: TournamentStatus | string;
}): { eligible: boolean; reason: string | null } {
  const adminError = getMajorAdminError(input.role);
  if (adminError) return { eligible: false, reason: adminError };
  if (input.format !== "double_elimination") {
    return { eligible: false, reason: MAJOR_FORMAT_MESSAGE };
  }
  if (input.status === "cancelled") {
    return { eligible: false, reason: "Un tournoi annulé ne peut pas être déclaré Major." };
  }
  return { eligible: true, reason: null };
}

export type MajorToggleState =
  | { kind: "hidden" }
  | { kind: "finalized" }
  | { kind: "ineligible"; reason: string }
  | { kind: "promote" }
  | { kind: "demote" };

/** État du bouton de promotion, dérivé des mêmes conditions. */
export function getMajorToggleState(input: {
  role: Role | null | undefined;
  format: TournamentFormat | string;
  status?: TournamentStatus | string;
  isMajor: boolean;
  pointsFinalized?: boolean;
}): MajorToggleState {
  if (input.role !== "admin") return { kind: "hidden" };
  if (input.isMajor && input.pointsFinalized) return { kind: "finalized" };

  const eligibility = getMajorEligibility(input);
  if (!eligibility.eligible) {
    return { kind: "ineligible", reason: eligibility.reason! };
  }
  return { kind: input.isMajor ? "demote" : "promote" };
}
