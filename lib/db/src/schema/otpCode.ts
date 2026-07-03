import {
  pgTable,
  text,
  boolean,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { adminsTable } from "./admin";

export const otpCodesTable = pgTable(
  "otp_codes",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    adminId: text("admin_id")
      .notNull()
      .references(() => adminsTable.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    used: boolean("used").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("otp_codes_admin_id_idx").on(t.adminId),
    index("otp_codes_expires_at_idx").on(t.expiresAt),
  ],
);

export const insertOtpCodeSchema = createInsertSchema(otpCodesTable).omit({
  id: true,
  createdAt: true,
});

export type OtpCode = typeof otpCodesTable.$inferSelect;
export type InsertOtpCode = z.infer<typeof insertOtpCodeSchema>;
