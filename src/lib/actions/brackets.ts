"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { buildBracketPlan, getScoreLockedMatchIds, nextPowerOfTwo } from "@/lib/brackets";
import { insertBracketMatches } from "@/lib/actions/bracket-generation";
import { advanceRoundRobinInTx, getOrderedRoundRobinKeys } from "@/lib/round-robin-server";
import { buildRoundRobinRoundPlan } from "@/lib/round-robin";
import { checkAutoBye, setSlot } from "@/lib/actions/bracket-propagation";
import { buildRoster, participantKey } from "@/lib/participants";
import { finalizeMajorPointsInTx } from "@/lib/major-points";
import { matchCharacterTeamsSchema, validateMatchTeams } from "@/lib/match-teams";
import { winsNeeded } from "@/lib/best-of";
import type { ActionState } from "@/lib/actions/types";
import type { MatchStatus } from "@/db/schema/shared";
import type { BracketSide } from "@/db/schema/shared";

function revalidateBracket(slug: string, participantIds: string[] = []) {
  revalidatePath("/");
  revalidatePath("/tournois");
  revalidatePath("/tournois/" + slug);
  revalidatePath("/tournois/" + slug + "/bracket");
  revalidatePath("/organiser/" + slug);
  revalidatePath("/mes-tournois");
  if (participantIds.length) {
    const players = db
      .select({ username: schema.user.username })
      .from(schema.user)
      .where(inArray(schema.user.id, participantIds))
      .all();
    for (const p of players) {
      if (p.username) revalidatePath("/joueurs/" + p.username);
    }
  }
}

/** Mélange aléatoirement le placement (seed) des joueurs avant le démarrage de l'événement. */
export async function shuffleParticipantsAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const slug = String(formData.get("slug") ?? "");
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.slug, slug))
    .limit(1);
  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Seul l'organisateur peut mélanger les joueurs." };
  }
  if (tournament.status !== "open" || tournament.bracketGeneratedAt) {
    return { ok: false, message: "Le tirage est verrouillé après le démarrage de l'événement." };
  }
  if (tournament.customBracket) {
    return {
      ok: false,
      message:
        "Le placement de ce tournoi est personnalisé : modifie les cases du bracket à la place du shuffle.",
    };
  }

  const participants = await db
    .select()
    .from(schema.tournamentParticipants)
    .where(eq(schema.tournamentParticipants.tournamentId, tournament.id))
    .orderBy(asc(schema.tournamentParticipants.seed), asc(schema.tournamentParticipants.registeredAt));

  if (participants.length < 2) {
    return { ok: false, message: "Il faut au moins 2 joueurs inscrits pour mélanger le tirage." };
  }

  const shuffled = [...participants];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  db.transaction((tx) => {
    shuffled.forEach((p, idx) => {
      tx.update(schema.tournamentParticipants)
        .set({ seed: idx + 1 })
        .where(eq(schema.tournamentParticipants.id, p.id))
        .run();
    });
  });

  revalidateBracket(
    tournament.slug,
    shuffled.map((p) => p.userId).filter((id): id is string => Boolean(id)),
  );
  return { ok: true, message: "Placement des joueurs mélangé aléatoirement !" };
}

function parseSlotJson(raw: string | null): Array<string | null> | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map((v) => (v === null || v === "" || v === "BYE" ? null : String(v)));
  } catch {
    return null;
  }
}

