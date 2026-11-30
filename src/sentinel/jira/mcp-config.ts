import path from "node:path";
import type { McpServerConfig } from "@cursor/sdk";
import { JIRA_ISSUE_KEY } from "./fixture.js";

export const JIRA_MCP_SERVER_NAME = "nirbhaya-jira" as const;
export const JIRA_MCP_TOOL_NAME = "get_issue" as const;

/** Issue the investigation agent must retrieve through MCP. */
export const INVESTIGATION_JIRA_ISSUE_KEY = JIRA_ISSUE_KEY;

/**
 * Local stdio MCP config for AgentOptions.mcpServers.
 * The Cursor SDK starts this process; Sentinel does not talk to a remote Jira.
 */
export function jiraMcpServerConfig(repoRoot: string): McpServerConfig {
  const root = path.resolve(repoRoot);
  return {
    type: "stdio",
    command: path.join(root, "node_modules", ".bin", "tsx"),
    args: [path.join(root, "src", "sentinel", "jira", "mcp-server.ts")],
    cwd: root,
  };
}

export function investigationMcpServers(
  repoRoot: string,
): Record<string, McpServerConfig> {
  return {
    [JIRA_MCP_SERVER_NAME]: jiraMcpServerConfig(repoRoot),
  };
}
