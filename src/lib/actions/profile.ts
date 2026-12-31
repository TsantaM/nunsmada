"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { profileSchema } from "@/lib/validations/auth";
import { normalizeUsername } from "@/lib/utils";
import type { ActionState } from "@/lib/actions/types";

export type { ActionState };

/** Invalide toutes les pages où le pseudo / l'affichage du joueur peut apparaître. */
function revalidateUserPresence(usernames: Array<string | null | undefined>, userId: string) {
  revalidatePath("/");
  revalidatePath("/equipes");
  revalidatePath("/points");
  revalidatePath("/profil");
  revalidatePath("/statistiques");
  revalidatePath("/tournois");
  revalidatePath("/mes-tournois");
  for (const username of usernames) {
    if (username) revalidatePath(`/joueurs/${username}`);
  }

  const participations = db
    .select({ slug: schema.tournaments.slug })
    .from(schema.tournamentParticipants)
    .innerJoin(schema.tournaments, eq(schema.tournamentParticipants.tournamentId, schema.tournaments.id))
    .where(eq(schema.tournamentParticipants.userId, userId))
    .all();

  const organized = db
    .select({ slug: schema.tournaments.slug })
    .from(schema.tournaments)
    .where(eq(schema.tournaments.organizerId, userId))
    .all();

  const team = db
    .select({ slug: schema.teams.slug })
    .from(schema.user)
    .innerJoin(schema.teams, eq(schema.user.teamId, schema.teams.id))
    .where(eq(schema.user.id, userId))
    .get();

  if (team) revalidatePath(`/equipes/${team.slug}`);
  for (const { slug } of [...participations, ...organized]) {
    revalidatePath(`/tournois/${slug}`);
    revalidatePath(`/tournois/${slug}/bracket`);
    revalidatePath(`/organiser/${slug}`);
  }
}

/**
 * Change le pseudo (et éventuellement la plateforme) via BetterAuth afin que la
 * session, la validation du username et l'email interne restent synchronisés.
 */
export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return { ok: false, message: "Vous devez être connecté." };
  }

  const parsed = profileSchema.safeParse({
    displayUsername: formData.get("displayUsername"),
    platform: formData.get("platform"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Veuillez corriger les champs.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const display = parsed.data.displayUsername.trim();
  const nextUsername = normalizeUsername(display);
  if (nextUsername.length < 3) {
    return {
      ok: false,
      message: "Le pseudo normalisé est trop court.",
      fieldErrors: { displayUsername: ["Choisissez un pseudo avec plus de lettres/chiffres."] },
    };
  }

  const previousUsername = session.user.username ?? null;
  try {
    await auth.api.updateUser({
      body: {
        name: display,
        displayUsername: display,
        username: nextUsername,
        ...(parsed.data.platform ? { platform: parsed.data.platform } : {}),
      },
      headers: await headers(),
    });
  } catch (error) {
    const message = (error as { message?: string })?.message ?? "";
    if (/already taken/i.test(message)) {
      return {
        ok: false,
        message: "Ce pseudo est déjà pris.",
        fieldErrors: { displayUsername: ["Ce pseudo est déjà utilisé."] },
      };
    }
    if (/invalid display username|invalid username|too short|too long/i.test(message)) {
      return {
        ok: false,
        message: "Pseudo invalide.",
        fieldErrors: { displayUsername: ["Choisissez un pseudo de 3 à 20 caractères valides."] },
      };
    }
    return { ok: false, message: "Impossible de modifier le pseudo." };
  }

  revalidateUserPresence([previousUsername, nextUsername], session.user.id);
  return { ok: true, message: "Pseudo mis à jour." };
}
