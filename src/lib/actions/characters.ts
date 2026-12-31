"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { getUserRole } from "@/lib/roles";
import { getCharacters } from "@/lib/characters";
import { lineupSchema, mainsSchema, MAX_CHARACTER_LINEUPS } from "@/lib/validations/characters";
import type { ActionState } from "@/lib/actions/types";

function revalidatePlayer(username: string | null | undefined) {
  revalidatePath("/profil");
  if (username) revalidatePath(`/joueurs/${username}`);
}

export async function saveMainsAction(characterIds: string[]): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent choisir leurs mains." };
  }

  const parsed = mainsSchema.safeParse({ characterIds });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Sélection invalide.",
    };
  }

  const now = new Date();
  db.insert(schema.playerMains)
    .values({
      userId: session.user.id,
      characterIds: JSON.stringify(parsed.data.characterIds),
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: schema.playerMains.userId,
      set: {
        characterIds: JSON.stringify(parsed.data.characterIds),
        updatedAt: now,
      },
    })
    .run();

  revalidatePlayer(session.user.username);
  const names = getCharacters(parsed.data.characterIds).map((c) => c.name).join(", ");
  return { ok: true, message: `Mains enregistrés : ${names}.` };
}

export async function saveLineupAction(input: {
  id?: string;
  name: string;
  characterIds: string[];
}): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent créer des équipes de personnages." };
  }

  const parsed = lineupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Équipe invalide.",
    };
  }

  const { id, name, characterIds } = parsed.data;
  const serialized = JSON.stringify(characterIds);
  const now = new Date();

  if (id) {
    const existing = db
      .select({ id: schema.characterLineups.id })
      .from(schema.characterLineups)
      .where(
        and(
          eq(schema.characterLineups.id, id),
          eq(schema.characterLineups.userId, session.user.id),
        ),
      )
      .limit(1)
      .get();
    if (!existing) return { ok: false, message: "Équipe introuvable." };

    db.update(schema.characterLineups)
      .set({ name, characterIds: serialized, updatedAt: now })
      .where(eq(schema.characterLineups.id, id))
      .run();
    revalidatePlayer(session.user.username);
    return { ok: true, message: `Équipe « ${name} » mise à jour.` };
  }

  const count = db
    .select({ id: schema.characterLineups.id })
    .from(schema.characterLineups)
    .where(eq(schema.characterLineups.userId, session.user.id))
    .all().length;
  if (count >= MAX_CHARACTER_LINEUPS) {
    return { ok: false, message: `Tu peux enregistrer au maximum ${MAX_CHARACTER_LINEUPS} équipes de personnages.` };
  }

  db.insert(schema.characterLineups)
    .values({
      id: crypto.randomUUID(),
      userId: session.user.id,
      name,
      characterIds: serialized,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  revalidatePlayer(session.user.username);
  return { ok: true, message: `Équipe « ${name} » créée.` };
}

const visibilitySchema = z.object({
  id: z.string().min(1),
  isPublic: z.boolean(),
});

export async function toggleLineupVisibilityAction(input: {
  id: string;
  isPublic: boolean;
}): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent gérer leurs équipes de personnages." };
  }

  const parsed = visibilitySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Visibilité invalide." };

  const { id, isPublic } = parsed.data;
  const result = db
    .update(schema.characterLineups)
    .set({ isPublic, updatedAt: new Date() })
    .where(
      and(
        eq(schema.characterLineups.id, id),
        eq(schema.characterLineups.userId, session.user.id),
      ),
    )
    .run();
  if (result.changes === 0) return { ok: false, message: "Équipe introuvable." };

  revalidatePlayer(session.user.username);
  return {
    ok: true,
    message: isPublic ? "Équipe visible sur ton profil public." : "Équipe masquée du profil public.",
  };
}

export async function deleteLineupAction(id: string): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Tu dois être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent supprimer une équipe de personnages." };
  }

  const result = db
    .delete(schema.characterLineups)
    .where(
      and(
        eq(schema.characterLineups.id, id),
        eq(schema.characterLineups.userId, session.user.id),
      ),
    )
    .run();
  if (result.changes === 0) return { ok: false, message: "Équipe introuvable." };

  revalidatePlayer(session.user.username);
  return { ok: true, message: "Équipe supprimée." };
}
