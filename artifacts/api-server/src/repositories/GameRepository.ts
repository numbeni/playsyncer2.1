import { db, gamesTable } from "@workspace/db";
import type { Game } from "@workspace/db";
import { eq, asc } from "drizzle-orm";

export class GameRepository {
  async findById(id: string): Promise<Game | null> {
    const rows = await db
      .select()
      .from(gamesTable)
      .where(eq(gamesTable.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findAll(): Promise<Game[]> {
    return db.select().from(gamesTable).orderBy(asc(gamesTable.sortOrder));
  }

  async findAllActive(): Promise<Game[]> {
    return db
      .select()
      .from(gamesTable)
      .where(eq(gamesTable.isActive, true))
      .orderBy(asc(gamesTable.sortOrder));
  }
}

export const gameRepository = new GameRepository();
