import type { AgentOptions, McpServerConfig } from "@cursor/sdk";
import { INVESTIGATION_MODEL_ID, assertReadOnlyTools } from "./read-only.js";

export interface CursorInvestigationOptions {
  readonly apiKey: string;
  readonly cwd: string;
  readonly modelId: typeof INVESTIGATION_MODEL_ID;
  readonly tools: readonly string[];
  readonly mcpServers: Record<string, McpServerConfig>;
}

/** Options for a local @cursor/sdk 1.5.2 agent with the Jira MCP server. */
export function cursorAgentOptions(options: CursorInvestigationOptions): AgentOptions {
  assertReadOnlyTools(options.tools);
  if (!options.tools.includes("mcp")) {
    throw new Error('Investigation tools must include "mcp" for the Jira server.');
  }
  if (Object.keys(options.mcpServers).length === 0) {
    throw new Error("Investigation requires at least one MCP server.");
  }
  return {
    name: "Nirbhaya Sentinel investigation",
    model: { id: options.modelId },
    apiKey: options.apiKey,
    local: {
      cwd: options.cwd,
      settingSources: [],
    },
    tools: [...options.tools],
    mcpServers: options.mcpServers,
  };
}
