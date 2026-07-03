import { db, slotCustomersTable } from "@workspace/db";
import type {
  SlotCustomer,
  InsertSlotCustomer,
  OwnershipStatus,
} from "@workspace/db";
import { eq, inArray, and } from "drizzle-orm";

export class SlotCustomerRepository {
  async findById(id: string): Promise<SlotCustomer | null> {
    const rows = await db
      .select()
      .from(slotCustomersTable)
      .where(eq(slotCustomersTable.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findBySlotId(slotId: string): Promise<SlotCustomer[]> {
    return db
      .select()
      .from(slotCustomersTable)
      .where(eq(slotCustomersTable.slotId, slotId));
  }

  async findBySlotIds(slotIds: string[]): Promise<SlotCustomer[]> {
    if (slotIds.length === 0) return [];
    return db
      .select()
      .from(slotCustomersTable)
      .where(inArray(slotCustomersTable.slotId, slotIds));
  }

  async findActiveBySlotId(slotId: string): Promise<SlotCustomer[]> {
    return db
      .select()
      .from(slotCustomersTable)
      .where(
        and(
          eq(slotCustomersTable.slotId, slotId),
          eq(slotCustomersTable.status, "ACTIVE"),
        ),
      );
  }

  async create(data: InsertSlotCustomer): Promise<SlotCustomer> {
    const rows = await db
      .insert(slotCustomersTable)
      .values(data)
      .returning();
    return rows[0];
  }

  async updateStatus(
    id: string,
    status: OwnershipStatus,
  ): Promise<SlotCustomer | null> {
    const rows = await db
      .update(slotCustomersTable)
      .set({ status, updatedAt: new Date() })
      .where(eq(slotCustomersTable.id, id))
      .returning();
    return rows[0] ?? null;
  }
}

export const slotCustomerRepository = new SlotCustomerRepository();
