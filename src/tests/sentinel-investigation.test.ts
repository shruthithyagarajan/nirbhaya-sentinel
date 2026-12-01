import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CursorAgentError } from "@cursor/sdk";
import { describe, expect, it } from "vitest";
import { cursorAgentOptions } from "../sentinel/agent/cursor-agent-options.js";
import { parseInvestigationFinding } from "../sentinel/agent/finding.js";
import { toInvestigationFailure } from "../sentinel/agent/failures.js";
import {
  InvestigationError,
  investigateIncident,
  type InvestigationSession,
  type InvestigationSessionOptions,
} from "../sentinel/agent/investigate.js";
import { investigationPrompt } from "../sentinel/agent/prompt.js";
import { INVESTIGATION_TOOLS } from "../sentinel/agent/read-only.js";
import { INTERVIEW_INCIDENT } from "../sentinel/jira/fixture.js";
import {
  INVESTIGATION_JIRA_ISSUE_KEY,
  JIRA_MCP_SERVER_NAME,
  investigationMcpServers,
} from "../sentinel/jira/mcp-config.js";
import type { IncidentReport } from "../sentinel/report/incident-report.js";
import { loadIncidentReport } from "../sentinel/report/load-incident.js";
import { hashIncidentConclusion } from "../sentinel/remediation/proposal.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const incidentId = "inc_976a400f-4b58-42eb-8753-2fde54a42f21";

function sampleIncident(): IncidentReport {
  const report: IncidentReport = {
    incidentId,
    detectedAt: "2026-11-30T17:00:50.848Z",
    status: "detected",
    severity: "high",
    summary: "One payment event produced 2 inventory reservations for each of 3 orders.",
    affectedBrands: ["studio", "adorn", "atelier"],
    affectedOrders: [
      { orderId: "ord_adorn", brand: "adorn", eventId: "evt_adorn" },
      { orderId: "ord_atelier", brand: "atelier", eventId: "evt_atelier" },
      { orderId: "ord_studio", brand: "studio", eventId: "evt_studio" },
    ],
    observedInventoryChanges: [
      {
        orderId: "ord_atelier",
        brand: "atelier",
        sku: "atelier-tote",
        eventId: "evt_atelier",
        paymentId: "pay_atelier",
        deliveryIds: ["del_atelier_1", "del_atelier_2"],
        orderedUnits: 1,
        onHand: 10,
        availableBefore: 10,
        availableAfter: 8,
        reservedBefore: 0,
        reservedAfter: 2,
        reservationCount: 2,
        reservationIds: ["rsv_1", "rsv_2"],
        reservedUnits: 2,
      },
    ],
    expected: {
      statement: "One payment event must produce at most one inventory reservation per order.",
      maxReservationsPerOrderEvent: 1,
    },
    actual: {
      statement: "Each redelivered payment event created 2 reservations.",
      reservationsPerOrderEvent: 2,
    },
    conclusionHash: "",
    repoStateHash: "b".repeat(64),
    repoStateFiles: ["src/commerce/handlers/payment-confirmed.ts"],
  };
  return { ...report, conclusionHash: hashIncidentConclusion(report) };
}

function findingJson(
  id = incidentId,
  jiraIssueKey = INVESTIGATION_JIRA_ISSUE_KEY,
): string {
  return JSON.stringify({
    incidentId: id,
    jiraIssueKey,
    jiraTitle: INTERVIEW_INCIDENT.title,
    jiraContext: {
      project: INTERVIEW_INCIDENT.project,
      status: INTERVIEW_INCIDENT.status,
      priority: INTERVIEW_INCIDENT.priority,
      assignee: INTERVIEW_INCIDENT.assignee,
      description: INTERVIEW_INCIDENT.description,
      initialObservations: INTERVIEW_INCIDENT.initialObservations,
      acceptanceCriteria: INTERVIEW_INCIDENT.acceptanceCriteria,
    },
    jiraFacts: [
      "Payment provider reports successful payment.",
      "Some orders show multiple inventory reservations.",
    ],
    codeConclusions: [
      "The payment handler records deliveryId rather than eventId.",
    ],
    rootCause: "Payment redelivery is applied again.",
    explanation: "The handler records the delivery attempt rather than the business event.",
    evidence: [
      {
        path: "src/commerce/handlers/payment-confirmed.ts",
        lines: "27-36",
        note: "The processed set is consulted before stock moves.",
      },
    ],
    affectedComponents: ["processPaymentConfirmed"],
    businessImpact: "Each brand reserves a second unit for a one-unit order.",
    recommendedFix: "Record the business event id and return the original reservation on repeat.",
    proposedVerificationTests: [
      "reserves inventory once when the same eventId is redelivered",
    ],
    confidence: "high",
    limitations: "The repository was not modified, remediation was not performed, and tests were not executed.",
  });
}

function finishedSession(text: string): InvestigationSession {
  return {
    agentId: "agent-test",
    async send() {
      return {
        id: "run-test",
        async *stream() {
          yield { type: "tool" as const, text: "get_issue completed" };
          yield { type: "tool" as const, text: "read running" };
          yield { type: "assistant" as const, text: "inspecting handler" };
        },
        async wait() {
          return { status: "finished" as const, result: text };
        },
      };
    },
    async dispose() {},
  };
}

