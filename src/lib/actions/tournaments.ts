"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { canRegister, canOrganize, getUserRole } from "@/lib/roles";
import { slugify } from "@/lib/utils";
import { buildBracketPlan, nextPowerOfTwo } from "@/lib/brackets";
import { insertBracketMatches } from "@/lib/actions/bracket-generation";
import { normalizePlayerName, parsePlayerList, resolveAndInsertPlayers } from "@/lib/participants";
import { getMajorAdminError, getMajorEligibility } from "@/lib/major-eligibility";
import { finalizeMajorPointsInTx } from "@/lib/major-points";
import { createTournamentSchema, updateTournamentSchema } from "@/lib/validations/tournament";
import type { ActionState } from "@/lib/actions/types";
import type { Platform, TournamentStatus } from "@/db/schema/shared";

function formDataToTournamentInput(formData: FormData) {
  return {
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    rules: formData.get("rules") ?? "",
    format: formData.get("format"),
    roundRobinRounds: formData.get("roundRobinRounds") ?? null,
    bestOf: formData.get("bestOf"),
    finalsBestOf: formData.get("finalsBestOf") ?? "5",
    unlimitedParticipants: formData.has("unlimitedParticipants"),
    isMajor: formData.get("isMajor") === "true",
    maxParticipants: formData.get("maxParticipants") || "16",
    platform: formData.get("platform"),
    startDate: formData.get("startDate"),
    registrationClosesAt: formData.get("registrationClosesAt") ?? "",
  };
}

function revalidateTournament(slug: string, username?: string | null) {
  revalidatePath("/");
  revalidatePath("/tournois");
  revalidatePath("/mes-tournois");
  revalidatePath(`/tournois/${slug}`);
  if (username) revalidatePath(`/joueurs/${username}`);
}

function parseCustomSlots(raw: string | null): Array<string | null> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((v) => (v === null || v === "" || v === "BYE" ? null : String(v)));
  } catch {
    return null;
  }
}

