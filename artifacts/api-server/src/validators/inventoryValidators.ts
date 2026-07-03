import { z } from "zod/v4";

// ── Shared primitives ─────────────────────────────────────────────────────────

/** Iranian mobile numbers: starts with 09, exactly 11 digits */
const iranianPhone = z
  .string()
  .regex(
    /^09\d{9}$/,
    "شماره موبایل باید با ۰۹ شروع شود و دقیقاً ۱۱ رقم باشد",
  );

const slotType = z.enum(["Z2", "Z3"]);
const platform = z.enum(["PS4", "PS5"]);
const accountStatus = z.enum(["available", "sold", "disabled"]);
const slotStatus = z.enum(["available", "reserved", "sold", "disabled"]);
const ownershipStatus = z.enum([
  "ACTIVE",
  "INACTIVE",
  "REFUNDED",
  "TRANSFERRED",
  "CANCELLED",
]);

// Phase 1.5-Fix1: platformType added.
// Uppercase values match domain convention (platform: PS4/PS5, slot_type: Z2/Z3).
const platformType = z.enum(["PS5_ONLY", "PS4_PS5"]);

// ── Account schemas ───────────────────────────────────────────────────────────

export const createAccountSchema = z.object({
  gameId: z.string().min(1, "gameId is required"),
  email: z.email("Invalid email address"),
  password: z.string().min(1, "password is required"),
  emailPassword: z.string().min(1, "emailPassword is required"),
  onlineId: z.string().optional(),
  familyManagementEmail: z.email().optional(),
  familyManagementPassword: z.string().optional(),
  backupCodes: z.array(z.string()).optional(),
  birthDate: z.string().optional(),
  notes: z.string().optional(),
  platformType,
  status: accountStatus.default("available"),
});

export const updateAccountSchema = createAccountSchema
  .omit({ gameId: true })
  .partial();

// ── Slot schemas ──────────────────────────────────────────────────────────────

export const createSlotSchema = z.object({
  accountId: z.string().min(1, "accountId is required"),
  slotType,
  platform,
  status: slotStatus.default("available"),
});

export const updateSlotSchema = z.object({
  status: slotStatus,
});

// ── Customer schemas ──────────────────────────────────────────────────────────

export const assignCustomerSchema = z.object({
  phoneNumber: iranianPhone,
  orderReference: z.string().optional(),
  description: z.string().optional(),
});

export const updateCustomerStatusSchema = z.object({
  status: z.enum(["INACTIVE", "REFUNDED", "TRANSFERRED", "CANCELLED"]),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
export type CreateSlotInput = z.infer<typeof createSlotSchema>;
export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;
export type AssignCustomerInput = z.infer<typeof assignCustomerSchema>;
export type UpdateCustomerStatusInput = z.infer<
  typeof updateCustomerStatusSchema
>;
