/** Model id accepted by AgentOptions.model on @cursor/sdk 1.5.2. */
export const INVESTIGATION_MODEL_ID = "composer-2.5" as const;

/**
 * Built-in tools for the investigation agent.
 * "mcp" is the Cursor SDK capability group that exposes tools from mcpServers.
 * Without it, a configured MCP server is not offered to the model.
 * Order is part of the allowlist: a longer or reordered list is rejected.
 */
export const INVESTIGATION_TOOLS = ["read", "grep", "glob", "ls", "mcp"] as const;

export type InvestigationTool = (typeof INVESTIGATION_TOOLS)[number];

export function assertReadOnlyTools(
  tools: readonly string[],
): asserts tools is readonly InvestigationTool[] {
  const allowed = INVESTIGATION_TOOLS.join(", ");
  if (
    tools.length !== INVESTIGATION_TOOLS.length ||
    tools.some((tool, index) => tool !== INVESTIGATION_TOOLS[index])
  ) {
    throw new Error(`Investigation tools must be exactly: ${allowed}.`);
  }
}
