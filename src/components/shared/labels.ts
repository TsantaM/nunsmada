import type { TournamentFormat, TournamentStatus } from "@/db/schema/shared";

export const STATUS_LABELS: Record<TournamentStatus, string> = {
  open: "Inscriptions ouvertes",
  in_progress: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

export const FORMAT_LABELS: Record<TournamentFormat, string> = {
  single_elimination: "Single Elimination",
  double_elimination: "Double Elimination",
  round_robin: "Round Robin",
};

export const PLATFORM_RESTRICTION_LABELS: Record<string, string> = {
  all: "Toutes plateformes",
  pc: "PC",
  ps: "PlayStation",
  xbox: "Xbox",
  switch: "Switch",
};
