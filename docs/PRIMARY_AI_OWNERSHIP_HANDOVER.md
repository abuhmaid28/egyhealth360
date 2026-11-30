# Primary AI Ownership Handover & GitHub-First Operating Procedure

Status: **PROPOSED CURRENT AUTHORITATIVE** (draft PR `#232`, reconciled to `main` [`942945db34ec4a6f47641bd49dc4e678c993e784`](https://github.com/abuhmaid28/egyhealth360/commit/942945db34ec4a6f47641bd49dc4e678c993e784)) — operational workspace runbook establishing Antigravity's GitHub-first execution and resumption procedure without transferring governance authority or duplicating, altering, or overriding [AGENTS.md](../AGENTS.md), [FOUNDATION_CHARTER.md](FOUNDATION_CHARTER.md), or controlling Issue `#198` amendments.

## 1. Purpose, Role Boundary & Canonical Reading Order

This document defines the repeatable operational workspace runbook for Antigravity—cold-start GitHub resumption, preflight verification, routine execution/scheduling coordination, and GitHub-only progress receipts—replacing external chat summaries while operating strictly within the existing governance and decision-rights model in [AGENTS.md](../AGENTS.md) and [FOUNDATION_CHARTER.md](FOUNDATION_CHARTER.md). It does not transfer, alter, or override orchestration or ownership authority: ChatGPT orchestration defines each task's scope, priorities, dependencies, allowlisted paths, acceptance criteria, and approved retention route on the GitHub Issue, and the Product Owner selects (or reassigns) the authorized executor. Antigravity coordinates routine execution and readiness only within those existing Issue definitions and Product Owner authorizations; it cannot self-authorize scope or select executors.

1. **Canonical Precedence & Mandatory Cold-Start Order:** Authority and precedence strictly follow [FOUNDATION_CHARTER.md](FOUNDATION_CHARTER.md) and [AGENTS.md](../AGENTS.md). Every cold-start session must follow the exact canonical reading order from [AGENTS.md](../AGENTS.md) and [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md): [AGENTS.md](../AGENTS.md) first → current GitHub Issue and latest applicable explicit Product Owner authorization (including controlling Issue `#198` amendments [`7209748645`](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7209748645) and [`7209770604`](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7209770604)) → [CURRENT_STATUS.md](CURRENT_STATUS.md) → [FOUNDATION_CHARTER.md](FOUNDATION_CHARTER.md) + [SOURCE_OF_TRUTH.md](SOURCE_OF_TRUTH.md) → [TASK_WORKSPACE_PREFLIGHT.md](TASK_WORKSPACE_PREFLIGHT.md) where applicable → task-relevant accepted contracts and current references → current main/target branch, implementation, tests, schema, and OpenAPI as relevant. [FIRST_AGENT_PROMPT.txt](../FIRST_AGENT_PROMPT.txt) is a stable startup pointer and [EXECUTION_POLICY.md](EXECUTION_POLICY.md) is supplementary/task-relevant context—neither replaces the mandatory reading order.
2. **Repository-Verifiable Skill Status:** Repository search on `main` (`942945db34ec4a6f47641bd49dc4e678c993e784` via `git ls-tree` and `git grep`) shows no tracked `egyhealth360-governance` skill artifact. (As a dated point-in-time observation on `2026-11-29` in the Antigravity Local session runtime inventory, no `egyhealth360-governance` skill was active there either; GitHub cannot prove runtime installation state across environments.) Canonical repository governance files and live GitHub state are the sole durable governing source; missing skill artifacts are never fabricated.
3. **Live Truth Over Stale Snapshots:** Live GitHub Issues, PRs, reviews, Actions runs, and verified `main` code/schema/OpenAPI/runtime configuration supersede historical summaries—including any lag in [CURRENT_STATUS.md](CURRENT_STATUS.md) or older candidate status notes in merged guides such as [TASK_WORKSPACE_PREFLIGHT.md](TASK_WORKSPACE_PREFLIGHT.md)—until an authorized delivery PR refreshes them. (At reconciliation commit `942945db34ec4a6f47641bd49dc4e678c993e784`, `main` includes the Node `24.22.3` runtime convergence via PR `#222`; always re-query live `main` rather than assuming any static SHA.)

## 2. Cold-Start & Session-Resumption Procedure (Zero Chat Dependency)

After any context reset, new session, or workspace takeover, the Antigravity workspace reconstructs exact project state solely from local repository inspection and live GitHub reads—never from memory or external chat logs:

```bash
# 1. Local git & workspace state (read-only; run `git fetch origin` only in an isolated workspace)
git status -sb
git log -n 5 --oneline --decorate

# 2. Live GitHub authentication, main head/tree, AGENTS.md blob, open issues, open PRs, and CI runs (read-only)
gh auth status
gh api repos/abuhmaid28/egyhealth360/git/ref/heads/main --jq '.object.sha'
gh api repos/abuhmaid28/egyhealth360/contents/AGENTS.md?ref=main --jq '.sha'
gh issue list -R abuhmaid28/egyhealth360 --state open --limit 50 --json number,title,updatedAt
gh pr list -R abuhmaid28/egyhealth360 --state open --limit 50 --json number,title,isDraft,baseRefName,headRefName,updatedAt
gh run list -R abuhmaid28/egyhealth360 --limit 15 --json databaseId,workflowName,headBranch,headSha,status,conclusion,createdAt
```

For any candidate task Issue, additionally inspect the full latest comments on the Issue, its linked Draft PR (`gh pr view`), and controlling umbrella Issues (`#198`, `#200`) to confirm active claims, `WRITER_RELEASED` / `REVIEWER_RELEASED` status, exact pinned base, and `HOLD` / `BLOCKED` / `NO-GO` gates before taking any action.

## 3. Routine Scheduling & Readiness Coordination Loop

Strictly within existing Product Owner authorizations, ChatGPT-defined Issue definitions (scope, priorities, dependencies, allowlists, acceptance criteria, and retention routes), and Product Owner executor selections under [AGENTS.md](../AGENTS.md), the Antigravity operational workspace tracks readiness and coordinates routine execution without self-authorizing scope or selecting executors:

1. **Inventory Active Writers:** Count currently active (unreleased) implementation writers across open Issues/PRs and enforce the concurrency and executor-placement limits defined in [AGENTS.md](../AGENTS.md) and controlling `#198` amendment [`7209748645`](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7209748645).
2. **Resolve Dependency & Hold Graph:** Exclude any task marked `HOLD`, `BLOCKED`, `NO-GO`, or missing an upstream dependency / Owner scope grant. Check whether a recently released candidate (`WRITER_RELEASED` + `PASS` independent review + green `Bootstrap CI`) satisfies upstream preconditions for an already authorized Issue.
3. **Verify Physical & Path Isolation:** Confirm the authorized task's Issue-allowlisted paths are disjoint, and verify an isolated standalone clone/worktree plus dedicated build/cache/DB/port resources relative to every active peer executor.
4. **Run Preflight Before Claims or Edits:** Execute [task-workspace-preflight.mjs](../scripts/support/task-workspace-preflight.mjs) in read-only `--mode verify --redact-paths` mode with the target `--issue`, `--branch`, and `--base` parameters. If the execution sandbox strips plugin credentials from `gh` subprocesses, record the exact preflight observation and complete the equivalent manual G1 checks directly via `gh api` before posting an exclusive writer claim.

## 4. Execution Coordination, Independent Review & Durable Handoffs

1. **Issue & Scope Alignment:** Tasks run only from a GitHub Issue defined by ChatGPT orchestration specifying exact pinned base SHA, target branch, allowlisted paths, acceptance criteria, and non-goals, with executor selection and any reassignment made by the Product Owner per [AGENTS.md](../AGENTS.md).
2. **Independent Second-Pass Review:** Writer/reviewer separation is strictly enforced—no writer approves its own work. High-risk changes (database/migrations, auth/clinical/security contracts, dependency/runtime convergence) require independent exact-head read-only review plus exact-head `Bootstrap CI` verification per [CI_POLICY.md](CI_POLICY.md).
3. **GitHub-Only Durable Receipts:** Every start claim, checkpoint, blocker, independent review outcome, CI link, and `WRITER_RELEASED` / `REVIEWER_RELEASED` handoff is posted directly on the task Issue per [AGENTS.md](../AGENTS.md) and [`7209770604`](https://github.com/abuhmaid28/egyhealth360/issues/198#issuecomment-7209770604) so any future session resumes losslessly from GitHub alone.

## 5. Escalation Boundary (Orchestration & Owner-Gated Decisions)

The Antigravity operational workspace handles routine preflight, scoped execution, readiness checks, validation, and GitHub-only receipts strictly within existing Issue definitions and authorizations, and escalates all scope-defining, governance, or sensitive decisions:

- Defining or expanding task scope, priorities, dependencies, allowlisted paths, acceptance criteria, or retention routes (ChatGPT orchestration / Product Owner authorization required per [AGENTS.md](../AGENTS.md)).
- Selecting or reassigning authorized executors (Product Owner selection required per [AGENTS.md](../AGENTS.md)).
- Merging PRs into `main` or changing branch-protection / workflow rules.
- Any deployment, Vercel alias change, or promotion touching `egyhealth360.vercel.app` or external/staging databases.
- Clinical activation, `F06/E2` activation, `F4a` database principal/privilege adoption, or any change to accepted clinical, privacy, or security contracts.
- Final Product/UX/Brand/Logo/Design System V2 selections or `AP05` asset-rights clearance.
