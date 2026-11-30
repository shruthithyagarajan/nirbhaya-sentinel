import type { InvestigationFinding } from "./finding.js";
import { REMEDIATION_WRITE_ALLOWLIST } from "../remediation/scope.js";
import type { RemediationProposal } from "../remediation/proposal.js";

export function remediationPrompt(input: {
  readonly incidentId: string;
  readonly proposal: RemediationProposal;
  readonly findings: InvestigationFinding;
}): string {
  return `You are remediating a Nirbhaya commerce payment-confirmation bug inside an isolated temporary workspace. This is not the original repository.

Incident: ${input.incidentId}
Root cause from investigation: ${input.findings.rootCause}
Recommended direction: ${input.findings.recommendedFix}

Constraints:
1. Make the smallest change that prevents the same eventId from creating multiple inventory reservations for one order.
2. Preserve exact same-deliveryId replay handling (already_delivered).
3. Preserve rejection of a conflicting paymentId on an already paid order.
4. Do not mutate inventory or order reservation state when the same business event is redelivered with a new deliveryId.
5. Do not change tests, Sentinel code, package files, or any path outside this allowlist:
${REMEDIATION_WRITE_ALLOWLIST.map((entry) => `- ${entry}`).join("\n")}

Inspect the current handler and store yourself. Do not invent files outside the allowlist. When finished, briefly summarize the files you changed.`;
}
