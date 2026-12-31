import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Équipe de joueurs : nom complet + diminutif affiché « TAG | Pseudo ». */
export const teams = sqliteTable("teams", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  nameNormalized: text("name_normalized").notNull().unique(),
  tag: text("tag").notNull(),
  tagNormalized: text("tag_normalized").notNull().unique(),
  createdBy: text("created_by").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});
