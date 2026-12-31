import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { MatchStatus } from "@/db/schema/shared";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function setSlot(
  tx: Tx,
  matchId: string,
  slot: number,
  playerId: string | null,
  bye?: boolean,
) {
  const [match] = tx
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1)
    .all();
  if (!match) return;

  const player1Id = slot === 1 ? playerId : match.player1Id;
  const player2Id = slot === 2 ? playerId : match.player2Id;
  const status: MatchStatus =
    match.status === "completed" || match.status === "bye"
      ? match.status
      : player1Id && player2Id
        ? "ready"
        : "pending";

  const values: Partial<typeof schema.matches.$inferInsert> = { updatedAt: new Date(), status };
  if (slot === 1) {
    values.player1Id = playerId;
    if (bye !== undefined) values.slot1Bye = bye;
  } else {
    values.player2Id = playerId;
    if (bye !== undefined) values.slot2Bye = bye;
  }
  tx.update(schema.matches).set(values).where(eq(schema.matches.id, matchId)).run();
}

/** Propage automatiquement un bye lorsque les deux créneaux sont résolus et qu'au moins un est un bye. */
export function checkAutoBye(tx: Tx, matchId: string, visited = new Set<string>()): boolean {
  if (visited.has(matchId)) return false;
  visited.add(matchId);

  const [match] = tx
    .select()
    .from(schema.matches)
    .where(eq(schema.matches.id, matchId))
    .limit(1)
    .all();
  if (!match || match.status === "completed" || match.status === "bye") return false;

  const slot1Resolved = match.slot1Bye || Boolean(match.player1Id);
  const slot2Resolved = match.slot2Bye || Boolean(match.player2Id);
  if (!slot1Resolved || !slot2Resolved || (!match.slot1Bye && !match.slot2Bye)) {
    return false;
  }

  const winnerId = match.slot1Bye ? match.player2Id : match.player1Id;

  tx.update(schema.matches)
    .set({ status: "bye", winnerId, updatedAt: new Date() })
    .where(eq(schema.matches.id, matchId))
    .run();

  if (match.nextMatchId && match.nextSlot) {
    setSlot(tx, match.nextMatchId, match.nextSlot, winnerId, winnerId === null);
  }
  if (match.loserNextMatchId && match.loserNextSlot) {
    // Aucun perdant n'existe pour un match bye.
    setSlot(tx, match.loserNextMatchId, match.loserNextSlot, null, true);
  }

  let changed = true;
  if (match.nextMatchId) {
    changed = checkAutoBye(tx, match.nextMatchId, visited) || changed;
  }
  if (match.loserNextMatchId) {
    changed = checkAutoBye(tx, match.loserNextMatchId, visited) || changed;
  }
  return changed;
}
