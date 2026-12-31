import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth-sqlite";
import { matches } from "./domain-sqlite";

/** Personnages « mains » d'un joueur (1 à 3), dans l'ordre de préférence. */
export const playerMains = sqliteTable("player_mains", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  characterIds: text("character_ids").notNull().default("[]"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

/** Compositions d'équipe de personnages (2 à 3 personnages chacune). */
export const characterLineups = sqliteTable(
  "character_lineups",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    characterIds: text("character_ids").notNull(),
    isPublic: integer("is_public", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("character_lineups_user_id_idx").on(table.userId)],
);

/**
 * Équipes de personnages utilisées par chaque joueur lors d'un match de bracket.
 * Une ligne = une équipe alignée pour une manche, numérotée dans l'ordre d'utilisation.
 * Chaque joueur dispose d'une équipe de départ et peut changer de team à chaque
 * défaite suivie d'une manche jouée (ex. à 2-1 en Ft2 : 2 équipes pour le gagnant,
 * 3 pour le perdant). Revenir à une équipe déjà utilisée est autorisé.
 */
export const matchCharacterTeams = sqliteTable(
  "match_character_teams",
  {
    id: text("id").primaryKey(),
    matchId: text("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    /** "player1" ou "player2" */
    side: text("side").notNull(),
    /** Ordre d'apparition de l'équipe dans la série (1, 2, ...). */
    teamOrder: integer("team_order").notNull(),
    characterIds: text("character_ids").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    uniqueIndex("match_character_teams_match_side_order_unique").on(
      table.matchId,
      table.side,
      table.teamOrder,
    ),
    index("match_character_teams_match_id_idx").on(table.matchId),
  ],
);
