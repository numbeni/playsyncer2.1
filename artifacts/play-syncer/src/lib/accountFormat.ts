import type { SlotCustomer } from "@workspace/api-client-react";

/**
 * Safely formats backupCodes for display, regardless of the actual JSON
 * shape stored in the DB (array of strings, `{ codes: [...] }`, an object
 * of string values, null, or something unexpected).
 *
 * Never returns "[object Object]" — falls back to "—" for anything it
 * cannot confidently render as a list of codes.
 */
export function formatBackupCodes(value: unknown): string {
  if (value == null) return "—";

  if (Array.isArray(value)) {
    const codes = value.filter((v): v is string => typeof v === "string" && v.length > 0);
    return codes.length > 0 ? codes.join(" | ") : "—";
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (Array.isArray(obj.codes)) {
      const codes = obj.codes.filter((v): v is string => typeof v === "string" && v.length > 0);
      return codes.length > 0 ? codes.join(" | ") : "—";
    }
    const values = Object.values(obj).filter(
      (v): v is string => typeof v === "string" && v.length > 0,
    );
    return values.length > 0 ? values.join(" | ") : "—";
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value;
  }

  return "—";
}

/** "Z2"/PS5 -> "Z2 5", "Z2"/PS4 -> "Z2 4" */
export function formatSlotLabel(slotType: string, platform: string): string {
  const num = platform === "PS5" ? "5" : platform === "PS4" ? "4" : platform;
  return `${slotType} ${num}`;
}

/**
 * Renders one or more customers on a slot line in the employer's exact
 * inline format: "phone (#order) & phone2 (#order2)".
 */
export function formatCustomersInline(
  customers: Pick<SlotCustomer, "phoneNumber" | "orderReference">[],
): string {
  if (!customers || customers.length === 0) return "";

  return customers
    .map((c) => {
      const phone = c.phoneNumber && c.phoneNumber.length > 0 ? c.phoneNumber : "—";
      const ref = c.orderReference?.trim();
      if (!ref) return phone;
      const refDisplay = ref.startsWith("#") ? ref : `#${ref}`;
      return `${phone} (${refDisplay})`;
    })
    .join(" & ");
}

/** ISO date string -> "YYYY.MM.DD" (Gregorian, matching employer's example format) */
export function formatEnteredDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

const SLOT_STATUS_ICON: Record<string, string> = {
  available: "✅",
  reserved: "❌",
  sold: "❌",
  disabled: "⚪",
};

export function slotStatusIcon(status: string): string {
  return SLOT_STATUS_ICON[status] ?? "❔";
}

const SLOT_STATUS_LABEL: Record<string, string> = {
  available: "موجود",
  reserved: "رزرو شده",
  sold: "فروخته شده",
  disabled: "غیرفعال",
};

export function slotStatusLabel(status: string): string {
  return SLOT_STATUS_LABEL[status] ?? status;
}