export async function createTournamentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté pour créer un tournoi." };
  if (!canOrganize(getUserRole(session.user))) {
    return { ok: false, message: "La création de tournoi est réservée aux organisateurs." };
  }

  const parsed = createTournamentSchema.safeParse(formDataToTournamentInput(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Veuillez corriger les champs du tournoi.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const role = getUserRole(session.user);
  const isMajor = role === "admin" && parsed.data.isMajor;
  const eligibility = getMajorEligibility({ role, format: parsed.data.format });
  if (isMajor && !eligibility.eligible) {
    return { ok: false, message: eligibility.reason! };
  }
  const customMode =
    role === "admin" &&
    parsed.data.format !== "round_robin" &&
    formData.get("customBracket") === "true";
  const generateNow = customMode && formData.get("generateNow") === "true";
  const customSlots = customMode ? parseCustomSlots(String(formData.get("customSlots") ?? "")) : null;
  const rawPlayerList = customMode && customSlots
    ? customSlots.filter((s): s is string => Boolean(s)).join("\n")
    : String(formData.get("playerList") ?? "");

  const names = parsePlayerList(rawPlayerList);
  if (generateNow && names.length < 2) {
    return {
      ok: false,
      message: "Pour générer le bracket personnalisé, place au moins 2 joueurs dans les cases.",
    };
  }

  const baseSlug = slugify(parsed.data.name) || "tournoi";
  let slug = baseSlug;
  let suffix = 2;
  while (await db.query.tournaments.findFirst({ where: eq(schema.tournaments.slug, slug), columns: { id: true } })) {
    slug = `${baseSlug}-${suffix++}`;
  }

  const now = new Date();
  const tournamentId = crypto.randomUUID();

  const created = db.transaction((tx) => {
    tx.insert(schema.tournaments)
      .values({
        id: tournamentId,
        slug,
        name: parsed.data.name,
        description: parsed.data.description || null,
        rules: parsed.data.rules || null,
        format: parsed.data.format,
        roundRobinRounds:
          parsed.data.format === "round_robin" ? parsed.data.roundRobinRounds : null,
        bestOf: parsed.data.bestOf,
        finalsBestOf: parsed.data.finalsBestOf,
        maxParticipants: customMode
          ? Math.max(parsed.data.maxParticipants, Math.min(64, names.length))
          : parsed.data.maxParticipants,
        unlimitedParticipants: parsed.data.unlimitedParticipants,
        status: generateNow ? "in_progress" : "open",
        isMajor,
        customBracket: customMode,
        customBracketSlots: null,
        bracketGeneratedAt: generateNow ? now : null,
        platform: parsed.data.platform,
        startDate: parsed.data.startDate,
        registrationClosesAt: parsed.data.registrationClosesAt ?? null,
        organizerId: session.user.id,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    const resolved = resolveAndInsertPlayers(tx, {
      tournamentId,
      tournamentPlatform: parsed.data.platform,
      rawList: rawPlayerList,
      existingUserIds: new Set<string>(),
      existingGuestNames: new Set<string>(),
      capacityLeft: customMode || parsed.data.unlimitedParticipants ? null : parsed.data.maxParticipants,
    });

    let savedSlots: string | null = null;
    if (customMode) {
      const size = Math.min(
        64,
        nextPowerOfTwo(Math.max(2, resolved.entries.length, customSlots?.length ?? 0)),
      );
      const byName = resolved.byName;
      const keySlots: Array<string | null> = [];
      const sourceSlots = customSlots ?? resolved.entries.map((e) => e.displayName);
      // Les cases saisies dans l'éditeur sont des pseudos ; on les résout en clés de participants.
      for (let i = 0; i < size; i++) {
        const raw = sourceSlots[i];
        if (!raw) {
          keySlots.push(null);
          continue;
        }
        keySlots.push(
          byName.get(normalizePlayerName(raw)) ?? byName.get(raw.toLowerCase()) ?? null,
        );
      }
      savedSlots = JSON.stringify(keySlots);
      tx.update(schema.tournaments)
        .set({ customBracketSlots: savedSlots, updatedAt: now })
        .where(eq(schema.tournaments.id, tournamentId))
        .run();

      if (generateNow) {
        const plan = buildBracketPlan({
          participants: [],
          format: parsed.data.format,
          regularBestOf: parsed.data.bestOf,
          finalsBestOf: parsed.data.finalsBestOf,
          customRound1Slots: keySlots,
        });
        insertBracketMatches(tx, tournamentId, plan, now);
      }
    }

    return { resolved, savedSlots } as const;
  });

  const parts = ["Tournoi créé."];
  if (created.resolved.accounts > 0 || created.resolved.guests > 0) {
    const details = [`${created.resolved.accounts} compte(s)`];
    if (created.resolved.guests > 0) details.push(`${created.resolved.guests} invité(s)`);
    parts.push(`Inscrits : ${details.join(" · ")}.`);
  }
  if (created.resolved.skippedOrganizers.length > 0) {
    parts.push(`${created.resolved.skippedOrganizers.length} organisateur(s) ignoré(s).`);
  }
  if (created.resolved.capacitySkipped > 0) {
    parts.push(`${created.resolved.capacitySkipped} joueur(s) hors capacité.`);
  }
  if (isMajor) parts.push("Événement Major : les points seront comptés à la fin.");
  if (generateNow) parts.push("Bracket personnalisé généré !");

  revalidateTournament(slug, session.user.username);
  return { ok: true, message: parts.join(" "), slug };
}

export async function updateTournamentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, tournamentId))
    .limit(1);

  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Seul l'organisateur peut modifier ce tournoi." };
  }
  if (tournament.bracketGeneratedAt || tournament.status !== "open") {
    return { ok: false, message: "Ce tournoi est verrouillé : impossible de le modifier." };
  }

  const parsed = updateTournamentSchema.safeParse(formDataToTournamentInput(formData));
  if (!parsed.success) {
    return {
      ok: false,
      message: "Veuillez corriger les champs du tournoi.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const role = getUserRole(session.user);
  const isMajor = role === "admin" && parsed.data.isMajor;
  const eligibility = getMajorEligibility({
    role,
    format: parsed.data.format,
    status: tournament.status,
  });
  if (isMajor && !eligibility.eligible) {
    return { ok: false, message: eligibility.reason! };
  }
  if (tournament.isMajor && !isMajor && tournament.majorPointsFinalizedAt) {
    return {
      ok: false,
      message: "Les points de ce Major sont déjà comptés : impossible de retirer le label Major.",
    };
  }

  await db
    .update(schema.tournaments)
    .set({
      isMajor,
      name: parsed.data.name,
      description: parsed.data.description || null,
      rules: parsed.data.rules || null,
      format: parsed.data.format,
      roundRobinRounds:
        parsed.data.format === "round_robin" ? parsed.data.roundRobinRounds : null,
      bestOf: parsed.data.bestOf,
      finalsBestOf: parsed.data.finalsBestOf,
      maxParticipants: parsed.data.maxParticipants,
      unlimitedParticipants: parsed.data.unlimitedParticipants,
      platform: parsed.data.platform,
      startDate: parsed.data.startDate,
      registrationClosesAt: parsed.data.registrationClosesAt ?? null,
      status: parsed.data.status ?? "open",
      updatedAt: new Date(),
    })
    .where(eq(schema.tournaments.id, tournament.id));

  revalidateTournament(tournament.slug, session.user.username);
  return { ok: true, message: "Tournoi mis à jour.", slug: tournament.slug };
}

export async function cancelTournamentAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, tournamentId))
    .limit(1);

  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Action réservée à l'organisateur." };
  }
  if (tournament.status !== "open") {
    return { ok: false, message: "Seul un tournoi ouvert peut être annulé." };
  }

  await db
    .update(schema.tournaments)
    .set({ status: "cancelled", updatedAt: new Date() })
    .where(eq(schema.tournaments.id, tournament.id));

  revalidateTournament(tournament.slug, session.user.username);
  return { ok: true, message: "Tournoi annulé." };
}

