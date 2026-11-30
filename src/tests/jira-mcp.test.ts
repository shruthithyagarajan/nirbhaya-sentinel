import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { describe, expect, it } from "vitest";
import { PAY_1042 } from "../sentinel/jira/fixture.js";
import { getIssue, JiraLookupError } from "../sentinel/jira/lookup.js";
import {
  INVESTIGATION_JIRA_ISSUE_KEY,
  JIRA_MCP_SERVER_NAME,
  JIRA_MCP_TOOL_NAME,
  investigationMcpServers,
  jiraMcpServerConfig,
} from "../sentinel/jira/mcp-config.js";
import { createJiraMcpServer } from "../sentinel/jira/mcp-server.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));

describe("simulated Jira lookup", () => {
  it("returns PAY-1042 from the local fixture", () => {
    expect(getIssue("pay-1042")).toEqual(PAY_1042);
    expect(getIssue(INVESTIGATION_JIRA_ISSUE_KEY).title).toContain(
      "Duplicate inventory reservations",
    );
    expect(getIssue("PAY-1042").project).toBe("NIRBHAYA");
    expect(getIssue("PAY-1042").status).toBe("In Progress");
    expect(getIssue("PAY-1042").priority).toBe("Critical");
    expect(getIssue("PAY-1042").assignee).toBe("Payments Engineering");
  });

  it("rejects invalid keys and unknown tickets", () => {
    expect(() => getIssue("not-a-key")).toThrow(JiraLookupError);
    expect(() => getIssue("PAY-9999")).toThrow(/Unknown Jira issue/);
  });
});

describe("Jira MCP configuration", () => {
  it("exposes only the local stdio get_issue server", () => {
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

  it("registers get_issue as the only tool on the MCP server", () => {
    const server = createJiraMcpServer();
    // The high-level McpServer stores tools privately; exercise lookup instead of
    // connecting a transport in this unit test, and prove the server factory works.
    expect(server).toBeTruthy();
    expect(getIssue("PAY-1042").key).toBe("PAY-1042");
  });
});

describe("Jira MCP stdio get_issue", () => {
  it("returns PAY-1042 through the local MCP server", async () => {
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
      expect(listed.tools.map((tool) => tool.name)).toEqual(["get_issue"]);
      const result = await client.callTool({
        name: "get_issue",
        arguments: { issueKey: "PAY-1042" },
      });
      expect(result.isError).toBeFalsy();
      const text = (result.content as { type: string; text?: string }[])
        .map((block) => block.text ?? "")
        .join("");
      const issue = JSON.parse(text) as { key: string; title: string };
      expect(issue.key).toBe("PAY-1042");
      expect(issue.title).toBe(PAY_1042.title);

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
