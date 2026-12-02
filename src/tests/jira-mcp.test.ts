import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { describe, expect, it } from "vitest";
import {
  INTERVIEW_ISSUE_KEY,
  KAN_1,
  KAN_2,
  REHEARSAL_ISSUE_KEY,
  SEEDED_JIRA_ISSUES,
} from "../sentinel/jira/fixture.js";
import { getIssue, JiraLookupError, listOpenIssues } from "../sentinel/jira/lookup.js";
import {
  JIRA_MCP_SERVER_NAME,
  JIRA_MCP_TOOL_NAME,
  investigationMcpServers,
  jiraMcpServerConfig,
} from "../sentinel/jira/mcp-config.js";
import { createJiraMcpServer } from "../sentinel/jira/mcp-server.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));

describe("simulated Jira lookup", () => {
  it("returns the two incident occurrences from the local fixture", () => {
    expect(getIssue("kan-1")).toEqual(KAN_1);
    expect(getIssue(REHEARSAL_ISSUE_KEY).title).toContain("Duplicate inventory reservations");
    expect(getIssue(REHEARSAL_ISSUE_KEY)).toMatchObject({
      project: "KAN",
      status: "To Do",
      priority: "Critical",
      assignee: "Payments Engineering",
    });
    expect(KAN_1.description).toContain("NS-18421");
    expect(KAN_1.description).not.toContain("processedDeliveryIds");
    expect(getIssue(INTERVIEW_ISSUE_KEY)).toEqual(KAN_2);
    expect(KAN_2.description).toContain("AT-22018");
    expect(KAN_2.description).not.toContain(KAN_1.description);
    expect(KAN_1.acceptanceCriteria).toEqual(KAN_2.acceptanceCriteria);
  });

  it("rejects invalid keys and unknown tickets", () => {
    expect(() => getIssue("not-a-key")).toThrow(JiraLookupError);
    expect(() => getIssue("PAY-9999")).toThrow(/Unknown Jira issue/);
  });

  it("lists the open queue with the critical incident first", () => {
    const issues = listOpenIssues();
    expect(issues.map((issue) => issue.key)).toEqual([
      "KAN-2",
      "KAN-1",
      "KAN-19",
      "KAN-11",
      "KAN-5",
      "KAN-4",
      "KAN-3",
      "KAN-16",
      "KAN-13",
      "KAN-12",
      "KAN-8",
      "KAN-6",
      "KAN-20",
      "KAN-17",
      "KAN-15",
      "KAN-9",
    ]);
    expect(issues[0]).toMatchObject({
      key: "KAN-2",
      priority: "Critical",
      status: "To Do",
    });
    expect(issues.map((issue) => issue.status)).not.toContain("Done");
    for (const doneKey of ["KAN-7", "KAN-10", "KAN-14", "KAN-18"]) {
      expect(issues.map((issue) => issue.key)).not.toContain(doneKey);
    }
    expect(SEEDED_JIRA_ISSUES).toHaveLength(20);
  });

  it("matches the checked-in Jira seed manifest", () => {
    const manifest = JSON.parse(
      readFileSync(path.join(repoRoot, "docs", "jira-seed-manifest.json"), "utf8"),
    ) as {
      rehearsalIssue: string;
      interviewIssue: string;
      projectKey: string;
      issues: { key: string; title: string; status: string; priority: string }[];
    };
    expect(manifest.projectKey).toBe("KAN");
    expect(manifest.rehearsalIssue).toBe(REHEARSAL_ISSUE_KEY);
    expect(manifest.interviewIssue).toBe(INTERVIEW_ISSUE_KEY);
    expect(manifest.issues.map((issue) => issue.key)).toEqual(
      SEEDED_JIRA_ISSUES.map((issue) => issue.key),
    );
    for (const entry of manifest.issues) {
      expect(getIssue(entry.key)).toMatchObject(entry);
    }
  });
});

describe("Jira MCP configuration", () => {
  it("exposes only the local read-only Jira server", () => {
    const servers = investigationMcpServers(repoRoot);
    const config = servers[JIRA_MCP_SERVER_NAME];
    expect(Object.keys(servers)).toEqual([JIRA_MCP_SERVER_NAME]);
    expect(config).toEqual(jiraMcpServerConfig(repoRoot));
    expect(config).toMatchObject({
      type: "stdio",
      cwd: repoRoot,
    });
    if (config === undefined || !("command" in config)) {
      throw new Error("expected stdio config");
    }
    expect(config.command).toContain(`${path.sep}tsx`);
    expect(config.args?.[0]).toContain(`${path.sep}mcp-server.ts`);
    expect(JIRA_MCP_TOOL_NAME).toBe("get_issue");
  });

  it("registers the read-only Jira MCP server", () => {
    const server = createJiraMcpServer();
    // The high-level McpServer stores tools privately; exercise lookup instead of
    // connecting a transport in this unit test, and prove the server factory works.
    expect(server).toBeTruthy();
    expect(getIssue("KAN-2").key).toBe("KAN-2");
  });
});

describe("Jira MCP stdio get_issue", () => {
  it("returns KAN-2 through the local MCP server", async () => {
    const config = jiraMcpServerConfig(repoRoot);
    if (!("command" in config)) {
      throw new Error("expected stdio config");
    }
    const transport = new StdioClientTransport({
      command: config.command,
      args: config.args ?? [],
      cwd: config.cwd ?? repoRoot,
      env: process.env as Record<string, string>,
    });
    const client = new Client({ name: "nirbhaya-jira-test", version: "1.0.0" });
    try {
      await client.connect(transport);
      const listed = await client.listTools();
      expect(listed.tools.map((tool) => tool.name)).toEqual([
        "list_open_issues",
        "get_issue",
      ]);
      const queue = await client.callTool({
        name: "list_open_issues",
        arguments: {},
      });
      expect(queue.isError).toBeFalsy();
      const queueText = (queue.content as { type: string; text?: string }[])
        .map((block) => block.text ?? "")
        .join("");
      expect((JSON.parse(queueText) as { key: string }[])[0]?.key).toBe("KAN-2");

      const result = await client.callTool({
        name: "get_issue",
        arguments: { issueKey: "KAN-2" },
      });
      expect(result.isError).toBeFalsy();
      const text = (result.content as { type: string; text?: string }[])
        .map((block) => block.text ?? "")
        .join("");
      const issue = JSON.parse(text) as { key: string; title: string };
      expect(issue.key).toBe("KAN-2");
      expect(issue.title).toBe(KAN_2.title);

      const missing = await client.callTool({
        name: "get_issue",
        arguments: { issueKey: "PAY-9999" },
      });
      expect(missing.isError).toBe(true);
    } finally {
      await client.close();
    }
  }, 20_000);
});
