import type { IncidentReport } from "../report/incident-report.js";
import {
  INVESTIGATION_JIRA_ISSUE_KEY,
  JIRA_MCP_SERVER_NAME,
  JIRA_MCP_TOOL_NAME,
} from "../jira/mcp-config.js";

export function investigationPrompt(report: IncidentReport): string {
  return `You are investigating a production incident for Nirbhaya Group. Inspect the repository and explain the duplicate inventory reservations. Do not modify files, do not run shell commands, and do not claim that a fix has been verified.

Incident ${report.incidentId}
Summary: ${report.summary}
Affected brands: ${report.affectedBrands.join(", ")}
Affected orders: ${report.affectedOrders.map((order) => `${order.orderId} (${order.brand}, ${order.eventId})`).join("; ")}

Structured Sentinel incident report:
${JSON.stringify(report, null, 2)}

Required workflow:
1. Call the MCP tool ${JIRA_MCP_TOOL_NAME} on the ${JIRA_MCP_SERVER_NAME} server with issueKey "${INVESTIGATION_JIRA_ISSUE_KEY}". Retrieve the simulated Jira ticket before drawing conclusions.
2. Inspect the commerce source under src/commerce, especially the payment confirmation handler and store.
3. Correlate the ticket's initial observations with the Sentinel incident report and the source code.
4. Distinguish the stable business event identifier (eventId) from the delivery-specific identifier (deliveryId).
5. Cite files, functions, and line ranges that support the conclusion.

Keep Jira facts separate from code conclusions. jiraFacts must only restate ticket contents. codeConclusions must only state what you established by reading the repository.

Commerce contract tests are under src/tests/payment-confirmed.test.ts.

Reply with one JSON object and no other text. Use this shape:
{
  "incidentId": "${report.incidentId}",
  "jiraIssueKey": "${INVESTIGATION_JIRA_ISSUE_KEY}",
  "jiraTitle": "",
  "jiraContext": {
    "project": "",
    "status": "",
    "priority": "",
    "assignee": "",
    "description": "",
    "initialObservations": [""],
    "acceptanceCriteria": [""]
  },
  "jiraFacts": [""],
  "codeConclusions": [""],
  "rootCause": "",
  "explanation": "",
  "evidence": [{ "path": "", "lines": "", "note": "" }],
  "affectedComponents": [""],
  "businessImpact": "",
  "recommendedFix": "",
  "proposedVerificationTests": [""],
  "confidence": "low",
  "limitations": ""
}

confidence must be low, medium, or high. lines is a line number or range such as 27-36. limitations must state that the repository was not modified, remediation was not performed, and tests were not executed.`;
}
