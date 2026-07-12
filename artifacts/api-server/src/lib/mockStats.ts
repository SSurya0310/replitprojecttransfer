// Deterministic "mocked but plausible" statistics generator.
// Seeded by policy id so numbers stay stable across repeated views/refreshes.

function seededRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function randInt(rand: () => number, min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

const TEAM_NAMES = [
  "Payments Platform",
  "Platform Engineering",
  "Growth Marketing",
  "Mobile Apps",
  "Data Science",
  "Customer Support",
  "Security Engineering",
];

export function getTeamNames(): string[] {
  return [...TEAM_NAMES];
}

export interface ImpactPreviewTeamRow {
  team: string;
  matches: number;
  developersAffected: number;
}

export interface ImpactPreview {
  totalMatches: number;
  developersAffected: number;
  reposAffected: number;
  wouldHaveBlocked: number;
  wouldHaveTriggeredApproval: number;
  byTeam: ImpactPreviewTeamRow[];
}

export function generateImpactPreview(policyDbId: number): ImpactPreview {
  const rand = seededRandom(policyDbId * 7919 + 13);
  const byTeam: ImpactPreviewTeamRow[] = TEAM_NAMES.map((team) => {
    const matches = randInt(rand, 4, 140);
    const developersAffected = randInt(
      rand,
      1,
      Math.max(2, Math.round(matches / 3)),
    );
    return { team, matches, developersAffected };
  });

  const totalMatches = byTeam.reduce((sum, row) => sum + row.matches, 0);
  const developersAffected = byTeam.reduce(
    (sum, row) => sum + row.developersAffected,
    0,
  );
  const reposAffected = randInt(
    rand,
    Math.max(3, Math.round(developersAffected * 0.6)),
    Math.max(8, developersAffected * 2),
  );
  const wouldHaveBlocked = randInt(
    rand,
    Math.round(totalMatches * 0.05),
    Math.round(totalMatches * 0.25),
  );
  const wouldHaveTriggeredApproval = randInt(
    rand,
    Math.round(totalMatches * 0.1),
    Math.round(totalMatches * 0.4),
  );

  return {
    totalMatches,
    developersAffected,
    reposAffected,
    wouldHaveBlocked,
    wouldHaveTriggeredApproval,
    byTeam,
  };
}

export interface PolicyResults {
  developersAffected: number;
  policyMatches: number;
  warnings: number;
  approvalsRequested: number;
  blocks: number;
  falsePositives: number;
  activatedAt: Date | null;
  recommendation: string;
}

export function generatePolicyResults(
  policyDbId: number,
  action: string,
  stage: string,
  activatedAt: Date | null,
): PolicyResults {
  const rand = seededRandom(policyDbId * 104651 + 31);

  const policyMatches = randInt(rand, 30, 900);
  const developersAffected = randInt(rand, 3, Math.max(4, Math.round(policyMatches / 8)));
  const warnings = action === "Warn" || action === "Approve" || action === "Block"
    ? randInt(rand, Math.round(policyMatches * 0.05), Math.round(policyMatches * 0.3))
    : 0;
  const approvalsRequested = action === "Approve" || action === "Block"
    ? randInt(rand, Math.round(policyMatches * 0.03), Math.round(policyMatches * 0.2))
    : 0;
  const blocks = action === "Block"
    ? randInt(rand, Math.round(policyMatches * 0.02), Math.round(policyMatches * 0.15))
    : 0;
  const falsePositives = randInt(rand, 0, Math.max(1, Math.round(policyMatches * 0.02)));

  let recommendation: string;
  if (falsePositives === 0 && blocks === 0 && stage === "Piloting") {
    recommendation =
      "Clean signal so far with no false positives -- a good candidate to expand to more teams.";
  } else if (stage === "Full Enforcement") {
    recommendation =
      falsePositives <= 1
        ? "Performing as expected across the full org. No action needed."
        : "A small number of false positives have appeared -- worth a spot check, but not urgent.";
  } else if (blocks > 0) {
    recommendation =
      "This policy is actively blocking real activity -- review recent blocks before expanding further.";
  } else {
    recommendation =
      "Results look stable. Consider expanding to more teams when ready.";
  }

  return {
    developersAffected,
    policyMatches,
    warnings,
    approvalsRequested,
    blocks,
    falsePositives,
    activatedAt,
    recommendation,
  };
}
