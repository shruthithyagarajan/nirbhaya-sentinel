import { closeSync, fsyncSync, mkdirSync, openSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { InvestigationFinding } from "../agent/finding.js";
import { INVESTIGATION_MODEL_ID, INVESTIGATION_TOOLS } from "../agent/read-only.js";
import {
  INVESTIGATION_JIRA_ISSUE_KEY,
  JIRA_MCP_SERVER_NAME,
  JIRA_MCP_TOOL_NAME,
} from "../jira/mcp-config.js";

export interface InvestigationJiraReference {
  readonly issueKey: typeof INVESTIGATION_JIRA_ISSUE_KEY;
  readonly mcpServer: typeof JIRA_MCP_SERVER_NAME;
  readonly tool: typeof JIRA_MCP_TOOL_NAME;
}

export interface InvestigationReport {
  readonly incidentId: string;
  readonly investigatedAt: string;
  readonly runId: string;
  readonly agentId: string;
  readonly model: typeof INVESTIGATION_MODEL_ID;
  readonly allowedTools: typeof INVESTIGATION_TOOLS;
  readonly jira: InvestigationJiraReference;
  readonly status: "investigation_complete";
  readonly remediation: "not_performed";
  readonly findings: InvestigationFinding;
}

/** Writes `<incidentId>.investigation.json` without replacing the incident report. */
export function writeInvestigationReport(
  reportsDir: string,
  report: InvestigationReport,
): string {
  mkdirSync(reportsDir, { recursive: true });
  const target = path.join(reportsDir, `${report.incidentId}.investigation.json`);
  const temporary = `${target}.tmp`;
  const payload = `${JSON.stringify(report, null, 2)}\n`;
  const fd = openSync(temporary, "w");
  try {
    writeFileSync(fd, payload);
    fsyncSync(fd);
  } catch (error) {
    closeSync(fd);
    rmSync(temporary, { force: true });
    throw error;
  }
  closeSync(fd);
  try {
    renameSync(temporary, target);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
  return target;
}
