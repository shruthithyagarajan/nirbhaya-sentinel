import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { getIssue, JiraLookupError, listOpenIssues } from "./lookup.js";

/**
 * Local stdio MCP server for simulated Nirbhaya Jira. Exposes get_issue only.
 * Logs go to stderr so stdout stays the protocol channel.
 */
export function createJiraMcpServer(): McpServer {
  const server = new McpServer({
    name: "nirbhaya-jira",
    version: "1.0.0",
  });

  server.registerTool(
    "list_open_issues",
    {
      title: "List open Jira issues",
      description:
        "List simulated open Nirbhaya Jira issues in priority order. Read-only. " +
        "Use this to triage the current engineering queue before selecting an issue.",
      inputSchema: {},
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => {
      const issues = listOpenIssues();
      return {
        content: [{ type: "text", text: JSON.stringify(issues, null, 2) }],
        structuredContent: { issues },
      };
    },
  );

  server.registerTool(
    "get_issue",
    {
      title: "Get Jira issue",
      description:
        "Retrieve a simulated Nirbhaya Jira issue by key. Read-only. " +
        "Does not create, update, delete, transition, or comment on issues.",
      inputSchema: {
        issueKey: z
          .string()
          .describe("Jira issue key, for example KAN-1 or KAN-2"),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ issueKey }) => {
      try {
        const issue = getIssue(issueKey);
        return {
          content: [{ type: "text", text: JSON.stringify(issue, null, 2) }],
          structuredContent: { ...issue },
        };
      } catch (error) {
        const message =
          error instanceof JiraLookupError
            ? error.message
            : "Jira lookup failed.";
        return {
          content: [{ type: "text", text: message }],
          isError: true,
        };
      }
    },
  );

  return server;
}

async function main(): Promise<void> {
  const server = createJiraMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("nirbhaya-jira MCP server running on stdio");
}

const entry = process.argv[1];
if (entry !== undefined && path.resolve(entry) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "MCP server failed.");
    process.exitCode = 1;
  });
}