export async function deleteTournamentAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, tournamentId))
    .limit(1);

  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Action réservée à l'organisateur." };
  }
  if (tournament.bracketGeneratedAt) {
    return { ok: false, message: "Impossible de supprimer un tournoi dont le bracket est généré." };
  }

  await db.delete(schema.tournaments).where(eq(schema.tournaments.id, tournament.id));
  revalidateTournament(tournament.slug, session.user.username);
  return { ok: true, message: "Tournoi supprimé." };
}

export async function registerToTournamentAction(tournamentId: string): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Connecte-toi pour t'inscrire." };

  const result = db.transaction((tx) => {
    const tournament = tx
      .select()
      .from(schema.tournaments)
      .where(eq(schema.tournaments.id, tournamentId))
      .get();

    if (!tournament) return { ok: false, message: "Tournoi introuvable." } as ActionState;
    if (tournament.status !== "open" || tournament.bracketGeneratedAt) {
      return { ok: false, message: "Les inscriptions sont fermées." } as ActionState;
    }
    if (tournament.registrationClosesAt && tournament.registrationClosesAt.getTime() < Date.now()) {
      return { ok: false, message: "La date limite d'inscription est dépassée." } as ActionState;
    }

    const userRow = tx
      .select({ platform: schema.user.platform, role: schema.user.role })
      .from(schema.user)
      .where(eq(schema.user.id, session.user.id))
      .get();

    if (!canRegister(getUserRole(userRow))) {
      return {
        ok: false,
        message: "Les organisateurs et administrateurs ne peuvent pas s'inscrire aux tournois.",
      } as ActionState;
    }

    const platform = (userRow?.platform ?? "pc") as Platform;
    if (tournament.platform !== "all" && tournament.platform !== platform) {
      return { ok: false, message: "Ce tournoi est réservé à une autre plateforme." } as ActionState;
    }

    const existing = tx
      .select({ id: schema.tournamentParticipants.id })
      .from(schema.tournamentParticipants)
      .where(
        and(
          eq(schema.tournamentParticipants.tournamentId, tournamentId),
          eq(schema.tournamentParticipants.userId, session.user.id),
        ),
      )
      .get();

    if (existing) return { ok: false, message: "Tu es déjà inscrit à ce tournoi." } as ActionState;

    const total = tx
      .select({ total: count() })
      .from(schema.tournamentParticipants)
      .where(eq(schema.tournamentParticipants.tournamentId, tournamentId))
      .get()?.total ?? 0;

    if (!tournament.unlimitedParticipants && total >= tournament.maxParticipants) {
      return { ok: false, message: "Le tournoi est complet." } as ActionState;
    }

    tx.insert(schema.tournamentParticipants)
      .values({
        id: crypto.randomUUID(),
        tournamentId,
        userId: session.user.id,
        platform,
        registeredAt: new Date(),
      })
      .run();

    return { ok: true, message: "Inscription confirmée !", slug: tournament.slug } as ActionState;
  });

  if (result.ok) {
    revalidateTournament(result.slug ?? "", session.user.username);
  }
  return result;
}

