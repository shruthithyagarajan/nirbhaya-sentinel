import { CursorAgentError } from "@cursor/sdk";
import { InvestigationError } from "./investigate.js";

export function toInvestigationFailure(error: unknown): { message: string; exitCode: number } {
  if (error instanceof InvestigationError) {
    return { message: error.message, exitCode: error.exitCode };
  }
  if (error instanceof CursorAgentError) {
    return {
      message: `Cursor SDK failed before the investigation finished: ${error.message}`,
      exitCode: 1,
    };
  }
  if (error instanceof Error) {
    return { message: error.message, exitCode: 1 };
  }
  return { message: "Investigation failed.", exitCode: 1 };
}
