import { io } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { CHARACTER_BY_ID, isCharacterId, type Character } from "@/lib/characters";

const MONTH_NAMES = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
] as const;

export type UsagePeriodOption = {
  key: string;
  label: string;
  group: "Périodes rapides" | "Années" | "Mois";
};

export type CharacterPartner = {
  character: Character;
  /** Nombre d'équipes contenant à la fois ce personnage et le personnage consulté. */
  teams: number;
  /** Part des équipes du personnage consulté qui contiennent aussi celui-ci. */
  rate: number;
};

export type CharacterUsageEntry = {
  rank: number;
  character: Character;
  /** Nombre d'équipes enregistrées contenant ce personnage. */
  teams: number;
  /** Pourcentage des équipes enregistrées sur la période. */
  usageRate: number;
  matches: number;
  wins: number;
  winRate: number;
  tournaments: number;
  players: number;
  /** Personnages les plus souvent alignés dans les mêmes équipes. */
  partners: CharacterPartner[];
};

export type CharacterUsageData = {
  period: string;
  periodLabel: string;
  periods: UsagePeriodOption[];
  totalTeams: number;
  totalMatches: number;
  totalTournaments: number;
  distinctCharacters: number;
  entries: CharacterUsageEntry[];
};

type UsageRow = {
  characterIds: string;
  matchId: string;
  side: string;
  player1Id: string | null;
  player2Id: string | null;
  winnerId: string | null;
  tournamentId: string;
  createdAt: Date;
};

function parseCharacterIds(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((v): v is string => typeof v === "string" && isCharacterId(v)))];
  } catch {
    return [];
  }
}

function periodBounds(key: string, now: Date): { from: number | null; to: number | null } {
  if (key === "30d" || key === "90d") {
    const days = key === "30d" ? 30 : 90;
    return { from: now.getTime() - days * 24 * 60 * 60 * 1000, to: null };
  }
  if (/^\d{4}$/.test(key)) {
    const year = Number(key);
    return { from: new Date(year, 0, 1).getTime(), to: new Date(year + 1, 0, 1).getTime() };
  }
  if (/^\d{4}-\d{2}$/.test(key)) {
    const [year, month] = key.split("-").map(Number);
    if (month >= 1 && month <= 12) {
      return {
        from: new Date(year, month - 1, 1).getTime(),
        to: new Date(year, month, 1).getTime(),
      };
    }
  }
  return { from: null, to: null };
}

export function formatUsagePeriodLabel(key: string): string {
  if (key === "all") return "Toutes les périodes";
  if (key === "30d") return "30 derniers jours";
  if (key === "90d") return "90 derniers jours";
  if (/^\d{4}$/.test(key)) return `Année ${key}`;
  if (/^\d{4}-\d{2}$/.test(key)) {
    const [year, month] = key.split("-").map(Number);
    if (month >= 1 && month <= 12) return `${MONTH_NAMES[month - 1]} ${year}`;
  }
  return key;
}

