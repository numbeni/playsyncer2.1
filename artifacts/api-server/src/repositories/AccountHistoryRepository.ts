import { db, accountHistoriesTable } from "@workspace/db";
import type { AccountHistory, InsertAccountHistory } from "@workspace/db";
import { eq, desc, inArray } from "drizzle-orm";

export class AccountHistoryRepository {
  async findByAccountId(accountId: string): Promise<AccountHistory[]> {
    return db
      .select()
      .from(accountHistoriesTable)
      .where(eq(accountHistoriesTable.accountId, accountId))
      .orderBy(desc(accountHistoriesTable.createdAt));
  }

  async findByAccountIds(accountIds: string[]): Promise<AccountHistory[]> {
    if (accountIds.length === 0) return [];
    return db
      .select()
      .from(accountHistoriesTable)
      .where(inArray(accountHistoriesTable.accountId, accountIds))
      .orderBy(desc(accountHistoriesTable.createdAt));
  }

  async create(data: InsertAccountHistory): Promise<AccountHistory> {
    const rows = await db
      .insert(accountHistoriesTable)
      .values(data)
      .returning();
    return rows[0];
  }
}

export const accountHistoryRepository = new AccountHistoryRepository();
