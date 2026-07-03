import {
  pgTable,
  text,
  boolean,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gamesTable = pgTable(
  "games",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    title: text("title").notNull().unique(),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("games_title_idx").on(t.title),
    index("games_sort_order_idx").on(t.sortOrder),
    index("games_is_active_idx").on(t.isActive),
  ],
);

export const insertGameSchema = createInsertSchema(gamesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectGameSchema = createSelectSchema(gamesTable);

export type Game = typeof gamesTable.$inferSelect;
export type InsertGame = z.infer<typeof insertGameSchema>;
