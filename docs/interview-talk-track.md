# Nirbhaya Sentinel interview talk track

Copy/paste script for a 12–15 minute presentation. Rehearse the complete flow
with `KAN-1`; use `KAN-2` for the interview. Bracketed text is an on-screen
action, not spoken narration.

## 0:00–1:30 — Orient to Cursor

[Open the untouched `demo/interview` worktree with the Agent window visible.]

Say:

“I’ll start with a quick orientation. The Agent window is where I can ask
questions, make a plan, and run an implementation while keeping the reasoning
and tool activity visible. The editor and terminal remain available beside it,
so I can inspect every proposed change and every verification result.”

“Cursor also has Tab for fast inline completions and edits while I am coding
directly. That is useful for local authoring, but today I’ll focus on the Agent
workflow because this incident requires evidence, explicit safety boundaries,
and a reviewable handoff.”

## 1:30–2:45 — Ask mode and repository context

[Start a fresh chat in Ask mode.]

[Enter:]

> Explain this repository to a new engineer. Cover the commerce path, Sentinel
> incident workflow, Jira MCP integration, and the two human approval gates.
> Do not modify files.

Say:

“Ask mode is my read-only orientation step. It helps me understand the system
before I authorize changes. I can also attach precise context with `@`, such as
`@README.md`, `@docs/demo-runbook.md`, or a source directory, instead of making
the model guess which material matters.”

“That context is explicit and task-specific. It complements the repository’s
persistent instructions rather than replacing them.”

## 2:45–4:00 — Rules, skills, and MCP

[Open `.cursor/rules/incident-safety.mdc`, then
`.cursor/skills/triage-jira/SKILL.md`.]

Say:

“A rule is always-on policy. This repository’s incident-safety rule keeps
investigation read-only, protects the trusted tests, and requires two separate
human approvals.”

“A skill is an invoked, reusable procedure. The triage skill standardizes how
we query and present the queue, but it does not weaken the rule.”

“MCP is the connection layer to external tools and data. Here, the authenticated
Atlassian MCP supplies live Jira data. A separate local, read-only MCP fixture
is available only as a clearly labeled deterministic fallback.”

## 4:00–5:30 — Triage the live incident

[Invoke:]

> /triage-jira

[Confirm the result says `Live Atlassian Jira`, displays the open KAN project
queue, and puts `KAN-2` at the appropriate priority.]

Say:

“This is the open KAN queue from live Atlassian Jira. `KAN-1` was the rehearsal
occurrence and is Done, so it should not appear here. `KAN-2` is the separate
interview occurrence.”

“Jira gives us the report, symptoms, and acceptance criteria. It does not prove
the root cause. I’ll establish that from repository evidence.”

[If live Jira is unavailable, invoke `/triage-jira`, confirm the result says
`Local deterministic fallback`, state that fallback aloud, and continue with
`KAN-2`.]

## 5:30–7:15 — Debug from evidence

[Switch to Debug mode if available; otherwise use Ask mode with the same
read-only instruction.]

[Enter:]

> Debug KAN-2. Reproduce the reported behavior, identify the root cause from
> repository evidence, distinguish eventId from deliveryId, and do not modify
> any files.

Say:

“The important distinction is between a provider event and one delivery
attempt. The payment event keeps a stable `eventId`, while a redelivery can
arrive with a new `deliveryId`.”

“The repository evidence shows that the handler deduplicates on delivery ID.
That allows the same payment event, redelivered under a new delivery ID, to
reserve inventory twice. I am treating that as verified only because the source
and failing contract tests support it—not because Jira suggested it.”

## 7:15–8:30 — Bound the change in Plan mode

[Switch to Plan mode.]

[Enter:]

> Plan the smallest safe fix for KAN-2. Preserve same-delivery replay and
> conflicting-payment behavior. Do not modify tests. Include verification and
> rollback steps.

Say:

“Plan mode creates a review point before implementation. I am looking for the
smallest handler change, no test edits, preservation of the existing conflict
behavior, and a clear verification and rollback path.”

“At this point I would ask the team: does the evidence justify the proposed
scope, and is anything missing before we authorize remediation?”

## 8:30–11:15 — Run Sentinel through both gates

[In the terminal, run:]

```bash
npm run sentinel:reproduce
```

[Record the generated `inc_*` value as `<incident-id>`, then run:]

```bash
npm run sentinel:investigate -- --incident <incident-id> --issue KAN-2
npm run sentinel:propose -- --incident <incident-id>
```

Say:

“Sentinel first reproduces the invariant failure, then investigates with
read-only tools and produces a proposal. The selected Jira key is recorded, but
the source evidence remains the basis for the diagnosis.”

[Inspect the proposal. Do not continue until the human gives gate 1 approval.]

Say:

“Gate 1 is human approval to remediate only inside an isolated workspace. The
approver name is operator-supplied attribution, not authenticated identity.”

[After explicit gate 1 approval, run:]

```bash
npm run sentinel:approve-remediation -- --incident <incident-id> --approver <gate-1-attribution>
npm run sentinel:remediate -- --incident <incident-id>
```

[Inspect the patch and its validation evidence. Do not continue until the human
gives a separate gate 2 approval.]

Say:

“Cursor and Sentinel author the candidate fix in isolation. Tests verify the
behavior independently. Nothing changes in the original repository until a
second human decision.”

“Gate 2 is a separate approval to apply this validated patch to the original
repository.”

[After explicit gate 2 approval, run:]

```bash
npm run sentinel:approve-apply -- --incident <incident-id> --approver <gate-2-attribution>
npm run sentinel:apply -- --incident <incident-id>
npm run typecheck
npm test
```

Say:

“The trusted suite is outside the remediation agent’s control, and the tests
were not rewritten to make the change pass.”

## 11:15–13:30 — Engineering handoff and Bugbot

[Ask the agent:]

> Create a focused commit for the KAN-2 fix, push this demo branch, and open a
> pull request. Summarize the root cause, both safety gates, and test evidence.

[Open the pull request and show the focused diff, CI, and Bugbot review. If the
network or review is delayed, open the pre-created unmerged draft fallback PR
and identify it as fallback material.]

Say:

“The responsibilities are deliberately separated. Debug established the
evidence. Plan bounded the change. Cursor and Sentinel authored the fix through
the approval gates. The trusted tests and CI verified it. Bugbot reviewed the
pull request. A human decides whether to merge.”

“Bugbot does not automatically finalize this work. It reviews by default.
Autofix would have to be explicitly invoked, and any Autofix output would need
to pass the same validation and human review before merge.”

## 13:30–14:30 — Close

Say:

“The point of this workflow is not autonomous change at any cost. It is faster
incident response with traceable evidence, constrained implementation,
independent verification, always-on review, and human control at the two
boundaries that change risk.”

“For this demo, `KAN-1` proved the path in rehearsal and `KAN-2` kept the live
interview flow fresh. The result is a focused, reviewable engineering handoff,
not an invisible automated fix.”
