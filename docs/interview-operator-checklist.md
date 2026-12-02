# Friday operator checklist

One page for the person running the demo. Do not put this on the shared screen
next to a secret, a generated report, or a temporary remediation directory.

## Identity of the two runs

| Run | Branch or worktree | Jira | Starting state |
| --- | --- | --- | --- |
| Rehearsal | `demo/rehearsal` | `KAN-1`, order `NS-18421` | Vulnerable, expendable |
| Friday | `demo/interview` | `KAN-2`, order `AT-22018` | Vulnerable, untouched |

Live board: `https://shruthisworkspace-12043216.atlassian.net/jira/software/projects/KAN/list`

Fallback fixture: `src/sentinel/jira/fixture.ts` and `docs/jira-seed-manifest.json`.

## Preflight

- [ ] `gh auth status` shows `workflow` scope.
- [ ] `.env` exists only in the ignored worktree file and is not open.
- [ ] `echo "$CURSOR_API_KEY" >/dev/null` succeeds inside the interview worktree without printing the key.
- [ ] Atlassian MCP can search project `KAN`. If it cannot, the spoken fallback is the local fixture.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` fails only:
  - `reserves inventory once when the same eventId is redelivered`
  - `reserves inventory once for Studio, Adorn, and Atelier when the same event is redelivered`
- [ ] `npm run sentinel:jira-demo` lists the queue and returns `KAN-1` and `KAN-2`.
- [ ] `reports/` is empty and the terminal history has no rehearsal output.
- [ ] `src/commerce/handlers/payment-confirmed.ts` still checks `processedDeliveryIds` before reserving stock.
- [ ] GitHub Actions is enabled and Bugbot is installed on the repository.
- [ ] Draft fallback pull request: https://github.com/shruthithyagarajan/nirbhaya-sentinel/pull/2
- [ ] Fallback pull request is open, unmerged, and labeled as fallback.

## Live commands

```bash
npm run sentinel:reproduce
export INCIDENT_ID="inc_<generated-id>"
npm run sentinel:investigate -- --incident "$INCIDENT_ID" --issue KAN-2
npm run sentinel:propose -- --incident "$INCIDENT_ID"
```

Pause. Gate 1 is your decision:

```bash
npm run sentinel:approve-remediation -- \
  --incident "$INCIDENT_ID" \
  --approver "Shruthi Thyagarajan"
npm run sentinel:remediate -- --incident "$INCIDENT_ID"
```

Pause. Read the patch. Gate 2 is a separate decision:

```bash
npm run sentinel:approve-apply -- \
  --incident "$INCIDENT_ID" \
  --approver "Shruthi Thyagarajan"
npm run sentinel:apply -- --incident "$INCIDENT_ID"
npm test
```

Expected after apply: the full suite passes.

## Recovery choices

- Wrong patch before gate 2: do not approve apply. Recreate the worktree:

```bash
git worktree remove ../nirbhaya-sentinel-interview
git worktree add ../nirbhaya-sentinel-interview demo/interview
```

- SDK failure: open the draft fallback pull request and say it was prepared before the call.
- Live Jira failure: continue on the local fixture and say the source changed.
- Do not display `.env`, `reports/`, or the temporary `nirbhaya-remediate-*` directory.

## Rehearsal closeout

- [ ] Move `KAN-1` to Done in Jira.
- [ ] Leave `KAN-2` in To Do.
- [ ] Keep the rehearsal pull request unmerged.
- [ ] Leave `demo/interview` and its handler unchanged.