describe("incident report loading", () => {
  it("loads a structurally valid report and rejects a mismatched id", () => {
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-incident-"));
    const incident = sampleIncident();
    writeFileSync(path.join(reportsDir, `${incidentId}.json`), `${JSON.stringify(incident)}\n`);

    expect(loadIncidentReport(reportsDir, incidentId)).toMatchObject({
      incidentId,
      summary: incident.summary,
      affectedBrands: ["studio", "adorn", "atelier"],
    });
    writeFileSync(
      path.join(reportsDir, `${incidentId}.json`),
      JSON.stringify({ ...incident, summary: "tampered summary" }),
    );
    expect(() => loadIncidentReport(reportsDir, incidentId)).toThrow(/conclusion hash/);
    expect(() => loadIncidentReport(reportsDir, "inc_" + "c".repeat(16))).toThrow(/not found/);
    writeFileSync(path.join(reportsDir, `${"inc_" + "d".repeat(16)}.json`), "{}\n");
    expect(() => loadIncidentReport(reportsDir, "inc_" + "d".repeat(16))).toThrow(/incidentId/);
    writeFileSync(
      path.join(reportsDir, `${incidentId}.json`),
      JSON.stringify({ ...incident, incidentId: "inc_" + "e".repeat(16) }),
    );
    expect(() => loadIncidentReport(reportsDir, incidentId)).toThrow(/does not match/);
  });
});

describe("investigation findings", () => {
  it("accepts a finding with separated Jira facts and code conclusions", () => {
    const finding = parseInvestigationFinding(`Notes\n\`\`\`json\n${findingJson()}\n\`\`\``, incidentId);
    expect(finding).toMatchObject({
      incidentId,
      jiraIssueKey: "KAN-2",
      jiraTitle: INTERVIEW_INCIDENT.title,
      confidence: "high",
    });
    expect(finding.jiraContext.status).toBe("To Do");
    expect(finding.jiraFacts[0]).toContain("Payment provider");
    expect(finding.codeConclusions[0]).toContain("deliveryId");
    expect(() => parseInvestigationFinding("no json here", incidentId)).toThrow(/JSON object/);
  });

  it("requires the Jira MCP ticket before naming a root cause", () => {
    const prompt = investigationPrompt(sampleIncident(), INVESTIGATION_JIRA_ISSUE_KEY);
    expect(prompt).toContain(incidentId);
    expect(prompt).toContain("KAN-2");
    expect(prompt).toContain("get_issue");
    expect(prompt).toContain(JIRA_MCP_SERVER_NAME);
    expect(prompt).toContain("jiraFacts");
    expect(prompt).toContain("codeConclusions");
    expect(prompt).toContain("eventId");
    expect(prompt).toContain("deliveryId");
    expect(prompt).not.toContain("processedDeliveryIds");
  });
});

