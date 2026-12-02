import path from "node:path";
import type { McpServerConfig } from "@cursor/sdk";

export const JIRA_MCP_SERVER_NAME = "nirbhaya-jira" as const;
export const JIRA_MCP_TOOL_NAME = "get_issue" as const;

/**
 * Local stdio MCP config for AgentOptions.mcpServers.
 * The Cursor SDK starts this process; Sentinel does not talk to a remote Jira.
 * The issue key is chosen per investigation, not compiled into this config.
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
