import { Agent } from "@cursor/sdk";
import { cursorAgentOptions } from "./cursor-agent-options.js";
import type {
  InvestigationEvent,
  InvestigationRunHandle,
  InvestigationSession,
  InvestigationSessionOptions,
} from "./investigate.js";

/** Opens one local read-only agent with the Jira MCP server. Callers dispose it. */
export async function openCursorInvestigationSession(
  options: InvestigationSessionOptions,
): Promise<InvestigationSession> {
  const agent = await Agent.create(
    cursorAgentOptions({
      apiKey: options.apiKey,
      cwd: options.cwd,
      modelId: options.modelId,
      tools: options.tools,
      mcpServers: options.mcpServers,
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
