import {
  pgTable,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { accountsTable } from "./account";

export const accountHistoriesTable = pgTable(
  "account_histories",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    accountId: text("account_id")
      .notNull()
      .references(() => accountsTable.id, { onDelete: "cascade" }),
    adminName: text("admin_name").notNull(),
    actionDetails: text("action_details").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("account_histories_account_id_idx").on(t.accountId),
    index("account_histories_created_at_idx").on(t.createdAt),
  ],
);

export const insertAccountHistorySchema = createInsertSchema(
  accountHistoriesTable,
).omit({ id: true, createdAt: true });

export const selectAccountHistorySchema = createSelectSchema(accountHistoriesTable);

export type AccountHistory = typeof accountHistoriesTable.$inferSelect;
export type InsertAccountHistory = z.infer<typeof insertAccountHistorySchema>;
