import { pgTable, pgEnum, text, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { accountSlotsTable } from "./accountSlot";

export const ownershipStatusEnum = pgEnum("ownership_status", [
  "ACTIVE",
  "INACTIVE",
  "REFUNDED",
  "TRANSFERRED",
  "CANCELLED",
]);

export const OWNERSHIP_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "REFUNDED",
  "TRANSFERRED",
  "CANCELLED",
] as const;
export type OwnershipStatus = (typeof OWNERSHIP_STATUSES)[number];

export const slotCustomersTable = pgTable(
  "slot_customers",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    slotId: text("slot_id")
      .notNull()
      .references(() => accountSlotsTable.id, { onDelete: "cascade" }),
    phoneNumber: text("phone_number").notNull(),
    orderReference: text("order_reference"),
    description: text("description"),
    // CRITICAL: Multiple rows with status='ACTIVE' for the same slot_id are
    // intentionally allowed — Z3 shared capacities support concurrent users.
    // No unique partial index is placed here by design.
    status: ownershipStatusEnum("status").notNull().default("ACTIVE"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    // Phase 1.5-Fix1: updatedAt added for consistency with other domain tables
    // and to support future audit/tracking requirements.
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("slot_customers_slot_status_idx").on(t.slotId, t.status),
    index("slot_customers_phone_idx").on(t.phoneNumber),
    index("slot_customers_order_ref_idx").on(t.orderReference),
  ],
);

export const insertSlotCustomerSchema = createInsertSchema(
  slotCustomersTable,
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const selectSlotCustomerSchema = createSelectSchema(slotCustomersTable);

export type SlotCustomer = typeof slotCustomersTable.$inferSelect;
export type InsertSlotCustomer = z.infer<typeof insertSlotCustomerSchema>;
