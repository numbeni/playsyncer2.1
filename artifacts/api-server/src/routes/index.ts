import { Router, type IRouter } from "express";
import healthRouter from "./health";
import adminRouter from "./admin";
import gamesRouter from "./games";
import dashboardRouter from "./dashboard";
import accountsRouter from "./accounts";

const router: IRouter = Router();

router.use(healthRouter);
router.use(adminRouter);
router.use(gamesRouter);
router.use(dashboardRouter);
router.use(accountsRouter);

export default router;
