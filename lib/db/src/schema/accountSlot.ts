import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { accountsTable } from "./account";

export const slotTypeEnum = pgEnum("slot_type", ["Z2", "Z3"]);
export const platformEnum = pgEnum("platform", ["PS4", "PS5"]);
export const slotStatusEnum = pgEnum("slot_status", [
  "available",
  "reserved",
  "sold",
  "disabled",
]);

export const SLOT_TYPES = ["Z2", "Z3"] as const;
export const SLOT_PLATFORMS = ["PS4", "PS5"] as const;
export const SLOT_STATUSES = [
  "available",
  "reserved",
  "sold",
  "disabled",
] as const;

export type SlotType = (typeof SLOT_TYPES)[number];
export type SlotPlatform = (typeof SLOT_PLATFORMS)[number];
export type SlotStatus = (typeof SLOT_STATUSES)[number];

export const accountSlotsTable = pgTable(
  "account_slots",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    accountId: text("account_id")
      .notNull()
      .references(() => accountsTable.id, { onDelete: "cascade" }),
    slotType: slotTypeEnum("slot_type").notNull(),
    platform: platformEnum("platform").notNull(),
    status: slotStatusEnum("status").notNull().default("available"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    // Composite unique: an account cannot have duplicate (slotType, platform) pairs
    uniqueIndex("account_slots_unique_capacity_idx").on(
      t.accountId,
      t.slotType,
      t.platform,
    ),
    index("account_slots_status_idx").on(t.status),
  ],
);

export const insertAccountSlotSchema = createInsertSchema(
  accountSlotsTable,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectAccountSlotSchema = createSelectSchema(accountSlotsTable);

export type AccountSlot = typeof accountSlotsTable.$inferSelect;
export type InsertAccountSlot = z.infer<typeof insertAccountSlotSchema>;
