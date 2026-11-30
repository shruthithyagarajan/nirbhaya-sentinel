import { readFileSync } from "node:fs";
import path from "node:path";
import { writeJsonAtomic } from "../report/atomic-write.js";
import { canonicalJson, sha256 } from "../report/hash.js";
import { assertIncidentId } from "../report/load-incident.js";
import type { ValidatedFileChange } from "./workspace.js";

export interface ValidatedRemediationPatch {
  readonly incidentId: string;
  readonly createdAt: string;
  readonly status: "validated_awaiting_apply_approval";
  readonly remediationRunId: string;
  readonly remediationAgentId: string;
  readonly repoStateHashAtValidation: string;
  readonly investigationConclusionHash: string;
  readonly incidentConclusionHash: string;
  readonly remediationApprovalAttributedTo: string;
  readonly changedFiles: readonly string[];
  readonly changes: readonly ValidatedFileChange[];
  readonly patchHash: string;
}

export function buildValidatedPatch(input: {
  readonly incidentId: string;
  readonly createdAt: Date;
  readonly remediationRunId: string;
  readonly remediationAgentId: string;
  readonly repoStateHashAtValidation: string;
  readonly investigationConclusionHash: string;
  readonly incidentConclusionHash: string;
  readonly remediationApprovalAttributedTo: string;
  readonly changes: readonly ValidatedFileChange[];
}): ValidatedRemediationPatch {
  const changedFiles = input.changes.map((change) => change.path).sort();
  const body = {
    incidentId: input.incidentId,
    createdAt: input.createdAt.toISOString(),
    status: "validated_awaiting_apply_approval" as const,
    remediationRunId: input.remediationRunId,
    remediationAgentId: input.remediationAgentId,
    repoStateHashAtValidation: input.repoStateHashAtValidation,
    investigationConclusionHash: input.investigationConclusionHash,
    incidentConclusionHash: input.incidentConclusionHash,
    remediationApprovalAttributedTo: input.remediationApprovalAttributedTo,
    changedFiles,
    changes: input.changes,
  };
  return {
    ...body,
    patchHash: sha256(canonicalJson(body)),
  };
}

export function patchPath(reportsDir: string, incidentId: string): string {
  return path.join(reportsDir, `${incidentId}.patch.json`);
}

export function writeValidatedPatch(
  reportsDir: string,
  patch: ValidatedRemediationPatch,
): string {
  return writeJsonAtomic(patchPath(reportsDir, patch.incidentId), patch);
}

export function loadValidatedPatch(
  reportsDir: string,
  incidentId: string,
): ValidatedRemediationPatch {
  assertIncidentId(incidentId);
  const target = patchPath(reportsDir, incidentId);
  const parsed = JSON.parse(readFileSync(target, "utf8")) as ValidatedRemediationPatch;
  if (parsed.incidentId !== incidentId) {
    throw new Error(`Patch incident id ${parsed.incidentId} does not match ${incidentId}.`);
  }
  if (parsed.status !== "validated_awaiting_apply_approval") {
    throw new Error("Validated patch is not awaiting apply approval.");
  }
  const recomputed = sha256(
    canonicalJson({
      incidentId: parsed.incidentId,
      createdAt: parsed.createdAt,
      status: parsed.status,
      remediationRunId: parsed.remediationRunId,
      remediationAgentId: parsed.remediationAgentId,
      repoStateHashAtValidation: parsed.repoStateHashAtValidation,
      investigationConclusionHash: parsed.investigationConclusionHash,
      incidentConclusionHash: parsed.incidentConclusionHash,
      remediationApprovalAttributedTo: parsed.remediationApprovalAttributedTo,
      changedFiles: parsed.changedFiles,
      changes: parsed.changes,
    }),
  );
  if (recomputed !== parsed.patchHash) {
    throw new Error("Patch hash does not match patch contents. Patch may have been modified.");
  }
  return parsed;
}

export function formatPatchForReview(patch: ValidatedRemediationPatch): string {
  const sections = [
    `incident ${patch.incidentId}`,
    `patchHash ${patch.patchHash}`,
    `repoStateHash ${patch.repoStateHashAtValidation}`,
    `changedFiles ${patch.changedFiles.join(", ")}`,
    "",
    ...patch.changes.map((change) => change.unifiedDiff.trimEnd()),
  ];
  return `${sections.join("\n")}\n`;
}
