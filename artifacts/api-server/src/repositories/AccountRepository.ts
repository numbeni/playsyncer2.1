import { db, accountsTable } from "@workspace/db";
import type { Account, InsertAccount } from "@workspace/db";
import { eq, asc, desc } from "drizzle-orm";

export class AccountRepository {
  async findById(id: string): Promise<Account | null> {
    const rows = await db
      .select()
      .from(accountsTable)
      .where(eq(accountsTable.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByGameId(gameId: string): Promise<Account[]> {
    return db
      .select()
      .from(accountsTable)
      .where(eq(accountsTable.gameId, gameId))
      .orderBy(asc(accountsTable.inventoryNumber));
  }

  async create(data: InsertAccount): Promise<Account> {
    const rows = await db.insert(accountsTable).values(data).returning();
    return rows[0];
  }

  async update(
    id: string,
    data: Partial<InsertAccount>,
  ): Promise<Account | null> {
    const rows = await db
      .update(accountsTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(accountsTable.id, id))
      .returning();
    return rows[0] ?? null;
  }

  async nextInventoryNumber(gameId: string): Promise<number> {
    const rows = await db
      .select({ inventoryNumber: accountsTable.inventoryNumber })
      .from(accountsTable)
      .where(eq(accountsTable.gameId, gameId))
      .orderBy(desc(accountsTable.inventoryNumber))
      .limit(1);
    if (rows.length === 0) return 1;
    return rows[0].inventoryNumber + 1;
  }
}

export const accountRepository = new AccountRepository();
