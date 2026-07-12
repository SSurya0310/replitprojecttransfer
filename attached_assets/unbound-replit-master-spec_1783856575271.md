# Unbound Rollout Confidence — Master Build Spec (Replit)
### This supersedes the earlier Lovable files. One complete brief, starting from zero.

---

## 0. Premise (Replit needs this to make sensible judgment calls)

A security admin manages a list of "policies" — rules that watch what AI coding
agents (Claude Code, Cursor, etc.) do inside a company. Each policy has an
**enforcement journey**: it starts as Draft (watching only, not protecting
anyone), and can be moved toward full protection in controlled steps. The
product's job is to make that journey feel safe and evidence-based at every
step, never like a reckless, irreversible click. Everything in this app either
shows the list of policies, or helps move ONE policy one step forward in that
journey.

This should look and feel like a real, shipped enterprise product — the kind
a security admin at a real company would trust with production access. Not a
demo, not a wireframe. Premium, calm, confident. Think Linear or Stripe's
design quality, applied to a security admin tool.

---

## 1. Design system

**Palette** (built from Unbound's real brand violet, sampled from their logo):
- Background: `#0F1419` (near-black graphite)
- Panel/card background: `#161B22`
- Primary text: `#E6E9EE`
- Secondary/muted text: `#8B95A1`
- Brand violet (primary accent — buttons, active states, links, progress fills): `#7B5CFA`
- Violet hover/lighter tint: `#A794FC`
- Risk/warning accent (used ONLY for real risk — blocked actions, high-risk scores): `#D97A56`, a muted terracotta, never confused visually with the brand violet

**Typography:** a clean geometric sans (Inter or equivalent) for all UI text. A
monospace font specifically for literal system values — MCP server names
(`figma-remote-mcp`), command patterns (`write_file`), policy IDs (`POL-0142`).
This visual split matters: it signals "raw system data" vs. "human-written
text" at a glance.

**Logo:** small violet shield/arc icon (two curved wedge shapes forming a
rounded shield) top-left of the nav, next to a clean "Unbound" wordmark in
primary text color. Don't alter the icon's color — it's the one piece of real
brand identity carried through untouched.

**Premium feel — specific, checkable requirements, not vibes:**
- Real hover states on every clickable row, button, and link (subtle background lift or border glow in violet, not just a cursor change)
- Real loading states when data is fetching or an action is processing (skeleton rows or a small spinner — never a frozen blank screen)
- Real empty states with helpful text, not blank white space (e.g. Rollouts page with nothing in progress)
- Smooth transitions between steps in the activation flow (a simple fade/slide is enough — the point is nothing should feel like an abrupt page-swap)
- Toast/confirmation feedback after every state-changing action (e.g. a small "Activated for Payments Platform" toast in the corner), not just a silent redirect
- Consistent spacing and alignment across every table and panel — this is one of the fastest ways an app reads as cheap if it's inconsistent

---

## 2. Technical requirement — this is the fix for last time's biggest failure

**Use a real backend with actual data persistence** (a database — Replit can
provision one, or use server-side storage), not just in-memory frontend state.
This matters concretely: if I click "Activate," refresh the page, or come back
to it later, the policy must still show its updated state. Data must survive a
page reload. This was the root cause of the previous prototype feeling fake —
state lived only in the browser and never actually stuck.

---

## 3. Data model

**Each policy has:**
- Name, Policy ID (e.g. `POL-0119`), Type (MCP Tool / Network / File Access)
- MCP Server or Command (e.g. `egress-guard`), Target Pattern (e.g. `*.env*, *.key*`)
- Action (Audit / Warn / Approve / Block)
- **Enforcement Stage** — exactly one of: `Draft`, `Piloting`, `Expanding`, `Full Enforcement`
- Current cohort — which team(s) it covers right now (empty if Draft)
- A history log — every stage change, with timestamp and actor ("Current User")

**Seed data — 9 policies, mixed starting stages** (so Rollouts/Activity aren't empty on day one):
Figma Block Whoami (Draft) · Atlassian UserInfo (Draft) · Linear list_users
(Draft) · Sentry Find Projects (Draft) · Slack search_users (Draft) · Notion
create comment (Piloting — cohort: Payments Platform) · Github search_code
(Draft) · Block Data Exfiltration (Draft) · Audit File Write (Full Enforcement
— cohort: All Teams)

---

## 4. Stage-transition rule — CORRECTED (this was the bug in the last version)

The cohort size chosen determines which stage a policy lands in — it does NOT
always step through Piloting first. Be precise about this:

| Cohort chosen | Resulting Enforcement Stage |
|---|---|
| One pilot team | `Piloting` |
| Multiple teams, but not all | `Expanding` |
| Full org / all teams | `Full Enforcement` |

So a Draft policy that's activated directly for the full org should jump
straight to `Full Enforcement` — it does not need to pass through Piloting or
Expanding first. Only choosing a smaller cohort produces those intermediate
stages. (The earlier version of this spec incorrectly implied every policy
always passes through Piloting first regardless of cohort size — that's wrong
and should not be built that way.)

---

## 5. Screens, in full

### Screen A — Policies (home)
Table: Name, Type, Server/Command, Target Pattern, Action, Enforcement Stage
badge. Search bar filters live. "New Policy" button opens a simple add form
(Name/Type/Server/Pattern/Action), saves with Stage = Draft, returns here.
Clicking any row routes based on its current stage (table below). Left nav:
Policies / Rollouts / Activity.

**Row-click routing:**
| Current Stage | Opens |
|---|---|
| Draft | Screen B — Activation Flow |
| Piloting or Expanding | Screen C — Expansion Flow |
| Full Enforcement | Screen D — Performance Review |

### Screen B — Activation Flow (Draft policies)
A single guided page, steps revealed in sequence as you progress (not four
separate page loads):
1. **Impact Preview** — historical match stats (mocked, clearly plausible numbers): total matches, developers affected, repos affected, split of would-have-been-blocked vs. would-have-triggered-approval, broken down by team in a small table.
2. **Choose Cohort** — radio options: one pilot team (recommended, pre-selected) / three teams / full org. Changing the selection must live-update the button label in step 4 to match.
3. **Rollback Plan** — toggle (default on) + numeric auto-revert threshold input.
4. **Confirm** — a "Confidence Meter" (3 segments: Previewed / Scoped / Protected, filled in brand violet as each prior step is completed) and a button reading "Activate for [current cohort selection]."

**On clicking Activate:** persist the new stage per the corrected transition
rule above, record the cohort, write a history entry, show a toast
confirmation, then return to Screen A — where the row's badge must now show
the new, correct stage.

### Screen C — Expansion Flow (Piloting or Expanding policies)
Header stating current stage and cohort. A results panel with plausible mocked
metrics: developers affected, policy matches, warnings, approvals requested,
blocks, false positives, time since activation, and a plain-language
recommendation line. Two buttons: "Expand to more teams" (opens the same
cohort-choice step as Screen B, excluding the current cohort, applies the same
corrected transition rule) and "Stay in current pilot" (returns to Screen A, no
change). Also include a visible "Revert to Audit" action — confirm step, then
sets stage back to `Draft`, logs it, persists it.

### Screen D — Performance Review (Full Enforcement policies)
Header + read-only results panel, same shape as Screen C's, framed as ongoing
performance since full activation. One button: "Revert to Audit," same
confirm-then-downgrade behavior as above.

### Screen E — Rollouts (nav item)
Same table style as Screen A, filtered to Stage = `Piloting` or `Expanding`
only. Empty state if none exist: "Nothing is currently rolling out," with a
link back to Policies.

### Screen F — Activity (nav item)
Reverse-chronological plain-language log of every stage change, e.g. "Block
Data Exfiltration moved Draft → Full Enforcement for Full org — 2 hours ago —
Current User." Clicking an entry can optionally jump to that policy's current
page.

---

## 6. Full test script — run this yourself once built, don't just eyeball it

1. Open Policies. Confirm Block Data Exfiltration shows `Draft`.
2. Click it. Confirm the Activation Flow opens (not blank, not a dead click).
3. In Choose Cohort, select "Full org." Confirm the Confirm-step button now reads "Activate for Full org."
4. Click Activate. Confirm a toast/confirmation appears, then it returns to Policies.
5. Confirm the row now shows `Full Enforcement` (not Piloting — this is the corrected rule from Section 4).
6. **Refresh the browser page entirely.** Confirm the row still shows `Full Enforcement` after reload — this is the real test of whether persistence actually works.
7. Click "Activity." Confirm a new entry describing this exact change exists.
8. Go back, click Block Data Exfiltration again — since it's now Full Enforcement, confirm it opens Screen D (Performance Review), not the Activation Flow again.
9. Click "Revert to Audit," confirm it, check Policies again — confirm the row is back to `Draft`, and confirm this also survives a refresh.

If all nine pass — including the refresh test in step 6 — this is real,
working software, not a mockup with buttons glued on.

---

## 7. What to paste into Replit

Paste this entire document as your first message to Replit's Agent. It's meant
to be read in full, not summarized — the level of detail is intentional, since
vaguer instructions in earlier attempts produced a static, non-functional
prototype. Ask it to confirm it will use a real backend/database for
persistence before it starts, since that was the single biggest gap last time.
