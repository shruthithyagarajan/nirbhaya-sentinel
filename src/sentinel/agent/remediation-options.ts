import type { AgentOptions } from "@cursor/sdk";
import {
  assertRemediationTools,
  REMEDIATION_MODEL_ID,
} from "./remediation-tools.js";

export interface CursorRemediationOptions {
  readonly apiKey: string;
  readonly cwd: string;
  readonly modelId: typeof REMEDIATION_MODEL_ID;
  readonly tools: readonly string[];
}

/** Local remediation agent options. No MCP servers. cwd must be the temp workspace. */
export function cursorRemediationOptions(options: CursorRemediationOptions): AgentOptions {
  assertRemediationTools(options.tools);
  return {
    name: "Nirbhaya Sentinel remediation",
    model: { id: options.modelId },
    apiKey: options.apiKey,
    local: {
      cwd: options.cwd,
      settingSources: [],
    },
    tools: [...options.tools],
  };
}
