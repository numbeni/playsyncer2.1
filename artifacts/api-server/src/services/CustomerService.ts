import { slotCustomerRepository } from "../repositories/SlotCustomerRepository";
import { accountSlotRepository } from "../repositories/AccountSlotRepository";
import { accountRepository } from "../repositories/AccountRepository";
import type { SlotCustomer, OwnershipStatus } from "@workspace/db";

export type AssignCustomerInput = {
  phoneNumber: string;
  orderReference?: string | null;
  description?: string | null;
};

export class CustomerError extends Error {
  constructor(
    message: string,
    public readonly code:
      | "SLOT_NOT_FOUND"
      | "ACCOUNT_NOT_FOUND"
      | "ACCOUNT_DISABLED"
      | "SLOT_DISABLED"
      | "INVALID_STATUS"
      | "CUSTOMER_NOT_FOUND"
      | "TERMINAL_STATE",
  ) {
    super(message);
    this.name = "CustomerError";
  }
}

export class CustomerService {
  /**
   * Assigns a customer to a capacity slot.
   *
   * Business rules enforced:
   *  1. Slot must exist.
   *  2. Parent account must not be disabled (operationally frozen).
   *  3. Slot must not be disabled.
   *
   * Note: Multiple concurrent ACTIVE customers on the same slot are intentionally
   * allowed — Z3 shared capacities support this model by design.
   */
  async assignCustomer(
    slotId: string,
    input: AssignCustomerInput,
  ): Promise<SlotCustomer> {
    const slot = await accountSlotRepository.findById(slotId);
    if (!slot) {
      throw new CustomerError(`Slot ${slotId} not found`, "SLOT_NOT_FOUND");
    }

    const account = await accountRepository.findById(slot.accountId);
    if (!account) {
      throw new CustomerError(
        `Parent account for slot ${slotId} not found`,
        "ACCOUNT_NOT_FOUND",
      );
    }

    if (account.status === "disabled") {
      throw new CustomerError(
        "Disabled accounts are operationally frozen — no new customer allocations allowed.",
        "ACCOUNT_DISABLED",
      );
    }

    if (slot.status === "disabled") {
      throw new CustomerError(
        "Disabled slots cannot receive new customer allocations.",
        "SLOT_DISABLED",
      );
    }

    return slotCustomerRepository.create({
      slotId,
      phoneNumber: input.phoneNumber,
      orderReference: input.orderReference ?? null,
      description: input.description ?? null,
      status: "ACTIVE",
    });
  }

  /**
   * Transitions a customer's ownership status from ACTIVE to a terminal state.
   * Allowed terminal states: INACTIVE | REFUNDED | TRANSFERRED | CANCELLED
   *
   * Terminal states are immutable by design — once a customer transitions out of
   * ACTIVE, the row is historical audit data. Re-writing terminal→terminal would
   * mutate ownership records that must not change.
   */
  async deactivateCustomer(
    customerId: string,
    newStatus: Exclude<OwnershipStatus, "ACTIVE">,
  ): Promise<SlotCustomer> {
    const rows = await slotCustomerRepository.findById(customerId);
    if (!rows) {
      throw new CustomerError(
        `Customer ${customerId} not found`,
        "CUSTOMER_NOT_FOUND",
      );
    }
    if (rows.status !== "ACTIVE") {
      throw new CustomerError(
        `Customer ${customerId} is already in a terminal state (${rows.status}) and cannot be modified. Create a new assignment instead.`,
        "TERMINAL_STATE",
      );
    }
    const updated = await slotCustomerRepository.updateStatus(
      customerId,
      newStatus,
    );
    // updated cannot be null here since we just confirmed the row exists
    return updated!;
  }

  /**
   * Retrieves all currently ACTIVE customers for a slot.
   * Returns an array — multiple concurrent owners are valid for shared slots.
   */
  async getActiveCustomers(slotId: string): Promise<SlotCustomer[]> {
    return slotCustomerRepository.findActiveBySlotId(slotId);
  }
}

export const customerService = new CustomerService();
