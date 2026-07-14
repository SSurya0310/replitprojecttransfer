import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, policiesTable, policyHistoryTable } from "@workspace/db";
import { buildSeedPolicies } from "../lib/seedData";

const router: IRouter = Router();

router.post("/reset", async (_req, res): Promise<void> => {
  // Wipe both tables and restart the identity sequences so a fresh load
  // always reproduces the same policy IDs (1-9) the tour and seed data key
  // off of.
  await db.execute(
    sql`TRUNCATE TABLE ${policyHistoryTable}, ${policiesTable} RESTART IDENTITY CASCADE`,
  );

  await db.insert(policiesTable).values(buildSeedPolicies(new Date()));

  res.json({ success: true });
});

export default router;
