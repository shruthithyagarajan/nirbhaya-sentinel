/** Built-in tools for the remediation agent. No shell, delete, task, or mcp. */
export const REMEDIATION_TOOLS = ["read", "grep", "glob", "ls", "edit"] as const;

export type RemediationTool = (typeof REMEDIATION_TOOLS)[number];

export const REMEDIATION_MODEL_ID = "composer-2.5" as const;

export function assertRemediationTools(
  tools: readonly string[],
): asserts tools is readonly RemediationTool[] {
  const allowed = REMEDIATION_TOOLS.join(", ");
  if (
    tools.length !== REMEDIATION_TOOLS.length ||
    tools.some((tool, index) => tool !== REMEDIATION_TOOLS[index])
  ) {
    throw new Error(`Remediation tools must be exactly: ${allowed}.`);
  }
  if (tools.includes("shell") || tools.includes("mcp") || tools.includes("delete") || tools.includes("task")) {
    throw new Error("Remediation tools must not include shell, mcp, delete, or task.");
  }
}
