# Nirbhaya Sentinel

Nirbhaya Sentinel is a demo of AI-assisted incident response for a fictional
multi-brand retailer. A payment provider redelivers one stable payment event
under a new delivery ID. The intentionally vulnerable handler deduplicates the
delivery instead of the event and reserves inventory twice.

## Architecture

- `src/commerce`: shared order, payment, and inventory services
- `src/sentinel/incident`: deterministic reproduction and invariant detection
- `src/sentinel/jira`: deterministic read-only Jira MCP fallback
- `src/sentinel/agent`: Cursor SDK investigation and isolated remediation
- `src/sentinel/remediation`: two approval gates and validated patch handling
- `src/tests`: trusted contract and safety tests
- `.cursor/rules`: persistent safety constraints
- `.cursor/skills`: reusable demo workflows

## Safety model

Investigation receives only read tools and read-only Jira MCP tools. Remediation
runs in a temporary workspace, can edit only the allowlisted commerce files, and
produces a validated patch. A second, distinct approval is required before that
patch can change the original repository. Verification runs outside the agent
against the trusted tests.

The interview setup uses live Atlassian Jira for visible triage and keeps the
local fixture as a deterministic fallback. The two Jira incident tickets
represent separate occurrences of the same symptom. Each Sentinel run has its
own `inc_*` artifact chain and explicitly records the selected Jira key.

## Commands

```bash
npm run sentinel:jira-demo
npm run sentinel:reproduce
npm run sentinel:investigate -- --incident <incident-id> --issue <jira-key>
npm run sentinel:propose -- --incident <incident-id>
npm run sentinel:approve-remediation -- --incident <incident-id> --approver <name>
npm run sentinel:remediate -- --incident <incident-id>
npm run sentinel:approve-apply -- --incident <incident-id> --approver <name>
npm run sentinel:apply -- --incident <incident-id>
npm test
```

`CURSOR_API_KEY` is required only for SDK-backed investigation and remediation.
Install and authenticate the official Atlassian plugin for live triage. Approve
the project-level `nirbhaya-jira` MCP server as the fallback when Grok Build
first prompts for workspace trust; it runs the local TypeScript fixture and has
no credentials or remote connection. The intended ticket seed list is in
[`docs/jira-seed-manifest.json`](docs/jira-seed-manifest.json).

Rehearsal and interview runs must start from separate worktrees based on the
same intentionally vulnerable baseline. Applying a rehearsal patch changes the
handler and prevents a second vulnerable reproduction in that worktree.
At the demo starting point, two payment contract tests fail intentionally. They
express the desired idempotency behavior and turn green after the fix.

Debug mode establishes the root cause, Plan mode scopes the change, Sentinel's
isolated remediation agent authors the candidate patch after approval, and the
trusted suite verifies it independently. Bugbot reviews the branch or pull
request; it should not be described as the component that authored the patch
unless its Autofix feature was explicitly used.

See [docs/demo-runbook.md](docs/demo-runbook.md) for the live presentation flow.
