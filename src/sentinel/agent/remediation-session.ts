import { Agent } from "@cursor/sdk";
import { cursorRemediationOptions } from "./remediation-options.js";
import type {
  InvestigationEvent,
  InvestigationRunHandle,
  InvestigationSession,
} from "./investigate.js";
import {
  REMEDIATION_MODEL_ID,
  REMEDIATION_TOOLS,
  type RemediationTool,
} from "./remediation-tools.js";

export interface RemediationSessionOptions {
  readonly apiKey: string;
  readonly cwd: string;
  readonly modelId: typeof REMEDIATION_MODEL_ID;
  readonly tools: readonly RemediationTool[];
}

export type RemediationSessionFactory = (
  options: RemediationSessionOptions,
) => Promise<InvestigationSession>;

export async function openCursorRemediationSession(
  options: RemediationSessionOptions,
): Promise<InvestigationSession> {
  const agent = await Agent.create(
    cursorRemediationOptions({
      apiKey: options.apiKey,
      cwd: options.cwd,
      modelId: options.modelId,
      tools: options.tools,
    }),
  );
  return {
    agentId: agent.agentId,
    async send(prompt: string): Promise<InvestigationRunHandle> {
      const run = await agent.send(prompt);
      return {
        id: run.id,
        async *stream(): AsyncIterable<InvestigationEvent> {
          for await (const event of run.stream()) {
            if (event.type === "assistant") {
              for (const block of event.message.content) {
                if (block.type === "text" && block.text.length > 0) {
                  yield { type: "assistant", text: block.text };
                }
              }
            } else if (event.type === "tool_call") {
              yield { type: "tool", text: `${event.name} ${event.status}` };
            }
          }
        },
        async wait() {
          const result = await run.wait();
          const waited: { status: "finished" | "error" | "cancelled"; result?: string } = {
            status: result.status,
          };
          if (result.result !== undefined) {
            waited.result = result.result;
          }
          return waited;
        },
      };
    },
    async dispose() {
      await agent[Symbol.asyncDispose]();
    },
  };
}

export { REMEDIATION_MODEL_ID, REMEDIATION_TOOLS };
