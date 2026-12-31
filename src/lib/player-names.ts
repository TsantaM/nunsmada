import { formatPlayerDisplayName, normalizeAlphanumeric, stripTeamPrefix } from "@/lib/team-names";

export const GUEST_PREFIX = "guest:";

/**
 * Normalise un pseudo pour la recherche insensible à la casse, aux espaces et à la ponctuation.
 * Les saisies du type « ID | Kazami » sont ramenées à « kazami » : le préfixe d'équipe
 * ne gêne jamais la résolution automatique des comptes (tournois, brackets, invitations).
 */
export function normalizePlayerName(name: string): string {
  return normalizeAlphanumeric(stripTeamPrefix(name));
}

export { stripTeamPrefix };

/** Découpe une liste collée (une ligne par joueur, virgules et point-virgules acceptés). */
export function parsePlayerList(raw: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const part of raw.split(/[\r\n,;]+/)) {
    // Supprime les caractères de contrôle avant tout stockage/affichage.
    const name = part.replace(/[\u0000-\u001F\u007F]/g, "").trim();
    if (!name || name.length > 40) continue;
    const norm = normalizePlayerName(name);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    names.push(name);
    if (names.length >= 64) break;
  }
  return names;
}

/** Identité d'un participant dans `matches` : user.id ou `guest:<participantId>`. */
export function participantKey(p: { userId: string | null; id: string }): string {
  return p.userId ?? `${GUEST_PREFIX}${p.id}`;
}

export function isGuestPlayerId(id: string | null | undefined): boolean {
  return Boolean(id?.startsWith(GUEST_PREFIX));
}

export function guestParticipantId(playerId: string): string | null {
  return isGuestPlayerId(playerId) ? playerId.slice(GUEST_PREFIX.length) : null;
}

export type RosterPlayer = {
  id: string;
  username: string | null;
  displayName: string;
  isGuest: boolean;
};

/** Construit la table des identités de joueurs (comptes + invités) d'un tournoi. */
export function buildRoster(
  rows: Array<{
    id: string;
    userId: string | null;
    guestName: string | null;
    username?: string | null;
    displayUsername?: string | null;
    name?: string | null;
    teamTag?: string | null;
  }>,
): Map<string, RosterPlayer> {
  const roster = new Map<string, RosterPlayer>();
  for (const row of rows) {
    if (row.userId) {
      roster.set(row.userId, {
        id: row.userId,
        username: row.username ?? null,
        displayName: formatPlayerDisplayName(
          row.displayUsername ?? row.name ?? row.username ?? "Joueur",
          row.teamTag,
        ),
        isGuest: false,
      });
    } else if (row.guestName) {
      const id = `${GUEST_PREFIX}${row.id}`;
      roster.set(id, {
        id,
        username: null,
        displayName: stripTeamPrefix(row.guestName),
        isGuest: true,
      });
    }
  }
  return roster;
}
