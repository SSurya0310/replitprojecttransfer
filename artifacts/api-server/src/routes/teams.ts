import { Router, type IRouter } from "express";
import { ListTeamsResponse } from "@workspace/api-zod";
import { getTeamNames } from "../lib/mockStats";

const router: IRouter = Router();

router.get("/teams", (_req, res) => {
  const data = ListTeamsResponse.parse(getTeamNames());
  res.json(data);
});

export default router;
