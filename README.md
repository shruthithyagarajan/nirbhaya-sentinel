# Nirbhaya Sentinel

Nirbhaya Sentinel is a demo of AI-assisted incident response for a fictional
multi-brand retailer. A payment provider redelivers one stable payment event
under a new delivery ID. The intentionally vulnerable handler deduplicates the
delivery instead of the event and reserves inventory twice.

The same defect is represented by two Jira occurrences:

- `KAN-1` is the expendable rehearsal occurrence, Studio order `NS-18421`.
- `KAN-2` is the Friday occurrence, Atelier order `AT-22018`.

Neither ticket states the root cause. Each Sentinel run keeps its own `inc_*`
report chain.

## Architecture

- `src/commerce`: shared order, payment, and inventory services
- `src/sentinel/incident`: deterministic reproduction and invariant detection
- `src/sentinel/jira`: read-only local Jira fixture and MCP fallback
- `src/sentinel/agent`: Cursor SDK investigation and isolated remediation
- `src/sentinel/remediation`: two approval gates and validated patch handling
- `src/tests`: trusted contract and safety tests
- `.cursor/rules`: persistent safety constraints
- `.cursor/skills`: reusable demo workflows

## Roles

- Debug mode reproduces the incident and establishes a repository-backed cause.
- Plan mode scopes the smallest safe change, verification, rollback, and boundaries.
- Sentinel implements only in an isolated workspace after the first approval.
- Trusted tests validate the patch before the second approval and again after it is applied.
- Bugbot reviews the branch or pull request. It is not the author of the incident fix.
  An Autofix still has to pass the same validation and approval policy.

## Branches

`demo/vulnerable-baseline`, `demo/rehearsal`, and `demo/interview` all start from
the vulnerable handler. Rehearse on `demo/rehearsal`. Leave `demo/interview`
untouched for Friday. Reset a spent run by recreating its worktree from
`demo/vulnerable-baseline`; do not copy a repaired handler back over an active
workspace.

```bash
git worktree add ../nirbhaya-sentinel-rehearsal demo/rehearsal
git worktree add ../nirbhaya-sentinel-interview demo/interview
```

The draft fallback pull request contains a prepared fix and is labeled as a
fallback. Leave it unmerged.

## Jira

Triage tries the authenticated Atlassian project `KAN` first and labels that
source `live Jira`. If authentication or the connection fails, triage uses the
local `nirbhaya-jira` MCP server and labels the source `local Jira fixture`.
The fixture mirrors the seeded queue in
[docs/jira-seed-manifest.json](docs/jira-seed-manifest.json). It contains no
credentials.

## Safety model

Investigation receives only read tools and read-only Jira tools. Remediation
runs in a temporary workspace, can edit only the payment handler and its two
supporting type files, and produces a validated patch. A second, distinct
approval is required before that patch can change the original repository.
Approver names are operator-supplied attribution, not authenticated identity.
Verification runs outside the agent against the trusted tests.

Loading an incident report recomputes its conclusion hash. Loading a proposal
recomputes its proposal hash. Applying a patch checks every file before writing
any file.

## Commands

```bash
npm run typecheck
npm test
npm run sentinel:jira-demo
npm run sentinel:reproduce
npm run sentinel:investigate -- --incident <incident-id> --issue KAN-1
npm run sentinel:propose -- --incident <incident-id>
npm run sentinel:approve-remediation -- --incident <incident-id> --approver <name>
npm run sentinel:remediate -- --incident <incident-id>
npm run sentinel:approve-apply -- --incident <incident-id> --approver <name>
npm run sentinel:apply -- --incident <incident-id>
```

Use `--issue KAN-2` for the Friday occurrence. `CURSOR_API_KEY` is required only
for SDK-backed investigation and remediation. Put it in an untracked `.env` and
do not display that file.

Approve the project-level `nirbhaya-jira` MCP server when Grok Build first
prompts for workspace trust. It runs the local TypeScript fixture and has no
credentials or remote connection.

At the demo starting point, `npm test` reports exactly two idempotency contract
failures. They express the desired behavior and turn green after the approved
fix. The other tests pass on the vulnerable baseline.

See [docs/demo-runbook.md](docs/demo-runbook.md) for the live flow and
[docs/interview-operator-checklist.md](docs/interview-operator-checklist.md) for
the Friday preflight.
