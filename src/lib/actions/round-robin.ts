"use server";

import { and, eq, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth";
import { getRoundRobinProgress, MAX_ROUND_ROBIN_ROUNDS, resolveRoundRobinTarget } from "@/lib/round-robin";
import { getOrderedRoundRobinKeys } from "@/lib/round-robin-server";
import type { ActionState } from "@/lib/actions/types";
import type { MatchStatus } from "@/db/schema/shared";

function revalidateRoundRobin(slug: string) {
  revalidatePath("/");
  revalidatePath("/tournois");
  revalidatePath(`/tournois/${slug}`);
  revalidatePath(`/tournois/${slug}/bracket`);
  revalidatePath(`/organiser/${slug}`);
  revalidatePath("/mes-tournois");
}

/**
 * Modifie le nombre de tours d'un Round Robin, y compris après le démarrage.
 * Vide = Round Robin complet (chaque joueur affronte chacun).
 * Les scores déjà saisis dans les tours conservés restent intacts ; seuls les
 * matchs au-delà du nouveau nombre de tours sont retirés.
 */
export async function updateRoundRobinRoundsAction(formData: FormData): Promise<ActionState> {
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
    return { ok: false, message: "Seul l'organisateur peut modifier les tours." };
  }
  if (tournament.format !== "round_robin") {
    return { ok: false, message: "Ce tournoi n'est pas un Round Robin." };
  }
  if (tournament.status === "cancelled" || tournament.status === "completed") {
    return { ok: false, message: "Ce tournoi est clos : les tours ne peuvent plus être modifiés." };
  }

  const raw = String(formData.get("rounds") ?? "").trim();
  let requested: number | null = null;
  if (raw !== "") {
    requested = Number(raw);
    if (!Number.isInteger(requested) || requested < 1 || requested > MAX_ROUND_ROBIN_ROUNDS) {
      return { ok: false, message: `Choisis entre 1 et ${MAX_ROUND_ROBIN_ROUNDS} tours, ou laisse vide pour le complet.` };
    }
  }

  const result = db.transaction((tx) => {
    const playerKeys = getOrderedRoundRobinKeys(tx, tournament.id);
    if (playerKeys.length < 2) {
      return { ok: false, message: "Il faut au moins 2 joueurs pour un Round Robin." } as ActionState;
    }
    const cycle = resolveRoundRobinTarget(requested, playerKeys.length);
    const now = new Date();

    const rows = tx
      .select({ round: schema.matches.round, status: schema.matches.status })
      .from(schema.matches)
      .where(eq(schema.matches.tournamentId, tournament.id))
      .all();
    const progress = getRoundRobinProgress(
      rows.map((r) => ({ round: r.round, status: r.status as MatchStatus })),
      cycle,
    );

    // Tous les matchs au-delà du nouveau nombre de tours sont retirés (avec leurs
    // équipes de personnages en cascade), joués ou non : ils ne comptent plus.
    // Les scores des tours conservés restent intacts.
    tx.delete(schema.matches)
      .where(
        and(
          eq(schema.matches.tournamentId, tournament.id),
          gt(schema.matches.round, cycle),
        ),
      )
      .run();

    tx.update(schema.tournaments)
      .set({
        roundRobinRounds: requested,
        status: progress.finished ? "completed" : tournament.status,
        updatedAt: now,
      })
      .where(eq(schema.tournaments.id, tournament.id))
      .run();

    return {
      ok: true,
      message: progress.finished
        ? `Nombre de tours mis à jour (${cycle}) : tous les tours prévus sont terminés, le tournoi est clôturé.`
        : requested === null
          ? `Round Robin complet rétabli (${cycle} tours au maximum).`
          : `Nombre de tours fixé à ${Math.min(requested, cycle)}.`,
      slug: tournament.slug,
    } as ActionState;
  });

  revalidateRoundRobin(tournament.slug);
  return result;
}
