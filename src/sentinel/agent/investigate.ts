import { CursorAgentError, type McpServerConfig } from "@cursor/sdk";
import type { IncidentReport } from "../report/incident-report.js";
import { writeInvestigationReport, type InvestigationReport } from "../report/investigation-report.js";
import { getIssue, JiraLookupError } from "../jira/lookup.js";
import {
  JIRA_MCP_SERVER_NAME,
  JIRA_MCP_TOOL_NAME,
  investigationMcpServers,
} from "../jira/mcp-config.js";
import { FindingParseError, parseInvestigationFinding } from "./finding.js";
import { investigationPrompt } from "./prompt.js";
import {
  INVESTIGATION_MODEL_ID,
  INVESTIGATION_TOOLS,
  type InvestigationTool,
} from "./read-only.js";

export interface InvestigationEvent {
  readonly type: "assistant" | "tool";
  readonly text: string;
}

export interface InvestigationRunHandle {
  readonly id: string;
  stream(): AsyncIterable<InvestigationEvent>;
  wait(): Promise<{
    readonly status: "finished" | "error" | "cancelled";
    readonly result?: string;
  }>;
}

export interface InvestigationSession {
  readonly agentId: string;
  send(prompt: string): Promise<InvestigationRunHandle>;
  dispose(): Promise<void>;
}

export interface InvestigationSessionOptions {
  readonly apiKey: string;
  readonly cwd: string;
  readonly modelId: typeof INVESTIGATION_MODEL_ID;
  readonly tools: readonly InvestigationTool[];
  readonly mcpServers: Record<string, McpServerConfig>;
}

export type InvestigationSessionFactory = (
  options: InvestigationSessionOptions,
) => Promise<InvestigationSession>;

export class InvestigationError extends Error {
  readonly exitCode: 1 | 2;

  constructor(message: string, exitCode: 1 | 2) {
    super(message);
    this.name = "InvestigationError";
    this.exitCode = exitCode;
  }
}

export async function investigateIncident(input: {
  readonly report: IncidentReport;
  readonly reportsDir: string;
  readonly repoRoot: string;
  readonly apiKey: string | undefined;
  readonly jiraIssueKey: string;
  readonly investigatedAt: Date;
  readonly createSession: InvestigationSessionFactory;
  readonly onProgress: (line: string) => void;
}): Promise<{ readonly report: InvestigationReport; readonly path: string }> {
  const apiKey = input.apiKey?.trim() ?? "";
  if (apiKey.length === 0) {
    throw new InvestigationError(
      "CURSOR_API_KEY is not set. The investigation was not started.",
      1,
    );
  }
  let jiraIssueKey: string;
  try {
    jiraIssueKey = getIssue(input.jiraIssueKey).key;
  } catch (error) {
    const message = error instanceof JiraLookupError ? error.message : "Jira issue lookup failed.";
    throw new InvestigationError(`${message} The investigation was not started.`, 1);
  }

  const sessionOptions: InvestigationSessionOptions = {
    apiKey,
    cwd: input.repoRoot,
    modelId: INVESTIGATION_MODEL_ID,
    tools: INVESTIGATION_TOOLS,
    mcpServers: investigationMcpServers(input.repoRoot),
  };
  let session: InvestigationSession;
  try {
    session = await input.createSession(sessionOptions);
  } catch (error) {
    if (error instanceof InvestigationError || error instanceof CursorAgentError) {
      throw error;
    }
    const detail = error instanceof Error ? error.message : "unknown MCP or SDK error";
    throw new InvestigationError(
      `Cursor investigation session could not start (MCP/SDK): ${detail}`,
      1,
    );
  }

  try {
    const run = await session.send(investigationPrompt(input.report, jiraIssueKey));
    input.onProgress(`run ${run.id}`);
    let assistantText = "";
    for await (const event of run.stream()) {
      if (event.type === "assistant") {
        assistantText += event.text;
        input.onProgress(event.text);
      } else {
        input.onProgress(`tool ${event.text}`);
      }
    }
    const result = await run.wait();
    if (result.status !== "finished") {
      throw new InvestigationError(
        `Cursor SDK run ${run.id} ended with status ${result.status}. No investigation report was written.`,
        2,
      );
    }
    const text = result.result?.trim() || assistantText.trim();
    let findings;
    try {
      findings = parseInvestigationFinding(text, input.report.incidentId);
    } catch (error) {
      const message =
        error instanceof FindingParseError
          ? error.message
          : "The investigation result could not be read.";
      throw new InvestigationError(`${message} No investigation report was written.`, 1);
    }
    if (findings.jiraIssueKey !== jiraIssueKey) {
      throw new InvestigationError(
        `Investigation named Jira issue ${findings.jiraIssueKey}, expected ${jiraIssueKey}.`,
        1,
      );
    }
    const investigation: InvestigationReport = {
      incidentId: input.report.incidentId,
      investigatedAt: input.investigatedAt.toISOString(),
      runId: run.id,
      agentId: session.agentId,
      model: INVESTIGATION_MODEL_ID,
      allowedTools: INVESTIGATION_TOOLS,
      jira: {
        issueKey: jiraIssueKey,
        mcpServer: JIRA_MCP_SERVER_NAME,
        tool: JIRA_MCP_TOOL_NAME,
      },
      status: "investigation_complete",
      remediation: "not_performed",
      findings,
    };
    const written = writeInvestigationReport(input.reportsDir, investigation);
    return { report: investigation, path: written };
  } finally {
    await session.dispose();
  }
}
