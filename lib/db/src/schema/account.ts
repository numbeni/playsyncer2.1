import {
  pgTable,
  pgEnum,
  text,
  integer,
  timestamp,
  index,
  uniqueIndex,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { gamesTable } from "./game";

export const accountStatusEnum = pgEnum("account_status", [
  "available",
  "sold",
  "disabled",
]);

export const ACCOUNT_STATUSES = ["available", "sold", "disabled"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

// Phase 1.5-Fix1: platformType added.
// Uppercase values chosen to match existing domain-specific enums
// (slot_type: Z2/Z3, platform: PS4/PS5, ownership_status: ACTIVE/INACTIVE/...).
// PS5_ONLY = the account can only be played on PS5.
// PS4_PS5  = the account is backward-compatible with both generations.
export const platformTypeEnum = pgEnum("platform_type", [
  "PS5_ONLY",
  "PS4_PS5",
]);

export const PLATFORM_TYPES = ["PS5_ONLY", "PS4_PS5"] as const;
export type PlatformType = (typeof PLATFORM_TYPES)[number];

export const accountsTable = pgTable(
  "accounts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    gameId: text("game_id")
      .notNull()
      .references(() => gamesTable.id, { onDelete: "restrict" }),
    // Sequential counter per game, managed at application layer during insert.
    // Phase 1.5-Fix1: protected by a composite unique constraint (gameId, inventoryNumber)
    // so that the same number cannot appear twice inside a single game's workspace.
    inventoryNumber: integer("inventory_number").notNull(),
    email: text("email").notNull(),
    password: text("password").notNull(),
    emailPassword: text("email_password").notNull().default(""),
    onlineId: text("online_id"),
    familyManagementEmail: text("family_management_email"),
    familyManagementPassword: text("family_management_password"),
    backupCodes: jsonb("backup_codes").$type<string[]>(),
    birthDate: text("birth_date"),
    notes: text("notes"),
    platformType: platformTypeEnum("platform_type"),
    status: accountStatusEnum("status").notNull().default("available"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("accounts_game_id_idx").on(t.gameId),
    index("accounts_status_idx").on(t.status),
    // Phase 1.5-Fix1: upgraded from index → uniqueIndex to enforce
    // inventoryNumber uniqueness within a game scope.
    uniqueIndex("accounts_game_inv_unique_idx").on(t.gameId, t.inventoryNumber),
  ],
);

export const insertAccountSchema = createInsertSchema(accountsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectAccountSchema = createSelectSchema(accountsTable);

export type Account = typeof accountsTable.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;
