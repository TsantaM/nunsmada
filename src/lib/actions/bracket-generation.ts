import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { checkAutoBye } from "@/lib/actions/bracket-propagation";
import type { PlannedMatch } from "@/lib/brackets";
import type { BracketSide, MatchStatus } from "@/db/schema/shared";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Insère les matchs d'un plan de bracket, résout les créneaux initiaux et propage les BYE.
 * Appelé à la création d'un tournoi personnalisé démarré et au démarrage classique.
 */
export function insertBracketMatches(
  tx: Tx,
  tournamentId: string,
  plan: PlannedMatch[],
  now: Date,
): void {
  const prefix = `${tournamentId}:`;
  const withPrefix = (id: string | null) => (id ? `${prefix}${id}` : null);
  const prefixed = plan.map((match) => ({
    ...match,
    id: `${prefix}${match.id}`,
    nextMatchId: withPrefix(match.nextMatchId),
    loserNextMatchId: withPrefix(match.loserNextMatchId),
    sources: match.sources.map((source) =>
      "matchId" in source ? { ...source, matchId: `${prefix}${source.matchId}` } : source,
    ) as typeof match.sources,
  }));

  const byId = new Map<string, typeof schema.matches.$inferSelect>();

  for (const planned of prefixed) {
    const [row] = tx
      .insert(schema.matches)
      .values({
        id: planned.id,
        tournamentId,
        bracketSide: planned.bracketSide as BracketSide,
        round: planned.round,
        matchNumber: planned.matchNumber,
        bestOf: planned.bestOf,
        status: "pending",
        nextMatchId: planned.nextMatchId,
        nextSlot: planned.nextSlot,
        loserNextMatchId: planned.loserNextMatchId,
        loserNextSlot: planned.loserNextSlot,
        createdAt: now,
        updatedAt: now,
      })
      .returning()
      .all();
    byId.set(planned.id, row);
  }

  for (const planned of prefixed) {
    const row = byId.get(planned.id)!;
    const resolved: [string | null, boolean][] = planned.sources.map((source, idx) => {
      const forcedBye = idx === 0 ? row.slot1Bye : row.slot2Bye;
      if (source.type === "player") {
        return [source.playerId, forcedBye || source.playerId === null];
      }
      if (source.type === "empty") {
        return [null, forcedBye];
      }
      const origin = byId.get(source.matchId);
      if (!origin) return [null, forcedBye];
      if (source.type === "winner") {
        return [origin.winnerId, forcedBye];
      }
      return [null, forcedBye || origin.status === "bye"];
    }) as [string | null, boolean][];

    const player1Id = resolved[0][0];
    const player2Id = resolved[1][0];
    const slot1Bye = resolved[0][1];
    const slot2Bye = resolved[1][1];
    let status: MatchStatus = player1Id && player2Id ? "ready" : "pending";
    let winnerId: string | null = null;

    if ((player1Id && slot2Bye) || (player2Id && slot1Bye)) {
      status = "bye";
      winnerId = player1Id ?? player2Id;
    }

    const [updated] = tx
      .update(schema.matches)
      .set({ player1Id, player2Id, slot1Bye, slot2Bye, status, winnerId, updatedAt: now })
      .where(eq(schema.matches.id, planned.id))
      .returning()
      .all();
    byId.set(planned.id, updated);
  }

  // Propagation fixpoint des byes (notamment pour les brackets à nombre non puissance de 2).
  for (let pass = 0; pass <= prefixed.length; pass++) {
    let changed = false;
    for (const planned of prefixed) {
      changed = checkAutoBye(tx, planned.id) || changed;
    }
    if (!changed) break;
  }
}
