import { gameRepository } from "../repositories/GameRepository";
import { accountRepository } from "../repositories/AccountRepository";
import { accountSlotRepository } from "../repositories/AccountSlotRepository";
import { slotCustomerRepository } from "../repositories/SlotCustomerRepository";
import { accountHistoryRepository } from "../repositories/AccountHistoryRepository";
import type { SlotCustomer } from "@workspace/db";

// ── Serialized response shapes ───────────────────────────────────────────────

export type SerializedCustomer = {
  id: string;
  slotId: string;
  phoneNumber: string;
  orderReference: string | null;
  description: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type SerializedSlot = {
  id: string;
  accountId: string;
  slotType: string;
  platform: string;
  status: string;
  // Concurrent multi-owner: all ACTIVE customers for this slot
  activeCustomers: SerializedCustomer[];
  // Backward-compat alias: first ACTIVE customer (used by current UI)
  activeCustomer: SerializedCustomer | null;
  // Human-readable concat for UI display: "09xxx & 09yyy"
  activeCustomersDisplay: string;
  historicalCustomers: SerializedCustomer[];
  createdAt: string;
  updatedAt: string;
};

export type SerializedHistory = {
  id: string;
  accountId: string;
  adminName: string;
  actionDetails: string;
  createdAt: string;
};

export type HydratedAccount = {
  id: string;
  gameId: string;
  inventoryNumber: number;
  accountNumber: number; // backward-compat alias for inventoryNumber
  email: string;
  password: string;
  emailPassword: string;
  onlineId: string | null;
  familyManagementEmail: string | null;
  familyManagementPassword: string | null;
  backupCodes: string[] | null;
  birthDate: string | null;
  notes: string | null;
  platformType: string | null; // Phase 1.5-Fix1: PS5_ONLY | PS4_PS5 | null
  status: string;
  slots: SerializedSlot[];
  histories: SerializedHistory[];
  createdAt: string;
  updatedAt: string;
};

export type HydratedGameAccounts = {
  game: {
    id: string;
    title: string;
    imageUrl: string | null;
    isActive: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
  };
  accounts: HydratedAccount[];
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function serializeCustomer(c: SlotCustomer): SerializedCustomer {
  return {
    id: c.id,
    slotId: c.slotId,
    phoneNumber: c.phoneNumber,
    orderReference: c.orderReference ?? null,
    description: c.description ?? null,
    status: c.status,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

function groupBy<T>(items: T[], key: keyof T): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = String(item[key]);
    const arr = map.get(k) ?? [];
    arr.push(item);
    map.set(k, arr);
  }
  return map;
}

// ── Service ──────────────────────────────────────────────────────────────────

export class AccountService {
  /**
   * Fetches a game and all its accounts with deep hydration.
   * Uses 5 batched DB queries regardless of account count — O(1) trips.
   */
  async getHydratedAccountsByGame(
    gameId: string,
  ): Promise<HydratedGameAccounts | null> {
    const game = await gameRepository.findById(gameId);
    if (!game) return null;

    const accounts = await accountRepository.findByGameId(gameId);

    if (accounts.length === 0) {
      return {
        game: {
          ...game,
          createdAt: game.createdAt.toISOString(),
          updatedAt: game.updatedAt.toISOString(),
        },
        accounts: [],
      };
    }

    const accountIds = accounts.map((a) => a.id);

    // Batch fetch — all slots, customers and histories in parallel
    const [allSlots, allHistories] = await Promise.all([
      accountSlotRepository.findByAccountIds(accountIds),
      accountHistoryRepository.findByAccountIds(accountIds),
    ]);

    const slotIds = allSlots.map((s) => s.id);
    const allCustomers =
      await slotCustomerRepository.findBySlotIds(slotIds);

    // Group for O(1) assembly
    const slotsByAccount = groupBy(allSlots, "accountId");
    const customersBySlot = groupBy(allCustomers, "slotId");
    const historiesByAccount = groupBy(allHistories, "accountId");

    const hydratedAccounts: HydratedAccount[] = accounts.map((account) => {
      const slots = slotsByAccount.get(account.id) ?? [];
      const rawHistories = historiesByAccount.get(account.id) ?? [];

      const hydratedSlots: SerializedSlot[] = slots.map((slot) => {
        const customers = customersBySlot.get(slot.id) ?? [];
        const activeCustomers = customers
          .filter((c) => c.status === "ACTIVE")
          .map(serializeCustomer);
        const historicalCustomers = customers
          .filter((c) => c.status !== "ACTIVE")
          .map(serializeCustomer);

        return {
          id: slot.id,
          accountId: slot.accountId,
          slotType: slot.slotType,
          platform: slot.platform,
          status: slot.status,
          activeCustomers,
          activeCustomer: activeCustomers[0] ?? null,
          activeCustomersDisplay: activeCustomers
            .map((c) => c.phoneNumber)
            .join(" & "),
          historicalCustomers,
          createdAt: slot.createdAt.toISOString(),
          updatedAt: slot.updatedAt.toISOString(),
        };
      });

      const histories: SerializedHistory[] = rawHistories.map((h) => ({
        id: h.id,
        accountId: h.accountId,
        adminName: h.adminName,
        actionDetails: h.actionDetails,
        createdAt: h.createdAt.toISOString(),
      }));

      return {
        id: account.id,
        gameId: account.gameId,
        inventoryNumber: account.inventoryNumber,
        accountNumber: account.inventoryNumber, // backward-compat
        email: account.email,
        password: account.password,
        emailPassword: account.emailPassword,
        onlineId: account.onlineId ?? null,
        familyManagementEmail: account.familyManagementEmail ?? null,
        familyManagementPassword: account.familyManagementPassword ?? null,
        backupCodes: (account.backupCodes as string[] | null) ?? null,
        birthDate: account.birthDate ?? null,
        notes: account.notes ?? null,
        platformType: account.platformType ?? null,
        status: account.status,
        slots: hydratedSlots,
        histories,
        createdAt: account.createdAt.toISOString(),
        updatedAt: account.updatedAt.toISOString(),
      };
    });

    return {
      game: {
        ...game,
        createdAt: game.createdAt.toISOString(),
        updatedAt: game.updatedAt.toISOString(),
      },
      accounts: hydratedAccounts,
    };
  }

  /**
   * Fetches a single account with deep hydration.
   * Uses 3 batched DB queries.
   */
  async getHydratedAccount(id: string): Promise<HydratedAccount | null> {
    const account = await accountRepository.findById(id);
    if (!account) return null;

    const [slots, histories] = await Promise.all([
      accountSlotRepository.findByAccountId(account.id),
      accountHistoryRepository.findByAccountId(account.id),
    ]);

    const slotIds = slots.map((s) => s.id);
    const allCustomers = await slotCustomerRepository.findBySlotIds(slotIds);
    const customersBySlot = groupBy(allCustomers, "slotId");

    const hydratedSlots: SerializedSlot[] = slots.map((slot) => {
      const customers = customersBySlot.get(slot.id) ?? [];
      const activeCustomers = customers
        .filter((c) => c.status === "ACTIVE")
        .map(serializeCustomer);
      const historicalCustomers = customers
        .filter((c) => c.status !== "ACTIVE")
        .map(serializeCustomer);

      return {
        id: slot.id,
        accountId: slot.accountId,
        slotType: slot.slotType,
        platform: slot.platform,
        status: slot.status,
        activeCustomers,
        activeCustomer: activeCustomers[0] ?? null,
        activeCustomersDisplay: activeCustomers
          .map((c) => c.phoneNumber)
          .join(" & "),
        historicalCustomers,
        createdAt: slot.createdAt.toISOString(),
        updatedAt: slot.updatedAt.toISOString(),
      };
    });

    return {
      id: account.id,
      gameId: account.gameId,
      inventoryNumber: account.inventoryNumber,
      accountNumber: account.inventoryNumber,
      email: account.email,
      password: account.password,
      emailPassword: account.emailPassword,
      onlineId: account.onlineId ?? null,
      familyManagementEmail: account.familyManagementEmail ?? null,
      familyManagementPassword: account.familyManagementPassword ?? null,
      backupCodes: (account.backupCodes as string[] | null) ?? null,
      birthDate: account.birthDate ?? null,
      notes: account.notes ?? null,
      platformType: account.platformType ?? null,
      status: account.status,
      slots: hydratedSlots,
      histories: histories.map((h) => ({
        id: h.id,
        accountId: h.accountId,
        adminName: h.adminName,
        actionDetails: h.actionDetails,
        createdAt: h.createdAt.toISOString(),
      })),
      createdAt: account.createdAt.toISOString(),
      updatedAt: account.updatedAt.toISOString(),
    };
  }

  /**
   * Returns a single slot with full hydration (customers split into active/historical).
   * Used by slot CRUD routes to return the OpenAPI AccountSlot shape.
   * 2 DB queries: slot lookup + customer lookup.
   */
  async getHydratedSlot(slotId: string): Promise<SerializedSlot | null> {
    const slot = await accountSlotRepository.findById(slotId);
    if (!slot) return null;

    const customers = await slotCustomerRepository.findBySlotId(slotId);
    const activeCustomers = customers
      .filter((c) => c.status === "ACTIVE")
      .map(serializeCustomer);
    const historicalCustomers = customers
      .filter((c) => c.status !== "ACTIVE")
      .map(serializeCustomer);

    return {
      id: slot.id,
      accountId: slot.accountId,
      slotType: slot.slotType,
      platform: slot.platform,
      status: slot.status,
      activeCustomers,
      activeCustomer: activeCustomers[0] ?? null,
      activeCustomersDisplay: activeCustomers.map((c) => c.phoneNumber).join(" & "),
      historicalCustomers,
      createdAt: slot.createdAt.toISOString(),
      updatedAt: slot.updatedAt.toISOString(),
    };
  }
}

export const accountService = new AccountService();