export async function unregisterFromTournamentAction(tournamentId: string): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const result = db.transaction((tx) => {
    const tournament = tx
      .select()
      .from(schema.tournaments)
      .where(eq(schema.tournaments.id, tournamentId))
      .get();

    if (!tournament) return { ok: false, message: "Tournoi introuvable." } as ActionState;
    if (tournament.status !== "open" || tournament.bracketGeneratedAt) {
      return { ok: false, message: "Impossible de se désinscrire après le lancement du bracket." } as ActionState;
    }

    const deleted = tx
      .delete(schema.tournamentParticipants)
      .where(
        and(
          eq(schema.tournamentParticipants.tournamentId, tournamentId),
          eq(schema.tournamentParticipants.userId, session.user.id),
        ),
      )
      .run();

    if (deleted.changes === 0) {
      return { ok: false, message: "Tu n'étais pas inscrit." } as ActionState;
    }

    return { ok: true, message: "Désinscription effectuée.", slug: tournament.slug } as ActionState;
  });

  if (result.ok) {
    revalidateTournament(result.slug ?? "", session.user.username);
  }
  return result;
}

/**
 * Promotion / rétrogradation d'un tournoi en Major, réservée à l'administrateur unique
 * et uniquement pour les tournois Double Elimination (y compris ceux d'autres organisateurs).
 * Si le tournoi est déjà terminé, les points sont calculés immédiatement.
 */
export async function setTournamentMajorAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };
  const role = getUserRole(session.user);
  const adminError = getMajorAdminError(role);
  if (adminError) return { ok: false, message: adminError };

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const wantMajor = formData.get("major") === "true";
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, tournamentId))
    .limit(1);

  if (!tournament) return { ok: false, message: "Tournoi introuvable." };

  if (wantMajor) {
    const target = getMajorEligibility({
      role,
      format: tournament.format,
      status: tournament.status,
    });
    if (!target.eligible) {
      return { ok: false, message: target.reason! };
    }
    if (tournament.isMajor) {
      return { ok: false, message: "Ce tournoi est déjà labellisé Major." };
    }

    db.transaction((tx) => {
      tx.update(schema.tournaments)
        .set({ isMajor: true, updatedAt: new Date() })
        .where(eq(schema.tournaments.id, tournament.id))
        .run();
      if (tournament.status === "completed") {
        finalizeMajorPointsInTx(tx, tournament.id);
      }
    });

    const usernames = db
      .select({ username: schema.user.username })
      .from(schema.tournamentParticipants)
      .innerJoin(schema.user, eq(schema.tournamentParticipants.userId, schema.user.id))
      .where(eq(schema.tournamentParticipants.tournamentId, tournament.id))
      .all();

    revalidateTournament(tournament.slug, session.user.username);
    revalidatePath(`/tournois/${tournament.slug}/bracket`);
    revalidatePath(`/organiser/${tournament.slug}`);
    revalidatePath("/points");
    for (const u of usernames) {
      if (u.username) revalidatePath(`/joueurs/${u.username}`);
    }
    return {
      ok: true,
      message: tournament.status === "completed"
        ? "Tournoi promu Major : les points ont été calculés et ajoutés à la saison."
        : "Tournoi promu Major : les points seront comptés à sa fin.",
    };
  }

  if (!tournament.isMajor) {
    return { ok: false, message: "Ce tournoi n'est pas un Major." };
  }
  if (tournament.majorPointsFinalizedAt) {
    return {
      ok: false,
      message: "Les points de ce Major sont déjà comptés : impossible de retirer le label Major.",
    };
  }

  db.update(schema.tournaments)
    .set({ isMajor: false, updatedAt: new Date() })
    .where(eq(schema.tournaments.id, tournament.id))
    .run();

  revalidateTournament(tournament.slug, session.user.username);
  revalidatePath(`/tournois/${tournament.slug}/bracket`);
  revalidatePath(`/organiser/${tournament.slug}`);
  revalidatePath("/points");
  return { ok: true, message: "Label Major retiré." };
}

export async function getTournamentStatusForUser(tournamentId: string): Promise<{
  status: TournamentStatus;
  isRegistered: boolean;
  isOrganizer: boolean;
  canRegister: boolean;
} | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const [tournament] = await db
    .select({ status: schema.tournaments.status, organizerId: schema.tournaments.organizerId })
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, tournamentId))
    .limit(1);
  if (!tournament) return null;
  const [registration] = await db
    .select({ id: schema.tournamentParticipants.id })
    .from(schema.tournamentParticipants)
    .where(
      and(
        eq(schema.tournamentParticipants.tournamentId, tournamentId),
        eq(schema.tournamentParticipants.userId, session.user.id),
      ),
    )
    .limit(1);
  return {
    status: tournament.status as TournamentStatus,
    isRegistered: Boolean(registration),
    isOrganizer: tournament.organizerId === session.user.id,
    canRegister: canRegister(getUserRole(session.user)),
  };
}
