# Nirbhaya Sentinel demo runbook

Target length: 12–15 minutes. Account setup, ticket creation, and authentication
are preflight work. The live story is one occurrence, two approval gates, and an
independent review.

Use `KAN-1` while rehearsing on `demo/rehearsal`. Use `KAN-2` on Friday from the
untouched `demo/interview` worktree. The commands are the same apart from the
issue key.

## Before the call

- Open the interview worktree in Grok Build. Do not open the rehearsal worktree.
- Approve the project-level `nirbhaya-jira` MCP server before screen sharing.
- Confirm Atlassian OAuth works. If it does not, use the local fixture and say so.
- Keep `CURSOR_API_KEY` in `.env`. Never show the file or key.
- Confirm GitHub, Actions, and Bugbot are connected to this repository.
- Confirm `npm test` fails exactly the two idempotency contract tests.
- Keep the draft fallback pull request URL in the operator checklist.
- Increase editor and terminal font size and close unrelated tabs.
- Clear the terminal and confirm `reports/` is empty in the interview worktree.

## 1. Discover and orient (2 minutes)

Ask: “On a scale from one to five, how comfortable is everyone with Grok
Build—one means this is your first time seeing it, five means you could run this
session?”

For a low-familiarity audience, orient left to right:

1. Left: workspaces, repositories, and prior agent conversations.
2. Center: the agent conversation, where planning and building stay visible.
3. Right: repository files, terminal, browser, and Canvas.

Mention that Grok Build is model-neutral. Pick a high-reasoning model for root
cause analysis. Do not spend more than two minutes on product orientation.

## 2. Understand the repository (1 minute)

Start a fresh chat in Ask mode:

> Explain this repository to a new engineer. Cover the commerce path, Sentinel
> incident workflow, live and fallback Jira sources, and the two human approval
> gates. Do not modify files.

## 3. Triage Jira (2 minutes)

Invoke:

> /triage-jira

Say whether the queue came from live Jira or the local fixture. Every key in
that list must be a link to
`https://shruthisworkspace-12043216.atlassian.net/browse/<KEY>`. The open queue
should show critical `KAN-2` first when it is still unresolved. Select `KAN-2`
on Friday, or `KAN-1` during rehearsal. Emphasize that Jira supplies symptoms
and acceptance criteria, not the root cause.

Call out the primitive:

- The project rule is an always-on limiter for safety and approvals.
- The skill is an additive, reusable procedure that standardizes Jira triage.
- MCP is the read-only connection to Jira. The local server is the fallback.

## 4. Debug and plan (3 minutes)

Switch to Debug mode:

> Debug KAN-2. Reproduce the reported behavior, identify the root cause from
> repository evidence, distinguish eventId from deliveryId, and do not modify
> any files.

Expected root cause, established from the handler rather than from the ticket:
`processPaymentConfirmed` checks `processedDeliveryIds`, but provider redelivery
changes `deliveryId` while keeping `eventId` stable. The second delivery
therefore reserves inventory again.

Then switch to Plan mode:

> Plan the smallest safe fix for KAN-2. Preserve same-delivery replay and
> conflicting-payment behavior. Do not modify tests. Include verification,
> rollback, and the two approval boundaries.

Pause and ask whether the evidence and scope are sufficient.

## 5. Build through the safety gates (4 minutes)

Run Sentinel rather than asking an unrestricted agent to edit the repository.
Replace the incident id with the id printed by reproduce. On Friday the issue
is `KAN-2`; in rehearsal it is `KAN-1`.

```bash
npm run sentinel:reproduce
export INCIDENT_ID="inc_<generated-id>"
npm run sentinel:investigate -- --incident "$INCIDENT_ID" --issue KAN-2
npm run sentinel:propose -- --incident "$INCIDENT_ID"
```

Read the proposal. If you approve isolated remediation, record gate 1:

```bash
npm run sentinel:approve-remediation -- \
  --incident "$INCIDENT_ID" \
  --approver "Shruthi Thyagarajan"
npm run sentinel:remediate -- --incident "$INCIDENT_ID"
```

Inspect the validated patch. The approver string is recorded attribution, not
authenticated identity. Only after you approve that exact patch, record gate 2:

```bash
npm run sentinel:approve-apply -- \
  --incident "$INCIDENT_ID" \
  --approver "Shruthi Thyagarajan"
npm run sentinel:apply -- --incident "$INCIDENT_ID"
npm test
```

Explain that the agent cannot cross either approval boundary or rewrite the
trusted tests. The tests run outside the remediation agent.

## 6. Pull request and review (2 minutes)

Ask the agent:

> Create a focused commit for the KAN-2 fix, push this demo branch, and open a
> pull request. Summarize the root cause, the two safety gates, and the test
> evidence. Do not merge it.

Open the pull request and show the handler diff, the trusted-test check, and
Bugbot’s review. Bugbot is reviewing the change Sentinel authored. Do not say
Bugbot independently solved the incident.

If Bugbot offers an Autofix, route that patch through the same validation and
approval policy before applying it. Skip Autofix when time is short.

## Recovery

- Live Jira fails: say so, continue with `/triage-jira` on the local fixture,
  and select the same occurrence.
- SDK or network fails during investigate or remediate: open the draft fallback
  pull request and label it as prepared fallback evidence.
- The patch is wrong: stop before gate 2. Drop the rehearsal worktree and
  recreate it from `demo/vulnerable-baseline`. Do not paste the repaired handler
  over the interview worktree.
- Pull request or Bugbot is slow: open the draft fallback pull request.
- Time pressure: skip Canvas and live skill creation. Keep triage, debug, both
  gates, tests, and the review.

## After rehearsal only

Move live `KAN-1` to Done and update the local fixture status for `KAN-1` in a
follow-up commit if you want the Friday fallback queue to match. Leave `KAN-2`
in To Do. Do not merge the rehearsal pull request. Do not change
`demo/interview`.
