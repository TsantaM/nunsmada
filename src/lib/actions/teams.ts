"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { canRegister, getUserRole } from "@/lib/roles";
import { normalizePlayerName, parsePlayerList } from "@/lib/participants";
import { normalizeAlphanumeric } from "@/lib/team-names";
import { slugify } from "@/lib/utils";
import { createTeamSchema, addTeamMembersSchema } from "@/lib/validations/teams";
import type { ActionState } from "@/lib/actions/types";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type AddMembersResult = ActionState & {
  slug?: string;
  added?: Array<{ id: string; username: string | null }>;
};

function revalidateTeams(slug?: string | null, usernames: string[] = [], userIds: string[] = []) {
  revalidatePath("/");
  revalidatePath("/equipes");
  revalidatePath("/points");
  revalidatePath("/profil");
  revalidatePath("/tournois");
  revalidatePath("/mes-tournois");
  if (slug) revalidatePath(`/equipes/${slug}`);
  for (const username of usernames) {
    if (username) revalidatePath(`/joueurs/${username}`);
  }

  // Les noms affichés dans les brackets, listes d'inscrits et classements finaux
  // dépendent de l'équipe : invalide aussi les tournois des joueurs concernés.
  if (userIds.length > 0) {
    const participations = db
      .select({ slug: schema.tournaments.slug })
      .from(schema.tournamentParticipants)
      .innerJoin(schema.tournaments, eq(schema.tournamentParticipants.tournamentId, schema.tournaments.id))
      .where(inArray(schema.tournamentParticipants.userId, userIds))
      .all();
    for (const p of participations) {
      revalidatePath(`/tournois/${p.slug}`);
      revalidatePath(`/tournois/${p.slug}/bracket`);
      revalidatePath(`/organiser/${p.slug}`);
    }
  }
}