describe("read-only investigation with Jira MCP", () => {
  it("binds each investigation to the explicitly selected Jira occurrence", async () => {
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-issue-key-"));
    const selectedIssue = "KAN-1";
    const investigation = await investigateIncident({
      report: sampleIncident(),
      jiraIssueKey: selectedIssue,
      reportsDir,
      repoRoot,
      apiKey: "cursor_test",
      investigatedAt: new Date("2026-12-01T18:00:00.000Z"),
      onProgress: () => {},
      createSession: async () =>
        finishedSession(findingJson(incidentId, selectedIssue)),
    });

    expect(investigation.report.jira.issueKey).toBe(selectedIssue);
    expect(investigation.report.findings.jiraIssueKey).toBe(selectedIssue);
  });

  it("offers read tools plus the mcp capability and the Jira server", async () => {
    let seen: InvestigationSessionOptions | undefined;
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-tools-"));
    const incident = sampleIncident();

    const investigation = await investigateIncident({
      report: incident,
      jiraIssueKey: INVESTIGATION_JIRA_ISSUE_KEY,
      reportsDir,
      repoRoot,
      apiKey: "cursor_test",
      investigatedAt: new Date("2026-11-30T18:00:00.000Z"),
      onProgress: () => {},
      createSession: async (options) => {
        seen = options;
        return finishedSession(findingJson());
      },
    });

    expect(seen?.tools).toEqual(["read", "grep", "glob", "ls", "mcp"]);
    expect(seen?.modelId).toBe("composer-2.5");
    expect(Object.keys(seen?.mcpServers ?? {})).toEqual([JIRA_MCP_SERVER_NAME]);
    const sdkOptions = cursorAgentOptions({
      apiKey: "cursor_test",
      cwd: repoRoot,
      modelId: "composer-2.5",
      tools: INVESTIGATION_TOOLS,
      mcpServers: investigationMcpServers(repoRoot),
    });
    expect(sdkOptions.tools).toEqual(["read", "grep", "glob", "ls", "mcp"]);
    expect(sdkOptions.mcpServers).toEqual(investigationMcpServers(repoRoot));
    expect(sdkOptions.cloud).toBeUndefined();
    expect(() =>
      cursorAgentOptions({
        apiKey: "cursor_test",
        cwd: repoRoot,
        modelId: "composer-2.5",
        tools: ["read", "grep", "glob", "ls"],
        mcpServers: investigationMcpServers(repoRoot),
      }),
    ).toThrow(/exactly/);
    expect(() =>
      cursorAgentOptions({
        apiKey: "cursor_test",
        cwd: repoRoot,
        modelId: "composer-2.5",
        tools: INVESTIGATION_TOOLS,
        mcpServers: {},
      }),
    ).toThrow(/MCP server/);
    expect(investigation.report.allowedTools).toEqual(["read", "grep", "glob", "ls", "mcp"]);
    expect(investigation.report.jira).toEqual({
      issueKey: "KAN-2",
      mcpServer: JIRA_MCP_SERVER_NAME,
      tool: "get_issue",
    });
    expect(investigation.report.findings.jiraIssueKey).toBe("KAN-2");
  });

  it("persists Jira context beside the unchanged incident report", async () => {
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-write-"));
    const incident = sampleIncident();
    const incidentPath = path.join(reportsDir, `${incidentId}.json`);
    writeFileSync(incidentPath, `${JSON.stringify(incident, null, 2)}\n`);
    const before = readFileSync(incidentPath);

    const progress: string[] = [];
    const first = await investigateIncident({
      report: incident,
      jiraIssueKey: INVESTIGATION_JIRA_ISSUE_KEY,
      reportsDir,
      repoRoot,
      apiKey: "cursor_test",
      investigatedAt: new Date("2026-11-30T18:00:00.000Z"),
      onProgress: (line) => progress.push(line),
      createSession: async () => finishedSession(findingJson()),
    });
    const stored = JSON.parse(readFileSync(first.path, "utf8")) as {
      findings: { jiraTitle: string; jiraFacts: string[] };
      jira: { issueKey: string };
    };

    expect(first.path).toBe(path.join(reportsDir, `${incidentId}.investigation.json`));
    expect(readFileSync(incidentPath)).toEqual(before);
    expect(readdirSync(reportsDir).sort()).toEqual([
      `${incidentId}.investigation.json`,
      `${incidentId}.json`,
    ]);
    expect(stored.jira.issueKey).toBe("KAN-2");
    expect(stored.findings.jiraTitle).toBe(INTERVIEW_INCIDENT.title);
    expect(stored.findings.jiraFacts.length).toBeGreaterThan(0);
    expect(progress.some((line) => line.includes("get_issue"))).toBe(true);
  });

  it("writes nothing when the SDK or MCP session cannot finish", async () => {
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-fail-"));
    const incident = sampleIncident();
    const incidentPath = path.join(reportsDir, `${incidentId}.json`);
    writeFileSync(incidentPath, `${JSON.stringify(incident)}\n`);
    const input = {
      report: incident,
      jiraIssueKey: INVESTIGATION_JIRA_ISSUE_KEY,
      reportsDir,
      repoRoot,
      apiKey: "cursor_test",
      investigatedAt: new Date("2026-11-30T18:00:00.000Z"),
      onProgress: () => {},
    };

    await expect(
      investigateIncident({
        ...input,
        createSession: async () => {
          throw new CursorAgentError("invalid api key");
        },
      }),
    ).rejects.toBeInstanceOf(CursorAgentError);

    await expect(
      investigateIncident({
        ...input,
        createSession: async () => {
          throw new Error("MCP server nirbhaya-jira failed to start");
        },
      }),
    ).rejects.toThrow(/MCP\/SDK/);

    await expect(
      investigateIncident({
        ...input,
        createSession: async () => ({
          agentId: "agent-test",
          async send() {
            return {
              id: "run-failed",
              async *stream() {},
              async wait() {
                return { status: "error" as const };
              },
            };
          },
          async dispose() {},
        }),
      }),
    ).rejects.toMatchObject({ exitCode: 2 });

    await expect(
      investigateIncident({
        ...input,
        createSession: async () => finishedSession("the handler looks wrong"),
      }),
    ).rejects.toBeInstanceOf(InvestigationError);

    expect(readdirSync(reportsDir)).toEqual([`${incidentId}.json`]);
    expect(toInvestigationFailure(new CursorAgentError("invalid api key")).exitCode).toBe(1);
    expect(toInvestigationFailure(new InvestigationError("run failed", 2)).exitCode).toBe(2);
  });

  it("does not start a session without an API key", async () => {
    let called = false;
    await expect(
      investigateIncident({
        report: sampleIncident(),
        jiraIssueKey: INVESTIGATION_JIRA_ISSUE_KEY,
        reportsDir: tmpdir(),
        repoRoot,
        apiKey: "  ",
        investigatedAt: new Date(),
        onProgress: () => {},
        createSession: async () => {
          called = true;
          return finishedSession(findingJson());
        },
      }),
    ).rejects.toThrow(/CURSOR_API_KEY/);
    expect(called).toBe(false);
  });
});
