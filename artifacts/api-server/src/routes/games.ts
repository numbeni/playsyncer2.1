import { Router } from "express";
import { db } from "@workspace/db";
import { gamesTable } from "@workspace/db";
import { asc } from "drizzle-orm";

const router = Router();

router.get("/games", async (req, res) => {
  try {
    const games = await db
      .select({
        id: gamesTable.id,
        title: gamesTable.title,
        imageUrl: gamesTable.imageUrl,
        isActive: gamesTable.isActive,
        sortOrder: gamesTable.sortOrder,
        createdAt: gamesTable.createdAt,
        updatedAt: gamesTable.updatedAt,
      })
      .from(gamesTable)
      .orderBy(asc(gamesTable.sortOrder));

    return res.json(
      games.map((g) => ({
        ...g,
        createdAt: g.createdAt.toISOString(),
        updatedAt: g.updatedAt.toISOString(),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get games");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
