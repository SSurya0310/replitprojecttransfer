export type Stage = "Draft" | "Piloting" | "Expanding" | "Full Enforcement";
export type ActivationScope = "single_team" | "multiple_teams" | "full_org";

// The cohort size chosen determines which stage a policy lands in -- it does
// NOT always step through Piloting first.
export function resolveStageForScope(
  scope: ActivationScope,
  teamCount: number,
): Stage {
  if (scope === "full_org") return "Full Enforcement";
  if (scope === "single_team" || teamCount <= 1) return "Piloting";
  return "Expanding";
}

export function resolveCohortLabel(
  scope: ActivationScope,
  teams: string[],
): string {
  if (scope === "full_org") return "All Teams";
  return teams.join(", ");
}
