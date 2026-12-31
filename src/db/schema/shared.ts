export const PLATFORMS = ["pc", "ps", "xbox", "switch"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const ROLES = ["player", "organizer", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  player: "Joueur",
  organizer: "Organisateur",
  admin: "Administrateur",
};

export const TOURNAMENT_FORMATS = ["single_elimination", "double_elimination", "round_robin"] as const;
export type TournamentFormat = (typeof TOURNAMENT_FORMATS)[number];

export const TOURNAMENT_STATUSES = ["open", "in_progress", "completed", "cancelled"] as const;
export type TournamentStatus = (typeof TOURNAMENT_STATUSES)[number];

export const MATCH_STATUSES = ["pending", "ready", "completed", "bye"] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export const BRACKET_SIDES = ["upper", "lower", "grand_final", "round_robin"] as const;
export type BracketSide = (typeof BRACKET_SIDES)[number];

export const PLATFORM_LABELS: Record<Platform, string> = {
  pc: "PC",
  ps: "PlayStation",
  xbox: "Xbox",
  switch: "Switch",
};
