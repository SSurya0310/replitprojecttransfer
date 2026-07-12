# Unbound Rollout Confidence

## Overview
Unbound is a premium, enterprise-grade security admin console for managing AI-agent guardrail "policies." Security admins move each policy through an enforcement journey — **Draft → Piloting/Expanding → Full Enforcement** — with evidence (impact previews, live rollout metrics) backing every step forward.

## Architecture
- **Frontend** (`artifacts/unbound`, React + Vite, served at `/`): Policies home (search + create), Activation Flow (guided multi-step activation for Draft policies), Expansion Flow (for Piloting/Expanding policies), Performance Review (read-only, for Full Enforcement policies), Rollouts (active pilots/expansions), Activity (global change log).
- **Backend** (`artifacts/api-server`, served at `/api`): Express routes for policies, activation/reversion, history, and mocked-but-deterministic impact/results stats.
- **Database**: Postgres via Drizzle (`lib/db`) — `policies` and `policy_history` tables. All state persists across refresh.
- **API contract**: OpenAPI spec in `lib/api-spec/openapi.yaml`, codegen'd into `@workspace/api-zod` (validation) and `@workspace/api-client-react` (React Query hooks).

## Key design decisions
- **Stage-transition rule**: the cohort scope chosen at activation time directly determines the resulting stage — `single_team` → Piloting, `multiple_teams` → Expanding, `full_org` → Full Enforcement. A policy can jump straight from Draft to Full Enforcement; it does not have to pass through Piloting first.
- **Mocked impact/results data** (impact preview, rollout results) is deterministic per policy (seeded by the policy's database id), not randomized on every request, so numbers stay stable across views and refreshes.
- **Design system**: dark graphite theme (`#0F1419` background / `#161B22` panels), violet `#7B5CFA` as the sole primary accent, muted terracotta `#D97A56` reserved strictly for real risk/blocking signals. Inter for UI text, a monospace face for literal system values (server/command names, policy IDs).

## User preferences
None recorded yet.
