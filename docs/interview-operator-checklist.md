# Nirbhaya interview operator checklist

Fill these in before screen sharing:

- Live Jira interview key: `KAN-2`
- Local fallback key: `KAN-2`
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
- [ ] GitHub CLI is installed and `gh auth status -h github.com` succeeds.
- [ ] GitHub auth includes workflow scope. If it does not, run the following
      interactively before the rehearsal, then recheck auth:

```bash
gh auth refresh -h github.com -s workflow
```

- [ ] Create a dedicated `CURSOR_API_KEY` from the Cursor dashboard API-key
      settings. Place it as `CURSOR_API_KEY=...` in `.env` at the root of both
      the rehearsal and interview worktrees. Never paste the value into chat,
      commands, logs, or screen-shared output; do not open either `.env` while
      sharing.
- [ ] Confirm key presence without printing the value from inside each worktree:

```bash
node -e "require('dotenv').config({quiet:true}); process.exit(process.env.CURSOR_API_KEY ? 0 : 1)"
```

- [ ] GitHub remote, pull-request permissions, CI, and Bugbot are available.
- [ ] Rehearsal reports and terminal history are not visible.

## Rehearsal and fallback preparation

- [ ] Use only the rehearsal worktree and `KAN-1` for the complete rehearsal.
- [ ] Pause for human approval at gate 1 before isolated remediation. Record
      operator-supplied attribution; do not treat it as authenticated identity.
- [ ] Inspect the validated patch and independent trusted-test result, then
      pause again for a separate human approval at gate 2 before applying it.
- [ ] After the rehearsal is accepted, transition `KAN-1` to Done in Jira.
      Leave `KAN-2` open and untouched for the interview.
- [ ] Update the local fallback mirror after the Jira transition so `KAN-1`
      does not appear in the open queue and `KAN-2` remains the interview item.
      In the preparation branch, change `REHEARSAL_INCIDENT.status` and
      `updatedAt` in `src/sentinel/jira/fixture.ts` to match live Jira, then
      remove `KAN-1` from the expected open queue in
      `src/tests/jira-mcp.test.ts`. Run `npm run sentinel:jira-demo` and
      `npm test`, and confirm the mirrored queue before screen sharing. This is
      a fixture synchronization after rehearsal, not a remediation-test edit.
- [ ] From the validated rehearsal result, create and push a separate fallback
      branch and open a draft pull request. Leave the draft unmerged, record its
      URL above, and confirm its diff, CI result, and Bugbot review are safe to
      show. Do not reuse this branch or its repaired worktree for the live run.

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
      through gates; tests verified independently; Bugbot reviewed; a human
      decides whether to merge.
- [ ] Do not say Bugbot finalized the fix. Bugbot reviews unless Autofix is
      explicitly invoked, and any Autofix output must be revalidated before a
      human merges it.

## Recovery choices

- Live Jira unavailable: use `/triage-jira`, confirm it says
  `Local deterministic fallback`, and use `KAN-2`.
- SDK unavailable: use the pre-generated interview artifacts and label them as
  fallback evidence.
- PR or Bugbot delayed: open the pre-created fallback PR.
- Time pressure: skip architecture Canvas and skill creation; retain triage,
  root-cause evidence, both gates, tests, CI, and review.
