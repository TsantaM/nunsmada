import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { insertBracketMatches } from "@/lib/actions/bracket-generation";
import { buildRoundRobinRoundPlan, getRoundRobinProgress, resolveRoundRobinTarget } from "@/lib/round-robin";
import { participantKey } from "@/lib/participants";
import type { MatchStatus } from "@/db/schema/shared";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Liste ordonnée des clés de participants (seed tiré au sort au démarrage). */
export function getOrderedRoundRobinKeys(tx: Tx, tournamentId: string): string[] {
  const participants = tx
    .select()
    .from(schema.tournamentParticipants)
    .where(eq(schema.tournamentParticipants.tournamentId, tournamentId))
    .orderBy(asc(schema.tournamentParticipants.seed), asc(schema.tournamentParticipants.registeredAt))
    .all();
  return participants.map(participantKey);
}

/**
 * Après une saisie de score : si le tour est terminé, révèle le tour suivant
 * (jamais avant), ou clôt le tournoi si la cible de tours est atteinte.
 */
export function advanceRoundRobinInTx(
  tx: Tx,
  tournament: typeof schema.tournaments.$inferSelect,
  now: Date,
): string | null {
  const rows = tx
    .select({ round: schema.matches.round, status: schema.matches.status })
    .from(schema.matches)
    .where(eq(schema.matches.tournamentId, tournament.id))
    .all();
  const playerKeys = getOrderedRoundRobinKeys(tx, tournament.id);
  const target = resolveRoundRobinTarget(tournament.roundRobinRounds, playerKeys.length);
  const progress = getRoundRobinProgress(
    rows.map((r) => ({ round: r.round, status: r.status as MatchStatus })),
    target,
  );

  if (progress.finished) {
    tx.update(schema.tournaments)
      .set({ status: "completed", updatedAt: now })
      .where(eq(schema.tournaments.id, tournament.id))
      .run();
    return "Round Robin terminé !";
  }

  if (
    progress.completedRounds >= 1 &&
    progress.completedRounds === progress.generatedRounds &&
    progress.completedRounds < target
  ) {
    const nextRound = progress.completedRounds + 1;
    const plan = buildRoundRobinRoundPlan(playerKeys, nextRound, tournament.bestOf);
    insertBracketMatches(tx, tournament.id, plan, now);
    return `Tour ${nextRound} révélé : les adversaires sont connus !`;
  }

  return null;
}
