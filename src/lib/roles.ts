import { ROLES, type Role } from "@/db/schema/shared";

export function getUserRole(user: { role?: string | null } | null | undefined): Role {
  return ROLES.includes(user?.role as Role) ? (user!.role as Role) : "player";
}

/** Organisateurs et administrateurs peuvent créer et gérer des tournois. */
export function canOrganize(role: Role): boolean {
  return role === "organizer" || role === "admin";
}

/** Seuls les joueurs peuvent s'inscrire à des tournois (et ont des stats). */
export function canRegister(role: Role): boolean {
  return role === "player";
}