/** Enregistre l'ordre personnalisé des cases du premier tour avant le démarrage. */
export async function saveCustomBracketSlotsAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const slug = String(formData.get("slug") ?? "");
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.slug, slug))
    .limit(1);
  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Seul l'organisateur peut modifier ce bracket." };
  }
  if (tournament.bracketGeneratedAt || tournament.status !== "open") {
    return { ok: false, message: "Le bracket est verrouillé après le démarrage." };
  }
  if (!tournament.customBracket) {
    return { ok: false, message: "Ce tournoi n'utilise pas de bracket personnalisé." };
  }

  const slots = parseSlotJson(String(formData.get("slots") ?? ""));
  const participants = db
    .select()
    .from(schema.tournamentParticipants)
    .where(eq(schema.tournamentParticipants.tournamentId, tournament.id))
    .all();
  const roster = buildRoster(
    participants.map((p) => ({
      id: p.id,
      userId: p.userId,
      guestName: p.guestName,
    })),
  );
  const validKeys = new Set(roster.keys());
  const size = nextPowerOfTwo(Math.max(2, participants.length));
  if (!slots || slots.length !== size || slots.some((k) => k !== null && !validKeys.has(k))) {
    return { ok: false, message: "Placement invalide : vérifie les joueurs sélectionnés." };
  }

  db.update(schema.tournaments)
    .set({ customBracketSlots: JSON.stringify(slots), updatedAt: new Date() })
    .where(eq(schema.tournaments.id, tournament.id))
    .run();

  revalidateBracket(
    tournament.slug,
    participants.map((p) => p.userId).filter((id): id is string => Boolean(id)),
  );
  return { ok: true, message: "Placement personnalisé enregistré." };
}

export async function generateBracketAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const slug = String(formData.get("slug") ?? "");
  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.slug, slug))
    .limit(1);

  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Seul l'organisateur peut générer le bracket." };
  }
  if (tournament.bracketGeneratedAt || tournament.status !== "open") {
    return { ok: false, message: "Le bracket est déjà généré ou le tournoi est fermé." };
  }

  const participants = db
    .select()
    .from(schema.tournamentParticipants)
    .where(eq(schema.tournamentParticipants.tournamentId, tournament.id))
    .orderBy(asc(schema.tournamentParticipants.registeredAt))
    .all();

  if (participants.length < 2) {
    return { ok: false, message: "Il faut au moins 2 joueurs inscrits pour générer le bracket." };
  }

  let customRound1Slots: Array<string | null> | undefined;
  if (tournament.customBracket) {
    const saved = parseSlotJson(tournament.customBracketSlots);
    const inputOverride = formData.has("customSlots")
      ? parseSlotJson(String(formData.get("customSlots") ?? ""))
      : null;
    const slots = inputOverride ?? saved;
    const size = nextPowerOfTwo(participants.length);
    const roster = buildRoster(
      participants.map((p) => ({
        id: p.id,
        userId: p.userId,
        guestName: p.guestName,
      })),
    );
    if (!slots || slots.length !== size || slots.some((k) => k !== null && !roster.has(k))) {
      return {
        ok: false,
        message: "Placement personnalisé incomplet ou invalide : enregistre les cases avant de démarrer.",
      };
    }
    customRound1Slots = slots;
  }

  const seeded = participants.filter((p) => p.seed !== null).sort((a, b) => (a.seed ?? 0) - (b.seed ?? 0));
  const unseeded = participants.filter((p) => p.seed === null);
  const ordered = [...seeded, ...unseeded].map((p, i) => ({ ...p, seed: i + 1 }));

  // Round Robin : on ne génère QUE le premier tour. Les tours suivants restent
  // inconnus jusqu'à la fin du tour en cours.
  if (tournament.format === "round_robin") {
    const now = new Date();
    const result = db.transaction((tx) => {
      for (const p of ordered) {
        tx.update(schema.tournamentParticipants)
          .set({ seed: p.seed })
          .where(eq(schema.tournamentParticipants.id, p.id))
          .run();
      }
      const playerKeys = getOrderedRoundRobinKeys(tx, tournament.id);
      const firstRoundPlan = buildRoundRobinRoundPlan(playerKeys, 1, tournament.bestOf);
      insertBracketMatches(tx, tournament.id, firstRoundPlan, now);
      tx.update(schema.tournaments)
        .set({ bracketGeneratedAt: now, status: "in_progress", updatedAt: now })
        .where(eq(schema.tournaments.id, tournament.id))
        .run();
      return { ok: true, message: "Tour 1 généré ! Les adversaires des tours suivants seront révélés à la fin de chaque tour.", slug: tournament.slug } as ActionState;
    });
    revalidateBracket(tournament.slug, ordered.map((p) => p.userId).filter((id): id is string => Boolean(id)));
    return result;
  }

  const rawPlan = buildBracketPlan({
    participants: ordered.map((p) => ({ userId: participantKey(p), seed: p.seed })),
    format: tournament.format as "single_elimination" | "double_elimination",
    regularBestOf: tournament.bestOf,
    finalsBestOf: tournament.finalsBestOf,
    customRound1Slots,
  });

  const now = new Date();
  const result = db.transaction((tx) => {
    for (const p of ordered) {
      if (p.seed !== null) {
        tx.update(schema.tournamentParticipants)
          .set({ seed: p.seed })
          .where(eq(schema.tournamentParticipants.id, p.id))
          .run();
      }
    }

    insertBracketMatches(tx, tournament.id, rawPlan, now);

    tx.update(schema.tournaments)
      .set({ bracketGeneratedAt: now, status: "in_progress", updatedAt: now })
      .where(eq(schema.tournaments.id, tournament.id))
      .run();

    return { ok: true, message: "Bracket généré !", slug: tournament.slug } as ActionState;
  });

  revalidateBracket(tournament.slug, ordered.map((p) => p.userId).filter((id): id is string => Boolean(id)));
  return result;
}

