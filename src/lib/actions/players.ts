"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { canOrganize, getUserRole } from "@/lib/roles";
import {
  normalizePlayerName,
  parsePlayerList,
  resolveAndInsertPlayers,
  stripTeamPrefix,
} from "@/lib/participants";
import { formatPlayerDisplayName } from "@/lib/team-names";
import type { ActionState } from "@/lib/actions/types";

export type ResolvedPreview = {
  name: string;
  displayName: string;
  isGuest: boolean;
  skippedOrganizer: boolean;
};

/** Prévisualise une liste de pseudos collée (comptes existants vs invités) sans rien inscrire. */
export async function resolvePlayerListAction(rawList: string): Promise<ResolvedPreview[]> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !canOrganize(getUserRole(session.user))) return [];

  const names = parsePlayerList(rawList);
  if (!names.length) return [];

  const users = db
    .select({
      username: schema.user.username,
      displayUsername: schema.user.displayUsername,
      name: schema.user.name,
      role: schema.user.role,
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

  return names.map((name) => {
    const user = byNormalized.get(normalizePlayerName(name));
    if (!user) {
      const cleanName = stripTeamPrefix(name);
      return { name, displayName: cleanName, isGuest: true, skippedOrganizer: false };
    }
    return {
      name,
      displayName: formatPlayerDisplayName(user.displayUsername ?? user.name ?? name, user.teamTag),
      isGuest: false,
      skippedOrganizer: canOrganize(getUserRole(user)),
    };
  });
}

/** Inscrit une liste de joueurs (comptes ou invités) à un tournoi ouvert. */
export async function addPlayersByListAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const slug = String(formData.get("slug") ?? "");
  const rawList = String(formData.get("playerList") ?? "");

  const result = db.transaction((tx) => {
    const tournament = tx
      .select()
      .from(schema.tournaments)
      .where(eq(schema.tournaments.slug, slug))
      .get();
    if (!tournament) return { ok: false, message: "Tournoi introuvable." } as ActionState;
    if (tournament.organizerId !== session.user.id) {
      return { ok: false, message: "Seul l'organisateur peut inscrire des joueurs." } as ActionState;
    }
    if (tournament.status !== "open" || tournament.bracketGeneratedAt) {
      return { ok: false, message: "Les inscriptions sont fermées." } as ActionState;
    }

    const existing = tx
      .select({
        id: schema.tournamentParticipants.id,
        userId: schema.tournamentParticipants.userId,
        guestName: schema.tournamentParticipants.guestName,
      })
      .from(schema.tournamentParticipants)
      .where(eq(schema.tournamentParticipants.tournamentId, tournament.id))
      .all();

    const total = existing.length;
    const capacityLeft = tournament.unlimitedParticipants
      ? null
      : Math.max(0, tournament.maxParticipants - total);

    const resolved = resolveAndInsertPlayers(tx, {
      tournamentId: tournament.id,
      tournamentPlatform: tournament.platform,
      rawList,
      existingUserIds: new Set(existing.map((p) => p.userId).filter((id): id is string => Boolean(id))),
      existingGuestNames: new Set(
        existing.map((p) => p.guestName).filter((name): name is string => Boolean(name)).map(normalizePlayerName),
      ),
      capacityLeft,
    });

    if (resolved.entries.length === 0) {
      return {
        ok: false,
        message: resolved.skippedOrganizers.length
          ? "Aucun joueur inscrit : les comptes organisateurs ne peuvent pas participer."
          : "Aucun pseudo valide trouvé dans la liste.",
      } as ActionState;
    }

    const parts = [`${resolved.accounts} compte${resolved.accounts > 1 ? "s" : ""} inscrit${resolved.accounts > 1 ? "s" : ""}`];
    if (resolved.guests > 0) {
      parts.push(`${resolved.guests} invité${resolved.guests > 1 ? "s" : ""} sans compte`);
    }
    if (resolved.skippedOrganizers.length > 0) {
      parts.push(`${resolved.skippedOrganizers.length} organisateur(s) ignoré(s)`);
    }
    if (resolved.capacitySkipped > 0) {
      parts.push(`${resolved.capacitySkipped} hors capacité`);
    }

    return {
      ok: true,
      message: `Inscription réussie : ${parts.join(" · ")}.`,
      slug: tournament.slug,
    } as ActionState;
  });

  if (result.ok) {
    revalidatePath("/");
    revalidatePath("/tournois");
    revalidatePath(`/tournois/${slug}`);
    revalidatePath(`/organiser/${slug}`);
    revalidatePath("/mes-tournois");
  }
  return result;
}
