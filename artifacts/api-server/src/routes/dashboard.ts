import { Router } from "express";
import { db } from "@workspace/db";
import { gamesTable, adminsTable, activityLogsTable } from "@workspace/db";
import { eq, count } from "drizzle-orm";

const router = Router();

/** Convert Gregorian to Jalaali — pure TS */
function toJalaali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_no = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const g_y = gy - 1600;
  const g_m = gm - 1;
  const g_d = gd - 1;
  let g_d_no2 =
    365 * g_y +
    Math.floor((g_y + 3) / 4) -
    Math.floor((g_y + 99) / 100) +
    Math.floor((g_y + 399) / 400);
  for (let i = 0; i < g_m; ++i) g_d_no2 += g_d_no[i];
  if (g_m > 1 && ((g_y % 4 === 0 && g_y % 100 !== 0) || g_y % 400 === 0)) ++g_d_no2;
  g_d_no2 += g_d;
  const j_d_no = g_d_no2 - 79;
  const j_np = Math.floor(j_d_no / 12053);
  let j_d_no2 = j_d_no % 12053;
  let jy = 979 + 33 * j_np + 4 * Math.floor(j_d_no2 / 1461);
  j_d_no2 %= 1461;
  if (j_d_no2 >= 366) { jy += Math.floor((j_d_no2 - 1) / 365); j_d_no2 = (j_d_no2 - 1) % 365; }
  const months = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
  let jm = 1; let jd = 1;
  for (let i = 11; i >= 0; --i) { if (j_d_no2 >= months[i]) { jm = i + 1; jd = j_d_no2 - months[i] + 1; break; } }
  return [jy, jm, jd];
}

const PERSIAN_MONTHS = ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];

/**
 * Get current Persian date string using Asia/Tehran timezone via Intl.
 * Intl.DateTimeFormat correctly applies UTC+3:30 (Tehran) regardless of
 * the Node.js process TZ setting.
 */
function getPersianDate(): string {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = fmt.formatToParts(now);
  const gy = parseInt(parts.find((p) => p.type === "year")!.value, 10);
  const gm = parseInt(parts.find((p) => p.type === "month")!.value, 10);
  const gd = parseInt(parts.find((p) => p.type === "day")!.value, 10);
  const [jy, jm, jd] = toJalaali(gy, gm, gd);
  return `${jd} ${PERSIAN_MONTHS[jm - 1]} ${jy}`;
}

router.get("/dashboard/summary", async (req, res) => {
  try {
    const [totalGamesResult, activeGamesResult, totalAdminsResult, activityCountResult] =
      await Promise.all([
        db.select({ count: count() }).from(gamesTable),
        db.select({ count: count() }).from(gamesTable).where(eq(gamesTable.isActive, true)),
        db.select({ count: count() }).from(adminsTable).where(eq(adminsTable.isActive, true)),
        db.select({ count: count() }).from(activityLogsTable),
      ]);

    return res.json({
      totalGames: Number(totalGamesResult[0]?.count ?? 0),
      activeGames: Number(activeGamesResult[0]?.count ?? 0),
      totalAdmins: Number(totalAdminsResult[0]?.count ?? 0),
      recentActivityCount: Number(activityCountResult[0]?.count ?? 0),
      persianDate: getPersianDate(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
