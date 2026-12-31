import { getMatchLabel } from "@/lib/brackets";
import type { BracketMatch, BracketPlayer } from "@/lib/queries/brackets";
import type { TournamentFormat } from "@/db/schema/shared";

export type Standing = {
  rank: number;
  player: BracketPlayer;
  eliminatedIn: string | null;
  wins: number;
  losses: number;
  /** Différence de manches (Round Robin). */
  setDiff?: number;
  majorPoints: number | null;
  placementBonus: number | null;
};

/**
 * Classement Round Robin : victoires, puis différence de manches, puis moins
 * de défaites, puis ordre alphabétique. Les BYE ne comptent pas dans le bilan.
 */
export function computeRoundRobinStandings(
  matches: BracketMatch[],
  participants: BracketPlayer[],
): Standing[] {
  const roster = new Map<string, BracketPlayer>();
  for (const p of participants) roster.set(p.id, p);
  for (const m of matches) {
    if (m.player1) roster.set(m.player1.id, m.player1);
    if (m.player2) roster.set(m.player2.id, m.player2);
  }

  const stats = new Map<string, { wins: number; losses: number; setDiff: number }>();
  const ensure = (id: string) => {
    const s = stats.get(id) ?? { wins: 0, losses: 0, setDiff: 0 };
    stats.set(id, s);
    return s;
  };

  for (const match of matches) {
    if (match.status !== "completed" || !match.winnerId) continue;
    const loserId = opponentId(match);
    if (!loserId) continue;
    const diff = (match.score1 ?? 0) - (match.score2 ?? 0);
    ensure(match.winnerId).wins += 1;
    ensure(match.winnerId).setDiff += match.winnerId === match.player1?.id ? diff : -diff;
    ensure(loserId).losses += 1;
    ensure(loserId).setDiff += loserId === match.player1?.id ? diff : -diff;
  }

  const ranked = [...roster.values()].map((player) => ({
    player,
    ...(stats.get(player.id) ?? { wins: 0, losses: 0, setDiff: 0 }),
  }));

  ranked.sort(
    (a, b) =>
      b.wins - a.wins ||
      b.setDiff - a.setDiff ||
      a.losses - b.losses ||
      a.player.displayName.localeCompare(b.player.displayName),
  );

  return ranked.map((entry, index) => ({
    rank: index + 1,
    player: entry.player,
    eliminatedIn: index === 0 ? "Champion" : null,
    wins: entry.wins,
    losses: entry.losses,
    setDiff: entry.setDiff,
    majorPoints: null,
    placementBonus: null,
  }));
}

function opponentId(match: BracketMatch): string | null {
  return [match.player1?.id, match.player2?.id].find(
    (id) => id !== null && id !== match.winnerId,
  ) ?? null;
}

/**
 * Classement final déduit de l'ordre d'élimination :
 * - Champion / finaliste : issus du dernier match de Grande Finale joué.
 * - Double Elimination : élimination à chaque défaite en Loser bracket (du plus tardif au plus tôt).
 * - Single Elimination : élimination à chaque défaite en Winner bracket.
 */
export function computeFinalStandings(
  matches: BracketMatch[],
  participants: BracketPlayer[],
  upperRounds: number,
  format: TournamentFormat,
  awards?: Map<string, { totalPoints: number; placementBonus: number }>,
): Standing[] {
  const completed = matches.filter((m) => m.status === "completed" && m.winnerId);
  const deciding = completed
    .filter(
      (m) =>
        m.bracketSide === "grand_final" ||
        (format === "single_elimination" &&
          m.bracketSide === "upper" &&
          m.round === upperRounds),
    )
    .sort((a, b) => b.matchNumber - a.matchNumber)[0];
  if (!deciding) return [];

  const championId = deciding.winnerId!;
  const runnerUpId = opponentId(deciding);

  const roster = new Map<string, BracketPlayer>();
  for (const p of participants) roster.set(p.id, p);
  for (const m of matches) {
    if (m.player1) roster.set(m.player1.id, m.player1);
    if (m.player2) roster.set(m.player2.id, m.player2);
  }

  const eliminationSide = format === "double_elimination" ? "lower" : "upper";
  const eliminations = new Map<string, { order: number; label: string }>();
  const stats = new Map<string, { wins: number; losses: number }>();

  for (const match of completed) {
    if (match.winnerId) {
      const current = stats.get(match.winnerId) ?? { wins: 0, losses: 0 };
      current.wins += 1;
      stats.set(match.winnerId, current);
    }
    const loserId = opponentId(match);
    if (!loserId) continue;
    const current = stats.get(loserId) ?? { wins: 0, losses: 0 };
    current.losses += 1;
    stats.set(loserId, current);

    if (match.bracketSide === eliminationSide) {
      eliminations.set(loserId, {
        order: match.round * 1000 + match.matchNumber,
        label: getMatchLabel(
          match.bracketSide,
          match.round,
          match.matchNumber,
          upperRounds,
          format,
        ).title,
      });
    }
  }

  const ranked = [...roster.values()].map((player) => ({
    player,
    elim: eliminations.get(player.id) ?? null,
    wins: stats.get(player.id)?.wins ?? 0,
    losses: stats.get(player.id)?.losses ?? 0,
  }));

  ranked.sort((a, b) => {
    if (a.player.id === championId) return -1;
    if (b.player.id === championId) return 1;
    if (a.player.id === runnerUpId) return -1;
    if (b.player.id === runnerUpId) return 1;
    if (a.elim && b.elim) {
      return (
        b.elim.order - a.elim.order ||
        b.wins - a.wins ||
        a.losses - b.losses ||
        a.player.displayName.localeCompare(b.player.displayName)
      );
    }
    if (a.elim) return -1;
    if (b.elim) return 1;
    return a.player.displayName.localeCompare(b.player.displayName);
  });

  return ranked.map((entry, index) => {
    const award = awards?.get(entry.player.id);
    return {
      rank: index + 1,
      player: entry.player,
      eliminatedIn:
        entry.player.id === championId
          ? "Champion"
          : entry.player.id === runnerUpId
            ? "Finaliste"
            : entry.elim?.label ?? null,
      wins: entry.wins,
      losses: entry.losses,
      majorPoints: award?.totalPoints ?? null,
      placementBonus: award?.placementBonus ?? null,
    };
  });
}
