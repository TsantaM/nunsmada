import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth-sqlite";

export const tournaments = sqliteTable(
  "tournaments",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    rules: text("rules"),
    game: text("game")
      .notNull()
      .default("Naruto x Boruto: Ultimate Ninja Storm Connections"),
    format: text("format").notNull().default("single_elimination"),
    /** Round Robin : nombre de tours souhaité, ou NULL = tous s'affrontent une fois. */
    roundRobinRounds: integer("round_robin_rounds"),
    bestOf: integer("best_of").notNull().default(3),
    finalsBestOf: integer("finals_best_of").notNull().default(5),
    maxParticipants: integer("max_participants").notNull().default(16),
    unlimitedParticipants: integer("unlimited_participants", { mode: "boolean" }).notNull().default(false),
    status: text("status").notNull().default("open"),
    platform: text("platform").notNull().default("all"),
    startDate: integer("start_date", { mode: "timestamp_ms" }).notNull(),
    registrationClosesAt: integer("registration_closes_at", { mode: "timestamp_ms" }),
    organizerId: text("organizer_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    customBracket: integer("custom_bracket", { mode: "boolean" }).notNull().default(false),
    customBracketSlots: text("custom_bracket_slots"),
    isMajor: integer("is_major", { mode: "boolean" }).notNull().default(false),
    majorPointsFinalizedAt: integer("major_points_finalized_at", { mode: "timestamp_ms" }),
    bracketGeneratedAt: integer("bracket_generated_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("tournaments_status_start_date_idx").on(table.status, table.startDate),
    index("tournaments_organizer_id_idx").on(table.organizerId),
  ],
);

export const tournamentParticipants = sqliteTable(
  "tournament_participants",
  {
    id: text("id").primaryKey(),
    tournamentId: text("tournament_id")
      .notNull()
      .references(() => tournaments.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    guestName: text("guest_name"),
    platform: text("platform").notNull(),
    seed: integer("seed"),
    checkedIn: integer("checked_in", { mode: "boolean" }).notNull().default(false),
    registeredAt: integer("registered_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("tournament_participants_tournament_user_unique").on(
      table.tournamentId,
      table.userId,
    ),
    index("tournament_participants_tournament_seed_idx").on(table.tournamentId, table.seed),
  ],
);

export const matches = sqliteTable(
  "matches",
  {
    id: text("id").primaryKey(),
    tournamentId: text("tournament_id")
      .notNull()
      .references(() => tournaments.id, { onDelete: "cascade" }),
    bracketSide: text("bracket_side").notNull(),
    round: integer("round").notNull(),
    matchNumber: integer("match_number").notNull(),
    // Stocke soit un user.id, soit "guest:<tournament_participants.id>".
    player1Id: text("player1_id"),
    player2Id: text("player2_id"),
    slot1Bye: integer("slot1_bye", { mode: "boolean" }).notNull().default(false),
    slot2Bye: integer("slot2_bye", { mode: "boolean" }).notNull().default(false),
    winnerId: text("winner_id"),
    score1: integer("score1"),
    score2: integer("score2"),
    bestOf: integer("best_of").notNull().default(3),
    status: text("status").notNull().default("pending"),
    nextMatchId: text("next_match_id"),
    nextSlot: integer("next_slot"),
    loserNextMatchId: text("loser_next_match_id"),
    loserNextSlot: integer("loser_next_slot"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("matches_tournament_side_round_number_unique").on(
      table.tournamentId,
      table.bracketSide,
      table.round,
      table.matchNumber,
    ),
    index("matches_tournament_id_idx").on(table.tournamentId),
  ],
);

/**
 * Total cumulé des points Major d'un joueur pour une année civile.
 * Une ligne par (user_id, year) : le total de l'année en cours est mis à jour à
 * chaque Major terminé ; les années précédentes restent consultables telles quelles.
 */
export const playerYearlyPoints = sqliteTable(
  "player_yearly_points",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    totalPoints: integer("total_points").notNull().default(0),
    majorsPlayed: integer("majors_played").notNull().default(0),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("player_yearly_points_user_year_unique").on(table.userId, table.year),
    index("player_yearly_points_year_total_idx").on(table.year, table.totalPoints),
  ],
);

/** Détail des points gagnés par un joueur lors d'un Major terminé (historique auditable). */
export const majorPointAwards = sqliteTable(
  "major_point_awards",
  {
    id: text("id").primaryKey(),
    tournamentId: text("tournament_id")
      .notNull()
      .references(() => tournaments.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    year: integer("year").notNull(),
    rank: integer("rank").notNull(),
    matchPoints: integer("match_points").notNull(),
    placementBonus: integer("placement_bonus").notNull(),
    totalPoints: integer("total_points").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("major_point_awards_tournament_user_unique").on(table.tournamentId, table.userId),
    index("major_point_awards_user_year_idx").on(table.userId, table.year),
  ],
);
