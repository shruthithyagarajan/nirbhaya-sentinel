import path from "node:path";
import { REMEDIATION_MODEL_ID, REMEDIATION_TOOLS } from "../agent/remediation-tools.js";
import type { ValidatedRemediationPatch } from "../remediation/patch.js";
import { writeJsonAtomic } from "./atomic-write.js";

export interface RemediationAuditReport {
  readonly incidentId: string;
  readonly completedAt: string;
  readonly status: "patch_validated" | "rejected_scope" | "failed";
  readonly investigationRunId: string;
  readonly remediationRunId: string;
  readonly remediationAgentId: string;
  readonly model: typeof REMEDIATION_MODEL_ID;
  readonly allowedTools: typeof REMEDIATION_TOOLS;
  readonly remediationApprover: string;
  readonly remediationApprovedAt: string;
  readonly repoStateHash: string;
  readonly workspaceRootName: string;
  readonly changedFiles: readonly string[];
  readonly patchHash?: string;
  readonly rejectionReason?: string;
  readonly notes: string;
}

export function writeRemediationAuditReport(
  reportsDir: string,
  report: RemediationAuditReport,
): string {
  return writeJsonAtomic(
    path.join(reportsDir, `${report.incidentId}.remediation.json`),
    report,
  );
}

export function auditFromValidatedPatch(input: {
  readonly patch: ValidatedRemediationPatch;
  readonly investigationRunId: string;
  readonly remediationApprover: string;
  readonly remediationApprovedAt: string;
  readonly workspaceRootName: string;
  readonly completedAt: Date;
}): RemediationAuditReport {
  return {
    incidentId: input.patch.incidentId,
    completedAt: input.completedAt.toISOString(),
    status: "patch_validated",
    investigationRunId: input.investigationRunId,
    remediationRunId: input.patch.remediationRunId,
    remediationAgentId: input.patch.remediationAgentId,
    model: REMEDIATION_MODEL_ID,
    allowedTools: REMEDIATION_TOOLS,
    remediationApprover: input.remediationApprover,
    remediationApprovedAt: input.remediationApprovedAt,
    repoStateHash: input.patch.repoStateHashAtValidation,
    workspaceRootName: input.workspaceRootName,
    changedFiles: input.patch.changedFiles,
    patchHash: input.patch.patchHash,
    notes:
      "Validated patch only. Gate-1 remediation approval does not authorize applying this patch. " +
      "A separate apply approval bound to patchHash and repoStateHash is required.",
  };
}
