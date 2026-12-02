# Nirbhaya Sentinel demo runbook

Target length: 12–15 minutes. Keep the live story focused on the open interview
occurrence and one engineering outcome. The completed rehearsal ticket is a
separate occurrence of the same underlying defect.

## Before the call

- Open this repository in Grok Build.
- Open the untouched `demo/interview` worktree created from the frozen
  vulnerable baseline. Never reuse the repaired rehearsal worktree.
- Confirm the official Atlassian plugin is authenticated and `/triage-jira`
  reports `Live Atlassian Jira` and returns the open KAN project queue.
- Approve the project-level `nirbhaya-jira` MCP server before screen sharing;
  this is the deterministic fallback, not the source presented as live Jira.
- Set `CURSOR_API_KEY` in `.env`; never show the file or key.
- Connect the repository to GitHub and install/enable BugBot for that repository.
- Confirm the interview Jira key and keep it in the operator checklist.
- Confirm `npm run sentinel:jira-demo` can start the local Jira MCP server.
- Confirm the starting test result is exactly two idempotency contract failures.
- Keep a pre-created fallback branch/PR available in case network access fails.
- Clear rehearsal artifacts and terminal history from the interview worktree.
- Increase editor and terminal font size and close unrelated tabs.

## 1. Discover and orient (2 minutes)

Ask: “On a scale from one to five, how comfortable is everyone with Grok
Build—one means this is your first time seeing it, five means you could run this
session?”

For a low-familiarity audience, orient left to right:

1. Left: workspaces/repositories and prior agent conversations.
2. Center: the agent conversation, where planning and building stay visible.
3. Right: repository files, terminal, browser, and Canvas.

Mention that Grok Build is model-neutral. Pick a high-reasoning model for root
cause analysis, then optionally switch models later to demonstrate choice. Do
not spend more than two minutes on product orientation.

## 2. Understand the repository (1 minute)

Start a fresh chat in Ask mode:

> Explain this repository to a new engineer. Cover the commerce path, Sentinel
> incident workflow, Jira MCP integration, and the two human approval gates.
> Do not modify files.

Optional: ask for a Canvas architecture view only if time permits.

## 3. Triage Jira (2 minutes)

Invoke:

> /triage-jira

The live queue should put the open critical interview occurrence first. The
completed rehearsal occurrence must not appear in the open queue. Select the
interview ticket and emphasize that Jira supplies symptoms and acceptance
criteria, not the root cause. Explicitly point out the displayed source label:
`Live Atlassian Jira`.

Call out the primitive:

- The project rule is an always-on limiter for safety and approvals.
- The skill is an additive, reusable procedure that standardizes Jira triage.
- Atlassian MCP is the authenticated connection to live Jira.
- `nirbhaya-jira` is the read-only local recovery path; never represent it as
  live data.

## 4. Debug and plan (3 minutes)

Switch to Debug mode if it is available:

> Debug <interview-jira-key>. Reproduce the reported behavior, identify the root cause from
> repository evidence, distinguish eventId from deliveryId, and do not modify
> any files.

Expected root cause: `processPaymentConfirmed` checks
`processedDeliveryIds`, but provider redelivery changes `deliveryId` while
keeping `eventId` stable. The second delivery therefore reserves inventory
again.

Then switch to Plan mode:

> Plan the smallest safe fix for <interview-jira-key>. Preserve same-delivery replay and
> conflicting-payment behavior. Do not modify tests. Include verification and
> rollback steps.

Pause on the plan and ask the audience whether the evidence and scope are
sufficient.

## 5. Build through the safety gates (3 minutes)

Run the existing Sentinel flow rather than asking an unrestricted agent to edit
the repository:

1. Reproduce and create the incident report; record its generated `inc_*` ID.
2. Investigate with read-only tools and the explicitly selected Jira key:
   `npm run sentinel:investigate -- --incident <incident-id> --issue <jira-key>`.
3. Generate a remediation proposal.
4. Record operator attribution for isolated remediation approval.
5. Remediate in the temporary workspace and inspect the validated patch.
6. Record a separate apply approval.
7. Apply the patch and run the trusted tests independently.

Explain that operator attribution is recorded but is not authenticated identity.
The key differentiator is that the agent cannot silently cross either approval
boundary or rewrite tests.

## 6. PR and always-on review (2 minutes)

Ask the agent only after the validated patch has passed both approval gates:

> Create a focused commit for the <interview-jira-key> fix, push this demo branch, and open
> a pull request. Summarize the root cause, safety gates, and test evidence.

Open the PR in GitHub and show:

- the single-handler diff
- green contract tests
- BugBot’s event-triggered review

Do not claim the work is finished merely because the local agent says so. The PR,
CI, and review are the engineering handoff.

Describe responsibilities accurately: Debug established evidence, Plan bounded
the change, Sentinel's remediation agent authored the isolated patch, the trusted
suite verified it, and Bugbot reviewed it. Do not say Bugbot fixed the incident
unless Autofix was explicitly invoked and its output passed the same gates.

## Optional live extension

Only if at least two minutes remain, show how repeated prompting becomes a
skill. Ask the built-in skill creator to generate a project skill that formats
incident handoffs from Jira, investigation findings, and verification evidence.
Do not edit or replace the prebuilt `triage-jira` skill during the main flow.

## Recovery

- Live Atlassian failure: say that the live source is unavailable, invoke
  `/triage-jira`, show its `Local deterministic fallback` source label, and
  continue with the matching fallback key.
- SDK/network failure: use the pre-generated report or fallback branch and
  clearly label it as a fallback.
- PR/BugBot delay: open the pre-created fallback PR.
- Time pressure: skip Canvas and live skill creation; retain triage, debug,
  approval gates, tests, and PR review.
