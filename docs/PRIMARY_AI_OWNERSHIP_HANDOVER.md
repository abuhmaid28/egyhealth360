# Primary AI Ownership Handover & GitHub-First Operating Procedure

Status: **PROPOSED CURRENT AUTHORITATIVE** — durable operational handover establishing the primary AI workspace operating loop without duplicating or altering [AGENTS.md](../AGENTS.md) or [FOUNDATION_CHARTER.md](FOUNDATION_CHARTER.md).

## 1. Purpose & Governance Precedence

This document defines the repeatable operating procedure for the **Primary AI Workspace** (Antigravity) assuming ongoing project management, architecture/security review, agent coordination, and progress tracking directly on GitHub—replacing external chat summaries and ad-hoc manual coordination.

1. **Canonical Precedence:** Follow [AGENTS.md](../AGENTS.md), [FIRST_AGENT_PROMPT.txt](../FIRST_AGENT_PROMPT.txt), [FOUNDATION_CHARTER.md](FOUNDATION_CHARTER.md), [EXECUTION_POLICY.md](EXECUTION_POLICY.md), [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md), and [TASK_WORKSPACE_PREFLIGHT.md](TASK_WORKSPACE_PREFLIGHT.md) together with controlling GitHub Issue `#198` amendments ([`7209748645`](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7209748645) and [`7209770604`](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7209770604)).
2. **Governance Skill Absence:** No built-in `egyhealth360-governance` skill exists in the Antigravity runtime or on `main`. Canonical repository governance files and live GitHub state are the sole governing source; missing skill artifacts are never fabricated.
3. **Live Truth Over Stale Snapshots:** Live GitHub Issues, PRs, reviews, Actions runs, and verified `main` code/schema/OpenAPI supersede historical summaries—including any lag in [CURRENT_STATUS.md](CURRENT_STATUS.md) until an authorized delivery PR refreshes it.

## 2. Cold-Start & Session-Resumption Procedure (Zero Chat Dependency)

After any context reset, new session, or workspace takeover, the Primary AI Workspace reconstructs exact project state solely from local repository inspection and live GitHub reads—never from memory or external chat logs:

```bash
# 1. Local git & workspace state (read-only)
git status -sb
git log -n 5 --oneline --decorate

# 2. Live GitHub authentication, main head, open issues, open PRs, and CI runs (read-only)
gh auth status
gh api repos/abuhmaid28/egyhealth360/git/ref/heads/main --jq '.object.sha'
gh issue list -R abuhmaid28/egyhealth360 --state open --limit 50 --json number,title,updatedAt
gh pr list -R abuhmaid28/egyhealth360 --state open --limit 50 --json number,title,isDraft,baseRefName,headRefName,updatedAt
gh run list -R abuhmaid28/egyhealth360 --limit 15 --json databaseId,workflowName,headBranch,headSha,status,conclusion,createdAt
```

For any candidate task Issue, additionally inspect the full latest comments on the Issue, its linked Draft PR (`gh pr view`), and controlling umbrella Issues (`#198`, `#200`) to confirm active claims, `WRITER_RELEASED` / `REVIEWER_RELEASED` status, exact pinned base, and `HOLD` / `BLOCKED` / `NO-GO` gates before taking any action.

## 3. Autonomous Next-Task Selection & Scheduling Loop

Within existing Product Owner authorizations and governance gates, the Primary AI Workspace selects and coordinates routine technical work without asking the Product Owner to pick routine tasks:

1. **Inventory Active Writers:** Count currently active (unreleased) implementation writers across open Issues/PRs. Enforce the controlling cap of `<= 4` concurrent implementation executors (`<= 2` Codex Cloud, `<= 1` Antigravity Remote, `0` Codex Local, multiple Antigravity Local allowed within the cap of 4).
2. **Resolve Dependency & Hold Graph:** Exclude any task marked `HOLD`, `BLOCKED`, `NO-GO`, or missing an upstream dependency / Owner scope grant. Check whether a recently released candidate (`WRITER_RELEASED` + `PASS` independent review + green `Bootstrap CI`) unblocks the next step in an already authorized sequence.
3. **Verify Physical & Path Isolation:** Confirm the selected task has disjoint allowlisted paths, an isolated standalone clone/worktree, and dedicated build/cache/DB/port resources relative to every active peer executor.
4. **Run Preflight Before Claims or Edits:** Execute [task-workspace-preflight.mjs](../scripts/support/task-workspace-preflight.mjs) in read-only `--mode verify --redact-paths` mode. If the execution sandbox strips plugin credentials from `gh` subprocesses, record the exact preflight observation and complete the equivalent manual G1 checks directly via `gh api` before posting an exclusive writer claim.

## 4. Agent Coordination, Independent Review & Durable Handoffs

1. **Task Preparation:** Every dispatched task requires a GitHub Issue specifying exact pinned base SHA, target branch, allowlisted paths, acceptance criteria, and non-goals.
2. **Independent Second-Pass Review:** The Primary AI Workspace enforces writer/reviewer separation—no writer approves its own work. High-risk changes (database/migrations, auth/clinical/security contracts, dependency/runtime convergence) require independent exact-head read-only review plus exact-head `Bootstrap CI` verification per [CI_POLICY.md](CI_POLICY.md).
3. **GitHub-Only Durable Receipts:** Every start claim, checkpoint, blocker, independent review outcome, CI link, and `WRITER_RELEASED` / `REVIEWER_RELEASED` handoff is posted directly on the task Issue so any future session resumes losslessly from GitHub alone.

## 5. Product Owner Escalation Boundary (Sensitive Decisions Only)

The Primary AI Workspace handles routine technical planning, preflight, scoped implementation coordination, validation, and independent review autonomously, and escalates **only** sensitive or explicitly Owner-gated decisions:

- Merging PRs into `main` or changing branch-protection / workflow rules.
- Any deployment, Vercel alias change, or promotion touching `egyhealth360.vercel.app` or external/staging databases.
- Clinical activation, `F06/E2` activation, `F4a` database principal/privilege adoption, or any change to accepted clinical, privacy, or security contracts.
- Final Product/UX/Brand/Logo/Design System V2 selections, `AP05` asset-rights clearance, or expanding task scope beyond an existing authorization.
