import { db, accountSlotsTable } from "@workspace/db";
import type { AccountSlot, InsertAccountSlot, SlotStatus } from "@workspace/db";
import { eq, asc, inArray } from "drizzle-orm";

export class AccountSlotRepository {
  async findById(id: string): Promise<AccountSlot | null> {
    const rows = await db
      .select()
      .from(accountSlotsTable)
      .where(eq(accountSlotsTable.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByAccountId(accountId: string): Promise<AccountSlot[]> {
    return db
      .select()
      .from(accountSlotsTable)
      .where(eq(accountSlotsTable.accountId, accountId))
      .orderBy(asc(accountSlotsTable.createdAt));
  }

  async findByAccountIds(accountIds: string[]): Promise<AccountSlot[]> {
    if (accountIds.length === 0) return [];
    return db
      .select()
      .from(accountSlotsTable)
      .where(inArray(accountSlotsTable.accountId, accountIds))
      .orderBy(asc(accountSlotsTable.createdAt));
  }

  async create(data: InsertAccountSlot): Promise<AccountSlot> {
    const rows = await db.insert(accountSlotsTable).values(data).returning();
    return rows[0];
  }

  async updateStatus(
    id: string,
    status: SlotStatus,
  ): Promise<AccountSlot | null> {
    const rows = await db
      .update(accountSlotsTable)
      .set({ status, updatedAt: new Date() })
      .where(eq(accountSlotsTable.id, id))
      .returning();
    return rows[0] ?? null;
  }
}

export const accountSlotRepository = new AccountSlotRepository();
