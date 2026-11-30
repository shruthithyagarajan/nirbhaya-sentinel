# Nirbhaya Sentinel

Nirbhaya Sentinel is a demo of AI-assisted incident response for a fictional
multi-brand retailer. A payment provider redelivers one stable payment event
under a new delivery ID. The intentionally vulnerable handler deduplicates the
delivery instead of the event and reserves inventory twice.

## Architecture

- `src/commerce`: shared order, payment, and inventory services
- `src/sentinel/incident`: deterministic reproduction and invariant detection
- `src/sentinel/jira`: simulated read-only Jira MCP server
- `src/sentinel/agent`: Cursor SDK investigation and isolated remediation
- `src/sentinel/remediation`: two approval gates and validated patch handling
- `src/tests`: trusted contract and safety tests
- `.cursor/rules`: persistent safety constraints
- `.cursor/skills`: reusable demo workflows

## Safety model

Investigation receives only read tools and read-only Jira MCP tools. Remediation
runs in a temporary workspace, can edit only the payment handler, and produces a
validated patch. A second, distinct approval is required before that patch can
change the original repository. Verification runs outside the agent against the
trusted tests.

## Commands

```bash
npm run sentinel:jira-demo
npm run sentinel:reproduce
npm run sentinel:investigate -- --incident <incident-id>
npm run sentinel:propose -- --incident <incident-id>
npm run sentinel:approve-remediation -- --incident <incident-id> --approver <name>
npm run sentinel:remediate -- --incident <incident-id>
npm run sentinel:approve-apply -- --incident <incident-id> --approver <name>
npm run sentinel:apply -- --incident <incident-id>
npm test
```

`CURSOR_API_KEY` is required only for SDK-backed investigation and remediation.
Approve the project-level `nirbhaya-jira` MCP server when Grok Build first
prompts for workspace trust; it runs the local TypeScript fixture and has no
credentials or remote connection.
At the demo starting point, two payment contract tests fail intentionally. They
express the desired idempotency behavior and turn green after the fix.

See [docs/demo-runbook.md](docs/demo-runbook.md) for the live presentation flow.
