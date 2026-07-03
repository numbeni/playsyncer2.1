import { Router } from "express";
import { db } from "@workspace/db";
import { adminsTable, activityLogsTable } from "@workspace/db";
import { eq, desc, count } from "drizzle-orm";

const router = Router();

router.get("/admin/me", async (req, res) => {
  try {
    const authBypass = process.env["AUTH_BYPASS"] === "true";
    if (!authBypass) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const admin = await db
      .select({
        id: adminsTable.id,
        email: adminsTable.email,
        firstName: adminsTable.firstName,
        lastName: adminsTable.lastName,
        phone: adminsTable.phone,
        role: adminsTable.role,
        accessLevel: adminsTable.accessLevel,
        canReceiveReports: adminsTable.canReceiveReports,
        isActive: adminsTable.isActive,
        createdAt: adminsTable.createdAt,
      })
      .from(adminsTable)
      .where(eq(adminsTable.email, "admin@playsyncer.ir"))
      .limit(1);

    if (admin.length === 0) {
      return res.status(401).json({ error: "Admin not found" });
    }

    const profile = admin[0];
    return res.json({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get admin profile");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/activity-log", async (req, res) => {
  try {
    const logs = await db
      .select({
        id: activityLogsTable.id,
        adminId: activityLogsTable.adminId,
        action: activityLogsTable.action,
        ipAddress: activityLogsTable.ipAddress,
        createdAt: activityLogsTable.createdAt,
      })
      .from(activityLogsTable)
      .orderBy(desc(activityLogsTable.createdAt))
      .limit(20);

    return res.json(
      logs.map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
      })),
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get activity log");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
