import { accountSlotRepository } from "../repositories/AccountSlotRepository";
import { accountRepository } from "../repositories/AccountRepository";
import type { AccountSlot, SlotStatus } from "@workspace/db";

// ── Valid state transitions ───────────────────────────────────────────────────
//  available  → reserved | disabled
//  reserved   → sold | disabled  (available requires explicit release)
//  sold       → available | disabled
//  disabled   → available
const VALID_TRANSITIONS: Record<SlotStatus, SlotStatus[]> = {
  available: ["reserved", "disabled"],
  reserved: ["sold", "disabled"],
  sold: ["available", "disabled"],
  disabled: ["available"],
};

export class SlotError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "NOT_FOUND"
      | "ACCOUNT_DISABLED"
      | "INVALID_TRANSITION"
      | "RELEASE_REQUIRED",
  ) {
    super(message);
    this.name = "SlotError";
  }
}

export class SlotService {
  /**
   * Validates that a status transition is allowed.
   * Reserved → available is blocked here; use releaseSlot() explicitly.
   */
  validateTransition(from: SlotStatus, to: SlotStatus): void {
    const allowed = VALID_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      if (from === "reserved" && to === "available") {
        throw new SlotError(
          "Reserved slots cannot be set back to available directly. Use the explicit release operation.",
          "RELEASE_REQUIRED",
        );
      }
      throw new SlotError(
        `Invalid transition: ${from} → ${to}`,
        "INVALID_TRANSITION",
      );
    }
  }

  /**
   * Transitions a slot to a new status after validating the account is not disabled
   * and the transition is legal.
   */
  async transitionStatus(
    slotId: string,
    newStatus: SlotStatus,
  ): Promise<AccountSlot> {
    const slot = await accountSlotRepository.findById(slotId);
    if (!slot) throw new SlotError(`Slot ${slotId} not found`, "NOT_FOUND");

    const account = await accountRepository.findById(slot.accountId);
    if (account?.status === "disabled") {
      throw new SlotError(
        "Disabled accounts are operationally frozen — no slot mutations allowed.",
        "ACCOUNT_DISABLED",
      );
    }

    this.validateTransition(slot.status as SlotStatus, newStatus);

    const updated = await accountSlotRepository.updateStatus(slotId, newStatus);
    if (!updated)
      throw new SlotError(`Slot ${slotId} not found`, "NOT_FOUND");

    return updated;
  }

  /**
   * Explicit release operation: reserved → available.
   * Requires deliberate call — cannot be done via transitionStatus().
   */
  async releaseSlot(slotId: string): Promise<AccountSlot> {
    const slot = await accountSlotRepository.findById(slotId);
    if (!slot) throw new SlotError(`Slot ${slotId} not found`, "NOT_FOUND");

    if (slot.status !== "reserved") {
      throw new SlotError(
        `Only reserved slots can be released. Current status: ${slot.status}`,
        "INVALID_TRANSITION",
      );
    }

    const account = await accountRepository.findById(slot.accountId);
    if (account?.status === "disabled") {
      throw new SlotError(
        "Disabled accounts are operationally frozen.",
        "ACCOUNT_DISABLED",
      );
    }

    const updated = await accountSlotRepository.updateStatus(
      slotId,
      "available",
    );
    if (!updated)
      throw new SlotError(`Slot ${slotId} not found`, "NOT_FOUND");

    return updated;
  }
}

export const slotService = new SlotService();
