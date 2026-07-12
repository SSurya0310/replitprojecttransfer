import { Router, type IRouter } from "express";
import healthRouter from "./health";
import policiesRouter from "./policies";
import teamsRouter from "./teams";
import activityRouter from "./activity";

const router: IRouter = Router();

router.use(healthRouter);
router.use(policiesRouter);
router.use(teamsRouter);
router.use(activityRouter);

export default router;
