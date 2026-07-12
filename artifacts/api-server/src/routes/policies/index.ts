import { Router, type IRouter } from "express";
import { eq, desc, inArray } from "drizzle-orm";
import { db, policiesTable, policyHistoryTable } from "@workspace/db";
import {
  ListPoliciesResponse,
  CreatePolicyBody,
  CreatePolicyResponse,
  ListRolloutsResponse,
  GetPolicyParams,
  GetPolicyResponse,
  GetPolicyHistoryParams,
  GetPolicyHistoryResponse,
  GetImpactPreviewParams,
  GetImpactPreviewResponse,
  GetPolicyResultsParams,
  GetPolicyResultsResponse,
  ActivatePolicyParams,
  ActivatePolicyBody,
  ActivatePolicyResponse,
  RevertPolicyParams,
  RevertPolicyResponse,
} from "@workspace/api-zod";
import {
  generateImpactPreview,
  generatePolicyResults,
} from "../../lib/mockStats";
import { resolveStageForScope, resolveCohortLabel } from "../../lib/stageTransition";

const router: IRouter = Router();

function nextPolicyIdSuffix(existing: string[]): string {
  const numbers = existing
    .map((id) => {
      const match = /POL-(\d+)/.exec(id);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const max = numbers.length > 0 ? Math.max(...numbers) : 100;
  return String(max + 1).padStart(4, "0");
}

router.get("/policies", async (_req, res): Promise<void> => {
  const policies = await db
    .select()
    .from(policiesTable)
    .orderBy(desc(policiesTable.createdAt));

  res.json(ListPoliciesResponse.parse(policies));
});

router.post("/policies", async (req, res): Promise<void> => {
  const parsed = CreatePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const existing = await db
    .select({ policyId: policiesTable.policyId })
    .from(policiesTable);
  const suffix = nextPolicyIdSuffix(existing.map((p) => p.policyId));

  const [policy] = await db
    .insert(policiesTable)
    .values({
      ...parsed.data,
      policyId: `POL-${suffix}`,
      stage: "Draft",
      cohort: null,
    })
    .returning();

  res.status(201).json(CreatePolicyResponse.parse(policy));
});

router.get("/rollouts", async (_req, res): Promise<void> => {
  const policies = await db
    .select()
    .from(policiesTable)
    .where(inArray(policiesTable.stage, ["Piloting", "Expanding"]))
    .orderBy(desc(policiesTable.updatedAt));

  res.json(ListRolloutsResponse.parse(policies));
});

router.get("/policies/:id", async (req, res): Promise<void> => {
  const params = GetPolicyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [policy] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));

  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }

  res.json(GetPolicyResponse.parse(policy));
});

router.get("/policies/:id/history", async (req, res): Promise<void> => {
  const params = GetPolicyHistoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const entries = await db
    .select()
    .from(policyHistoryTable)
    .where(eq(policyHistoryTable.policyDbId, params.data.id))
    .orderBy(desc(policyHistoryTable.createdAt));

  res.json(GetPolicyHistoryResponse.parse(entries));
});

router.get("/policies/:id/impact-preview", async (req, res): Promise<void> => {
  const params = GetImpactPreviewParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [policy] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));

  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }

  const preview = generateImpactPreview(policy.id);
  res.json(GetImpactPreviewResponse.parse(preview));
});

router.get("/policies/:id/results", async (req, res): Promise<void> => {
  const params = GetPolicyResultsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [policy] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));

  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }

  const results = generatePolicyResults(
    policy.id,
    policy.action,
    policy.stage,
    policy.activatedAt,
  );
  res.json(GetPolicyResultsResponse.parse(results));
});

router.post("/policies/:id/activate", async (req, res): Promise<void> => {
  const params = ActivatePolicyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ActivatePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { scope, teams, rollbackEnabled, autoRevertThreshold } = parsed.data;

  if (scope !== "full_org" && teams.length === 0) {
    res
      .status(400)
      .json({ error: "At least one team must be chosen for this scope" });
    return;
  }

  const [existing] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }

  const newStage = resolveStageForScope(scope, teams.length);
  const cohortLabel = resolveCohortLabel(scope, teams);

  const [policy] = await db
    .update(policiesTable)
    .set({
      stage: newStage,
      cohort: cohortLabel,
      rollbackEnabled: rollbackEnabled ?? existing.rollbackEnabled,
      autoRevertThreshold:
        autoRevertThreshold !== undefined
          ? autoRevertThreshold
          : existing.autoRevertThreshold,
      activatedAt: existing.activatedAt ?? new Date(),
    })
    .where(eq(policiesTable.id, params.data.id))
    .returning();

  await db.insert(policyHistoryTable).values({
    policyDbId: policy.id,
    policyName: policy.name,
    policyIdentifier: policy.policyId,
    fromStage: existing.stage,
    toStage: newStage,
    cohort: cohortLabel,
    actor: "Current User",
    description: `${policy.name} moved ${existing.stage} \u2192 ${newStage} for ${cohortLabel}`,
  });

  res.json(ActivatePolicyResponse.parse(policy));
});

router.post("/policies/:id/revert", async (req, res): Promise<void> => {
  const params = RevertPolicyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }

  const [policy] = await db
    .update(policiesTable)
    .set({
      stage: "Draft",
      cohort: null,
      activatedAt: null,
    })
    .where(eq(policiesTable.id, params.data.id))
    .returning();

  await db.insert(policyHistoryTable).values({
    policyDbId: policy.id,
    policyName: policy.name,
    policyIdentifier: policy.policyId,
    fromStage: existing.stage,
    toStage: "Draft",
    cohort: null,
    actor: "Current User",
    description: `${policy.name} reverted ${existing.stage} \u2192 Draft (Revert to Audit)`,
  });

  res.json(RevertPolicyResponse.parse(policy));
});

export default router;