/** Construit les périodes disponibles à partir des dates réelles d'enregistrement des équipes. */
function buildPeriodOptions(rows: readonly UsageRow[]): UsagePeriodOption[] {
  const years = new Set<string>();
  const months = new Set<string>();
  for (const row of rows) {
    const date = row.createdAt;
    years.add(String(date.getFullYear()));
    months.add(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`);
  }

  return [
    { key: "all", label: "Toutes les périodes", group: "Périodes rapides" },
    { key: "30d", label: "30 derniers jours", group: "Périodes rapides" },
    { key: "90d", label: "90 derniers jours", group: "Périodes rapides" },
    ...[...years].sort().reverse().map((key) => ({
      key,
      label: formatUsagePeriodLabel(key),
      group: "Années" as const,
    })),
    ...[...months].sort().reverse().map((key) => ({
      key,
      label: formatUsagePeriodLabel(key),
      group: "Mois" as const,
    })),
  ];
}

/**
 * Statistiques d'usage des personnages, calculées à partir des équipes réellement
 * alignées sur les matchs terminés (table `match_character_teams`).
 * Une équipe = un joueur dans un match ; le % d'usage est la part des équipes
 * enregistrées sur la période qui contiennent le personnage.
 */
export async function getCharacterUsage(requestedPeriod?: string): Promise<CharacterUsageData> {
  await io();

  const rows: UsageRow[] = db
    .select({
      characterIds: schema.matchCharacterTeams.characterIds,
      matchId: schema.matchCharacterTeams.matchId,
      side: schema.matchCharacterTeams.side,
      player1Id: schema.matches.player1Id,
      player2Id: schema.matches.player2Id,
      winnerId: schema.matches.winnerId,
      tournamentId: schema.tournaments.id,
      createdAt: schema.matchCharacterTeams.createdAt,
    })
    .from(schema.matchCharacterTeams)
    .innerJoin(schema.matches, eq(schema.matchCharacterTeams.matchId, schema.matches.id))
    .innerJoin(schema.tournaments, eq(schema.matches.tournamentId, schema.tournaments.id))
    .where(
      and(eq(schema.matches.status, "completed"), ne(schema.tournaments.status, "cancelled")),
    )
    .all();

  const periods = buildPeriodOptions(rows);
  const period =
    requestedPeriod && periods.some((p) => p.key === requestedPeriod) ? requestedPeriod : "all";
  const { from, to } = periodBounds(period, new Date());

  const selected = rows.filter((row) => {
    const time = row.createdAt.getTime();
    if (from !== null && time < from) return false;
    if (to !== null && time >= to) return false;
    return true;
  });

  type Accumulator = {
    teams: number;
    wins: number;
    matches: Set<string>;
    tournaments: Set<string>;
    players: Set<string>;
    partners: Map<string, number>;
  };

  const perCharacter = new Map<string, Accumulator>();
  const allMatches = new Set<string>();
  const allTournaments = new Set<string>();
  let totalTeams = 0;

  for (const row of selected) {
    const ids = parseCharacterIds(row.characterIds);
    if (ids.length === 0) continue;

    totalTeams += 1;
    allMatches.add(row.matchId);
    allTournaments.add(row.tournamentId);

    const playerId = row.side === "player1" ? row.player1Id : row.player2Id;
    const won = Boolean(playerId && row.winnerId === playerId);

    for (const id of ids) {
      let acc = perCharacter.get(id);
      if (!acc) {
        acc = {
          teams: 0,
          wins: 0,
          matches: new Set(),
          tournaments: new Set(),
          players: new Set(),
          partners: new Map(),
        };
        perCharacter.set(id, acc);
      }
      acc.teams += 1;
      if (won) acc.wins += 1;
      acc.matches.add(row.matchId);
      acc.tournaments.add(row.tournamentId);
      if (playerId) acc.players.add(playerId);

      // Co-occurrence : chaque autre personnage de la même équipe est compté une fois.
      for (const partnerId of ids) {
        if (partnerId === id) continue;
        acc.partners.set(partnerId, (acc.partners.get(partnerId) ?? 0) + 1);
      }
    }
  }

  const entries: CharacterUsageEntry[] = [...perCharacter.entries()]
    .map(([id, acc]) => ({
      rank: 0,
      character: CHARACTER_BY_ID.get(id)!,
      teams: acc.teams,
      usageRate: totalTeams > 0 ? (acc.teams / totalTeams) * 100 : 0,
      matches: acc.matches.size,
      wins: acc.wins,
      winRate: acc.teams > 0 ? (acc.wins / acc.teams) * 100 : 0,
      tournaments: acc.tournaments.size,
      players: acc.players.size,
      partners: [...acc.partners.entries()]
        .map(([partnerId, count]) => ({
          character: CHARACTER_BY_ID.get(partnerId)!,
          teams: count,
          rate: acc.teams > 0 ? (count / acc.teams) * 100 : 0,
        }))
        .sort((a, b) => b.teams - a.teams || a.character.name.localeCompare(b.character.name, "fr")),
    }))
    .sort((a, b) => b.teams - a.teams || b.usageRate - a.usageRate || a.character.name.localeCompare(b.character.name, "fr"))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

  return {
    period,
    periodLabel: formatUsagePeriodLabel(period),
    periods,
    totalTeams,
    totalMatches: allMatches.size,
    totalTournaments: allTournaments.size,
    distinctCharacters: entries.length,
    entries,
  };
}