export async function createTeamAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent créer une équipe." };
  }

  const parsed = createTeamSchema.safeParse({
    name: formData.get("name"),
    tag: formData.get("tag"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Veuillez corriger le nom et le diminutif.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, tag } = parsed.data;
  const nameNorm = normalizeAlphanumeric(name);
  const tagNorm = normalizeAlphanumeric(tag);

  const result = db.transaction((tx: Tx) => {
    const [current] = tx
      .select({ teamId: schema.user.teamId, username: schema.user.username })
      .from(schema.user)
      .where(eq(schema.user.id, session.user.id))
      .limit(1)
      .all();
    if (current?.teamId) {
      return { ok: false, message: "Tu es déjà membre d'une équipe. Quitte-la d'abord pour en créer une." } as ActionState;
    }

    const existing = tx
      .select({ nameNormalized: schema.teams.nameNormalized, tagNormalized: schema.teams.tagNormalized })
      .from(schema.teams)
      .all();
    if (existing.some((t) => t.nameNormalized === nameNorm)) {
      return { ok: false, message: "Ce nom d'équipe est déjà pris.", fieldErrors: { name: ["Nom déjà utilisé."] } } as ActionState;
    }
    if (existing.some((t) => t.tagNormalized === tagNorm)) {
      return { ok: false, message: "Ce diminutif est déjà utilisé.", fieldErrors: { tag: ["Diminutif déjà utilisé."] } } as ActionState;
    }

    const baseSlug = slugify(name) || "equipe";
    let slug = baseSlug;
    let suffix = 2;
    const slugs = new Set(
      tx.select({ slug: schema.teams.slug }).from(schema.teams).all().map((t) => t.slug),
    );
    while (slugs.has(slug)) slug = `${baseSlug}-${suffix++}`;

    const teamId = crypto.randomUUID();
    tx.insert(schema.teams)
      .values({
        id: teamId,
        slug,
        name,
        nameNormalized: nameNorm,
        tag,
        tagNormalized: tagNorm,
        createdBy: session.user.id,
        createdAt: new Date(),
      })
      .run();

    tx.update(schema.user)
      .set({ teamId, teamTag: tag })
      .where(eq(schema.user.id, session.user.id))
      .run();

    return { ok: true, message: `Équipe « ${name} » (${tag}) créée.`, slug } as ActionState;
  });

  if (!result.ok) return result;
  revalidateTeams(result.slug, [session.user.username ?? session.user.name], [session.user.id]);
  return result;
}

export async function addTeamMembersAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent rejoindre une équipe." };
  }

  const parsed = addTeamMembersSchema.safeParse({ playerList: formData.get("playerList") });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Liste invalide." };
  }

  const names = parsePlayerList(parsed.data.playerList);
  if (names.length === 0) return { ok: false, message: "Aucun pseudo valide trouvé." };

  const result = db.transaction((tx: Tx): AddMembersResult => {
    const [current] = tx
      .select({
        id: schema.user.id,
        username: schema.user.username,
        teamId: schema.user.teamId,
        teamTag: schema.user.teamTag,
      })
      .from(schema.user)
      .where(eq(schema.user.id, session.user.id))
      .limit(1)
      .all();
    if (!current?.teamId || !current.teamTag) {
      return { ok: false, message: "Tu ne fais partie d'aucune équipe." } as ActionState;
    }
    const [team] = tx
      .select()
      .from(schema.teams)
      .where(eq(schema.teams.id, current.teamId))
      .limit(1)
      .all();
    if (!team) return { ok: false, message: "Équipe introuvable." } as ActionState;

    const users = tx
      .select({
        id: schema.user.id,
        username: schema.user.username,
        displayUsername: schema.user.displayUsername,
        name: schema.user.name,
        role: schema.user.role,
        teamId: schema.user.teamId,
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

    const toAdd: Array<(typeof users)[number]> = [];
    for (const name of names) {
      const user = byNormalized.get(normalizePlayerName(name));
      if (!user) {
        return {
          ok: false,
          message: `Pseudo introuvable : « ${name} ». Seuls les comptes joueurs peuvent être ajoutés.`,
        } as ActionState;
      }
      if (!canRegister(getUserRole(user))) {
        return { ok: false, message: "Les organisateurs et administrateurs ne peuvent pas être membres d'une équipe." } as ActionState;
      }
      if (user.teamId === team.id) {
        return { ok: false, message: `« ${user.displayUsername ?? user.name} » est déjà dans l'équipe.` } as ActionState;
      }
      if (user.teamId) {
        return { ok: false, message: `« ${user.displayUsername ?? user.name} » appartient déjà à une autre équipe.` } as ActionState;
      }
      toAdd.push(user);
    }

    const now = new Date();
    for (const user of toAdd) {
      tx.update(schema.user)
        .set({ teamId: team.id, teamTag: team.tag, updatedAt: now })
        .where(eq(schema.user.id, user.id))
        .run();
    }

    return {
      ok: true,
      message: `${toAdd.length} joueur${toAdd.length > 1 ? "s" : ""} ajouté${toAdd.length > 1 ? "s" : ""} à « ${team.name} ».`,
      slug: team.slug,
      added: toAdd.map((u) => ({ id: u.id, username: u.username })),
    } as const;
  });

  if (!result.ok) return result;
  const added = result.added ?? [];
  revalidateTeams(
    result.slug,
    [session.user.username ?? session.user.name, ...added.map((u) => u.username ?? "")],
    [session.user.id, ...added.map((u) => u.id)],
  );
  return { ok: true, message: result.message };
}

export async function leaveTeamAction(): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };
  if (getUserRole(session.user) !== "player") {
    return { ok: false, message: "Seuls les joueurs peuvent quitter une équipe." };
  }

  const result = db.transaction((tx: Tx) => {
    const [current] = tx
      .select({ id: schema.user.id, username: schema.user.username, teamId: schema.user.teamId })
      .from(schema.user)
      .where(eq(schema.user.id, session.user.id))
      .limit(1)
      .all();
    if (!current?.teamId) {
      return { ok: false, message: "Tu ne fais partie d'aucune équipe." } as ActionState;
    }

    const [team] = tx
      .select({ id: schema.teams.id, slug: schema.teams.slug, name: schema.teams.name })
      .from(schema.teams)
      .where(eq(schema.teams.id, current.teamId))
      .limit(1)
      .all();

    tx.update(schema.user)
      .set({ teamId: null, teamTag: null, updatedAt: new Date() })
      .where(eq(schema.user.id, current.id))
      .run();

    const remaining = tx
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.teamId, current.teamId))
      .all();
    const removedTeam = remaining.length === 0;
    if (removedTeam) {
      tx.delete(schema.teams).where(eq(schema.teams.id, current.teamId)).run();
    }

    return {
      ok: true,
      message: removedTeam
        ? `Tu as quitté « ${team?.name ?? "l'équipe"} » ; l'équipe n'ayant plus de membre, elle a été supprimée.`
        : `Tu as quitté « ${team?.name ?? "l'équipe"} ».`,
      slug: removedTeam ? null : (team?.slug ?? null),
    } as const;
  });

  if (!result.ok) return result;
  revalidateTeams(result.slug, [session.user.username ?? session.user.name], [session.user.id]);
  return { ok: true, message: result.message };
}
