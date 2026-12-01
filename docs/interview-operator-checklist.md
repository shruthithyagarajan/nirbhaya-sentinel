# Nirbhaya interview operator checklist

Fill these in before screen sharing:

- Live Jira interview key: `________________`
- Local fallback key: `PAY-1042`
- Interview branch/worktree: `demo/interview`
- Fallback PR URL: `________________`
- Gate 1 attribution: `________________`
- Gate 2 attribution: `________________`

## Preflight

- [ ] Worktree is the untouched interview worktree, not the repaired rehearsal worktree.
- [ ] `git status --short --branch` shows the expected branch and no accidental changes.
- [ ] Atlassian Jira opens and `/triage-jira` labels the source `Live Atlassian Jira`.
- [ ] `npm run sentinel:jira-demo` returns the local fallback interview ticket.
- [ ] `npm run typecheck` exits successfully.
- [ ] `npm test` reports exactly two failing payment idempotency contracts.
- [ ] `CURSOR_API_KEY` is available without opening or printing `.env`.
- [ ] GitHub remote, pull-request permissions, CI, and Bugbot are available.
- [ ] Rehearsal reports and terminal history are not visible.

## Live commands

```bash
npm run sentinel:reproduce
```

Record the generated ID as `<incident-id>`.

```bash
npm run sentinel:investigate -- --incident <incident-id> --issue <live-jira-key>
npm run sentinel:propose -- --incident <incident-id>
```

Pause and inspect the proposal. Jira facts are not proof of root cause; cite the
source evidence from the investigation.

```bash
npm run sentinel:approve-remediation -- --incident <incident-id> --approver <gate-1-attribution>
```

Pause for gate 1. State that attribution is operator-supplied, not authenticated
identity, and authorizes only the isolated workspace.

```bash
npm run sentinel:remediate -- --incident <incident-id>
```

Inspect the validated patch and independently run the trusted suite in the
validation environment. Do not edit tests.

```bash
npm run sentinel:approve-apply -- --incident <incident-id> --approver <gate-2-attribution>
```

Pause for the distinct gate 2 approval.

```bash
npm run sentinel:apply -- --incident <incident-id>
npm run typecheck
npm test
```

Expected post-apply result: typecheck and all trusted tests pass.

## Engineering handoff

- [ ] Commit only the approved patch.
- [ ] Push the interview branch and open a focused PR.
- [ ] Confirm CI is green.
- [ ] Trigger or wait for Bugbot and show its review.
- [ ] Say: Debug established evidence; Plan bounded the fix; Sentinel authored
      through gates; tests verified independently; Bugbot reviewed.

## Recovery choices

- Live Jira unavailable: use `/triage-jira`, confirm it says
  `Local deterministic fallback`, and use `PAY-1042`.
- SDK unavailable: use the pre-generated interview artifacts and label them as
  fallback evidence.
- PR or Bugbot delayed: open the pre-created fallback PR.
- Time pressure: skip architecture Canvas and skill creation; retain triage,
  root-cause evidence, both gates, tests, CI, and review.
