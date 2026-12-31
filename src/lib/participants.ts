import { db, schema } from "@/db";
import { canRegister, getUserRole } from "@/lib/roles";
import {
  GUEST_PREFIX,
  normalizePlayerName,
  parsePlayerList,
  stripTeamPrefix,
} from "@/lib/player-names";
import { formatPlayerDisplayName } from "@/lib/team-names";
import type { Platform } from "@/db/schema/shared";

export {
  GUEST_PREFIX,
  buildRoster,
  guestParticipantId,
  isGuestPlayerId,
  normalizePlayerName,
  parsePlayerList,
  participantKey,
  stripTeamPrefix,
  type RosterPlayer,
} from "@/lib/player-names";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type ResolvedPlayerEntry = {
  key: string;
  userId: string | null;
  guestName: string | null;
  displayName: string;
  platform: Platform;
  isGuest: boolean;
};

export type ResolvePlayersResult = {
  entries: ResolvedPlayerEntry[];
  accounts: number;
  guests: number;
  skippedOrganizers: string[];
  capacitySkipped: number;
  byName: Map<string, string>;
};

/**
 * Ajoute des joueurs à un tournoi à partir d'une liste de pseudos.
 * - Compte existant (joueur) : inscription directe sur son compte.
 * - Pseudo inconnu : création d'un participant invité (sans compte) qui participe
 *   normalement au bracket et aux scores, sans bloquer une future inscription.
 */
export function resolveAndInsertPlayers(
  tx: Tx,
  opts: {
    tournamentId: string;
    tournamentPlatform: string;
    rawList: string;
    existingUserIds: Set<string>;
    existingGuestNames: Set<string>;
    capacityLeft: number | null;
  },
): ResolvePlayersResult {
  const result: ResolvePlayersResult = {
    entries: [],
    accounts: 0,
    guests: 0,
    skippedOrganizers: [],
    capacitySkipped: 0,
    byName: new Map(),
  };

  const names = parsePlayerList(opts.rawList);
  if (names.length === 0) return result;

  const users = tx
    .select({
      id: schema.user.id,
      username: schema.user.username,
      displayUsername: schema.user.displayUsername,
      name: schema.user.name,
      role: schema.user.role,
      platform: schema.user.platform,
      teamTag: schema.user.teamTag,
    })
    .from(schema.user)
    .all();

  const byNormalized = new Map<string, (typeof users)[number]>();
  for (const u of users) {
    for (const candidate of [u.displayUsername, u.username, u.name]) {
      if (!candidate) continue;
      const norm = normalizePlayerName(candidate);
      if (norm && !byNormalized.has(norm)) byNormalized.set(norm, u);
    }
  }

  const addedUserIds = new Set<string>();
  const addedGuestNames = new Set<string>();
  const now = new Date();

  for (const name of names) {
    const norm = normalizePlayerName(name);
    const user = byNormalized.get(norm);

    if (user) {
      if (opts.existingUserIds.has(user.id) || addedUserIds.has(user.id)) {
        result.byName.set(norm, user.id);
        result.byName.set(name.toLowerCase(), user.id);
        continue;
      }
      if (!canRegister(getUserRole(user))) {
        result.skippedOrganizers.push(user.displayUsername ?? user.name ?? name);
        continue;
      }
      if (opts.capacityLeft !== null && result.entries.length >= opts.capacityLeft) {
        result.capacitySkipped++;
        continue;
      }

      const platform = (user.platform ?? "pc") as Platform;
      tx.insert(schema.tournamentParticipants)
        .values({
          id: crypto.randomUUID(),
          tournamentId: opts.tournamentId,
          userId: user.id,
          guestName: null,
          platform,
          registeredAt: now,
        })
        .run();

      addedUserIds.add(user.id);
      result.accounts++;
      result.entries.push({
        key: user.id,
        userId: user.id,
        guestName: null,
        displayName: formatPlayerDisplayName(user.displayUsername ?? user.name, user.teamTag),
        platform,
        isGuest: false,
      });
      result.byName.set(norm, user.id);
      result.byName.set(name.toLowerCase(), user.id);
      continue;
    }

    // Pseudo introuvable : participant invité, sans compte BetterAuth.
    if (opts.existingGuestNames.has(norm) || addedGuestNames.has(norm)) continue;
    if (opts.capacityLeft !== null && result.entries.length >= opts.capacityLeft) {
      result.capacitySkipped++;
      continue;
    }

    const cleanName = stripTeamPrefix(name);
    const cleanNorm = norm;

    const id = crypto.randomUUID();
    const key = `${GUEST_PREFIX}${id}`;
    const platform: Platform =
      opts.tournamentPlatform === "all" ? "pc" : (opts.tournamentPlatform as Platform);

    tx.insert(schema.tournamentParticipants)
      .values({
        id,
        tournamentId: opts.tournamentId,
        userId: null,
        guestName: cleanName,
        platform,
        registeredAt: now,
      })
      .run();

    addedGuestNames.add(cleanNorm);
    result.guests++;
    result.entries.push({
      key,
      userId: null,
      guestName: cleanName,
      displayName: cleanName,
      platform,
      isGuest: true,
    });
    result.byName.set(norm, key);
    result.byName.set(name.toLowerCase(), key);
  }

  return result;
}