export async function submitScoreAction(formData: FormData): Promise<ActionState> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, message: "Vous devez être connecté." };

  const matchId = String(formData.get("matchId") ?? "");
  const score1 = Number(formData.get("score1"));
  const score2 = Number(formData.get("score2"));

  const [match] = await db
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1);
  if (!match) return { ok: false, message: "Match introuvable." };

  const [tournament] = await db
    .select()
    .from(schema.tournaments)
    .where(eq(schema.tournaments.id, match.tournamentId))
    .limit(1);
  if (!tournament) return { ok: false, message: "Tournoi introuvable." };
  if (tournament.organizerId !== session.user.id) {
    return { ok: false, message: "Seul l'organisateur peut saisir les scores." };
  }

  if (match.status !== "ready" && match.status !== "completed") {
    return { ok: false, message: "Ce match n'est pas prêt à être joué." };
  }
  if (!match.player1Id || !match.player2Id) {
    return { ok: false, message: "Les deux joueurs ne sont pas connus." };
  }

  if (
    !Number.isInteger(score1) ||
    !Number.isInteger(score2) ||
    score1 < 0 ||
    score2 < 0 ||
    score1 === score2
  ) {
    return { ok: false, message: "Saisis deux scores valides (pas d'égalité)." };
  }

  const wins = winsNeeded(match.bestOf);
  const firstWins = score1 > score2 ? score1 : score2;
  const firstLoses = score1 > score2 ? score2 : score1;
  if (firstWins !== wins || firstLoses >= wins) {
    return {
      ok: false,
      message: `Pour un ${match.bestOf === 3 ? "BO3 · Ft2" : match.bestOf === 5 ? "BO5 · Ft3" : "BO1 · Ft1"}, le vainqueur doit avoir ${wins} manches gagnées.`,
    };
  }

  let rawTeams: unknown;
  try {
    rawTeams = JSON.parse(String(formData.get("matchTeams") ?? ""));
  } catch {
    return { ok: false, message: "Équipes de personnages invalides." };
  }
  const parsedRawTeams = matchCharacterTeamsSchema.safeParse(rawTeams ?? { player1: [], player2: [] });
  if (!parsedRawTeams.success) {
    return {
      ok: false,
      message: parsedRawTeams.error.issues[0]?.message ?? "Équipes de personnages invalides.",
    };
  }
  const teams = validateMatchTeams(parsedRawTeams.data, match.bestOf, score1, score2);
  if (!teams.ok) {
    return { ok: false, message: teams.message };
  }

  const winnerId = score1 > score2 ? match.player1Id : match.player2Id;
  const loserId = score1 > score2 ? match.player2Id : match.player1Id;

  const outcome = db.transaction((tx) => {
    const [resetMatch] = tx
      .select()
      .from(schema.matches)
      .where(
        and(
          eq(schema.matches.tournamentId, tournament.id),
          eq(schema.matches.bracketSide, "grand_final"),
          eq(schema.matches.matchNumber, 2),
        ),
      )
      .limit(1)
      .all();

    const allMatches = tx
      .select({
        id: schema.matches.id,
        bracketSide: schema.matches.bracketSide,
        round: schema.matches.round,
        matchNumber: schema.matches.matchNumber,
        nextMatchId: schema.matches.nextMatchId,
        loserNextMatchId: schema.matches.loserNextMatchId,
        status: schema.matches.status,
      })
      .from(schema.matches)
      .where(eq(schema.matches.tournamentId, tournament.id))
      .all();

    const locked = getScoreLockedMatchIds(
      allMatches.map((m) => ({
        ...m,
        bracketSide: m.bracketSide as BracketSide,
        status: m.status as MatchStatus,
      })),
      tournament.status !== "in_progress",
    );
    if (locked.has(match.id)) {
      return { ok: false, message: "Impossible de modifier ce score : un match suivant a déjà été joué." } as ActionState;
    }

    tx.update(schema.matches)
      .set({ status: "completed", winnerId, score1, score2, updatedAt: new Date() })
      .where(eq(schema.matches.id, matchId))
      .run();

    tx.delete(schema.matchCharacterTeams)
      .where(eq(schema.matchCharacterTeams.matchId, matchId))
      .run();
    const now = new Date();
    for (const [side, list] of [
      ["player1", teams.data.player1],
      ["player2", teams.data.player2],
    ] as const) {
      for (const [index, characterIds] of list.entries()) {
        tx.insert(schema.matchCharacterTeams)
          .values({
            id: randomUUID(),
            matchId,
            side,
            teamOrder: index + 1,
            characterIds: JSON.stringify(characterIds),
            createdAt: now,
          })
          .run();
      }
    }

    if (tournament.format === "round_robin") {
      const roundRobinMessage = advanceRoundRobinInTx(tx, tournament, now);
      return {
        ok: true,
        message: roundRobinMessage
          ? `Score enregistré. ${roundRobinMessage}`
          : "Score enregistré.",
      } as ActionState;
    }

    if (match.nextMatchId && match.nextSlot) {
      setSlot(tx, match.nextMatchId, match.nextSlot, winnerId);
      checkAutoBye(tx, match.nextMatchId);
    }
    if (match.loserNextMatchId && match.loserNextSlot) {
      setSlot(tx, match.loserNextMatchId, match.loserNextSlot, loserId);
      checkAutoBye(tx, match.loserNextMatchId);
    }

    if (match.bracketSide === "grand_final" && resetMatch && match.matchNumber === 1) {
      // Reset activé : Set 1 en BO5 · Ft3. Le joueur issu du Winner ne doit remporter
      // qu'un seul set ; celui issu du Loser doit en gagner deux (3-2 puis 3-1).
      const upperPlayerWon = winnerId === match.player1Id;
      tx.update(schema.matches)
        .set({
          player1Id: match.player1Id,
          player2Id: match.player2Id,
          status: upperPlayerWon ? "pending" : "ready",
          updatedAt: new Date(),
        })
        .where(eq(schema.matches.id, resetMatch.id))
        .run();

      if (upperPlayerWon) {
        tx.update(schema.tournaments)
          .set({ status: "completed", updatedAt: new Date() })
          .where(eq(schema.tournaments.id, tournament.id))
          .run();
        finalizeMajorPointsInTx(tx, tournament.id);
      }
    } else if (
      match.bracketSide === "grand_final" ||
      (tournament.format === "single_elimination" &&
        match.bracketSide === "upper" &&
        !match.nextMatchId)
    ) {
      // Pas de reset, ou Set 2 du reset, ou finale Single Elimination :
      // le vainqueur de ce match est champion.
      tx.update(schema.tournaments)
        .set({ status: "completed", updatedAt: new Date() })
        .where(eq(schema.tournaments.id, tournament.id))
        .run();
      finalizeMajorPointsInTx(tx, tournament.id);
    }

    return { ok: true, message: "Score enregistré et bracket mis à jour." } as ActionState;
  });

  if (outcome.ok) {
    const participants = await db
      .select({ userId: schema.tournamentParticipants.userId })
      .from(schema.tournamentParticipants)
      .where(eq(schema.tournamentParticipants.tournamentId, tournament.id));
    revalidateBracket(
    tournament.slug,
    participants.map((p) => p.userId).filter((id): id is string => Boolean(id)),
  );
  }
  return outcome;
}
