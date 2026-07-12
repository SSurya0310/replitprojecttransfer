import { Router, type IRouter } from "express";
import { desc } from "drizzle-orm";
import { db, policyHistoryTable } from "@workspace/db";
import { ListActivityResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/activity", async (_req, res): Promise<void> => {
  const entries = await db
    .select()
    .from(policyHistoryTable)
    .orderBy(desc(policyHistoryTable.createdAt));

  res.json(ListActivityResponse.parse(entries));
});

export default router;
