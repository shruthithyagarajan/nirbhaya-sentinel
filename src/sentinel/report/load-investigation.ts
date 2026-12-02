import { readFileSync } from "node:fs";
import path from "node:path";
import { parseInvestigationFinding, type InvestigationFinding } from "../agent/finding.js";
import { INVESTIGATION_MODEL_ID, INVESTIGATION_TOOLS } from "../agent/read-only.js";
import { JIRA_MCP_SERVER_NAME, JIRA_MCP_TOOL_NAME } from "../jira/mcp-config.js";
import { getIssue, JiraLookupError } from "../jira/lookup.js";
import type { InvestigationReport } from "./investigation-report.js";
import { assertIncidentId } from "./load-incident.js";

export function loadInvestigationReport(
  reportsDir: string,
  incidentId: string,
): InvestigationReport {
  assertIncidentId(incidentId);
  const reports = path.resolve(reportsDir);
  const target = path.resolve(reports, `${incidentId}.investigation.json`);
  if (path.dirname(target) !== reports) {
    throw new Error(`Invalid incident id: ${incidentId}`);
  }

  let raw: string;
  try {
    raw = readFileSync(target, "utf8");
  } catch (error) {
    if (isErrno(error, "ENOENT")) {
      throw new Error(`Investigation report not found: ${target}`);
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Investigation report is not valid JSON: ${target}`);
  }
  return validateInvestigationReport(parsed, incidentId);
}

function validateInvestigationReport(
  value: unknown,
  expectedId: string,
): InvestigationReport {
  if (!isRecord(value)) {
    throw new Error("Investigation report must be a JSON object.");
  }
  const incidentId = requiredString(value, "incidentId");
  if (incidentId !== expectedId) {
    throw new Error(`Investigation report id ${incidentId} does not match ${expectedId}.`);
  }
  if (value["status"] !== "investigation_complete") {
    throw new Error("Investigation report status must be investigation_complete.");
  }
  if (value["remediation"] !== "not_performed") {
    throw new Error("Investigation report remediation must be not_performed.");
  }
  if (value["model"] !== INVESTIGATION_MODEL_ID) {
    throw new Error(`Investigation model must be ${INVESTIGATION_MODEL_ID}.`);
  }
  const allowedTools = value["allowedTools"];
  if (
    !Array.isArray(allowedTools) ||
    allowedTools.length !== INVESTIGATION_TOOLS.length ||
    allowedTools.some((tool, index) => tool !== INVESTIGATION_TOOLS[index])
  ) {
    throw new Error("Investigation allowedTools do not match the read-only allowlist.");
  }
  const jira = requiredRecord(value, "jira");
  const issueKey = requiredString(jira, "issueKey");
  try {
    getIssue(issueKey);
  } catch (error) {
    const message = error instanceof JiraLookupError ? error.message : "Jira issue lookup failed.";
    throw new Error(`Investigation jira.issueKey is not a seeded issue: ${message}`);
  }
  if (jira["mcpServer"] !== JIRA_MCP_SERVER_NAME || jira["tool"] !== JIRA_MCP_TOOL_NAME) {
    throw new Error("Investigation jira MCP reference is invalid.");
  }
  const findings = parseInvestigationFinding(
    JSON.stringify(value["findings"]),
    expectedId,
  ) as InvestigationFinding;
  if (findings.jiraIssueKey !== issueKey) {
    throw new Error(
      `Investigation findings name ${findings.jiraIssueKey}, but the report records ${issueKey}.`,
    );
  }

  return {
    incidentId,
    investigatedAt: requiredString(value, "investigatedAt"),
    runId: requiredString(value, "runId"),
    agentId: requiredString(value, "agentId"),
    model: INVESTIGATION_MODEL_ID,
    allowedTools: INVESTIGATION_TOOLS,
    jira: {
      issueKey,
      mcpServer: JIRA_MCP_SERVER_NAME,
      tool: JIRA_MCP_TOOL_NAME,
    },
    status: "investigation_complete",
    remediation: "not_performed",
    findings,
  };
}

function requiredRecord(record: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = record[key];
  if (!isRecord(value)) {
    throw new Error(`${key} must be an object.`);
  }
  return value;
}

function requiredString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${key} must be a non-empty string.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
