import { readFileSync } from "node:fs";
import path from "node:path";
import { writeJsonAtomic } from "../report/atomic-write.js";
import { canonicalJson, hashRepositoryState, sha256 } from "../report/hash.js";
import type { IncidentReport } from "../report/incident-report.js";
import type { InvestigationReport } from "../report/investigation-report.js";
import { assertIncidentId } from "../report/load-incident.js";
import {
  hashIncidentConclusion,
  hashInvestigationFindings,
  type RemediationProposal,
} from "./proposal.js";

/**
 * Gate 1: authorizes running the remediation agent in an isolated temp workspace.
 * This approval does NOT authorize applying a resulting patch to the original repo.
 */
export interface RemediationApproval {
  readonly incidentId: string;
  readonly approvedAt: string;
  readonly status: "remediation_authorized";
  /**
   * Operator-supplied attribution only. Sentinel does not authenticate this value.
   */
  readonly attributedTo: string;
  readonly attributionNote: "operator-supplied; not authenticated identity";
  readonly proposalHash: string;
  readonly incidentConclusionHash: string;
  readonly investigationConclusionHash: string;
  readonly repoStateHash: string;
  readonly investigationRunId: string;
  readonly authorizes: "temp_workspace_remediation_only";
}

export class RemediationApprovalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RemediationApprovalError";
  }
}

export function remediationApprovalPath(reportsDir: string, incidentId: string): string {
  return path.join(reportsDir, `${incidentId}.remediation-approval.json`);
}

export function approveRemediation(input: {
  readonly incident: IncidentReport;
  readonly investigation: InvestigationReport;
  readonly proposal: RemediationProposal;
  readonly repoRoot: string;
  readonly attributedTo: string;
  readonly approvedAt: Date;
}): RemediationApproval {
  const attributedTo = input.attributedTo.trim();
  if (attributedTo.length === 0) {
    throw new RemediationApprovalError("Approver attribution is required.");
  }
  if (
    input.incident.incidentId !== input.investigation.incidentId ||
    input.incident.incidentId !== input.proposal.incidentId
  ) {
    throw new RemediationApprovalError("Incident id mismatch across remediation artifacts.");
  }

  const incidentConclusionHash = hashIncidentConclusion(input.incident);
  if (incidentConclusionHash !== input.incident.conclusionHash) {
    throw new RemediationApprovalError("Incident conclusion hash is stale or corrupted.");
  }
  if (incidentConclusionHash !== input.proposal.incidentConclusionHash) {
    throw new RemediationApprovalError("Proposal incident conclusion hash is stale.");
  }

  const investigationConclusionHash = hashInvestigationFindings(input.investigation.findings);
  if (investigationConclusionHash !== input.proposal.investigationConclusionHash) {
    throw new RemediationApprovalError("Investigation conclusion hash is stale.");
  }

  const repoState = hashRepositoryState(input.repoRoot);
  if (repoState.hash !== input.proposal.repoStateHash) {
    throw new RemediationApprovalError(
      "Repository state hash is stale. Re-run propose after reviewing the current tree.",
    );
  }

  const expectedProposalHash = sha256(
    canonicalJson({
      incidentId: input.proposal.incidentId,
      proposedAt: input.proposal.proposedAt,
      status: input.proposal.status,
      investigationRunId: input.proposal.investigationRunId,
      investigationAgentId: input.proposal.investigationAgentId,
      incidentConclusionHash: input.proposal.incidentConclusionHash,
      investigationConclusionHash: input.proposal.investigationConclusionHash,
      repoStateHash: input.proposal.repoStateHash,
      repoStateFiles: input.proposal.repoStateFiles,
      allowedWritePaths: input.proposal.allowedWritePaths,
      summary: input.proposal.summary,
    }),
  );
  if (expectedProposalHash !== input.proposal.proposalHash) {
    throw new RemediationApprovalError("Proposal hash does not match proposal contents.");
  }

  return {
    incidentId: input.incident.incidentId,
    approvedAt: input.approvedAt.toISOString(),
    status: "remediation_authorized",
    attributedTo,
    attributionNote: "operator-supplied; not authenticated identity",
    proposalHash: input.proposal.proposalHash,
    incidentConclusionHash,
    investigationConclusionHash,
    repoStateHash: repoState.hash,
    investigationRunId: input.investigation.runId,
    authorizes: "temp_workspace_remediation_only",
  };
}

export function writeRemediationApproval(
  reportsDir: string,
  approval: RemediationApproval,
): string {
  return writeJsonAtomic(remediationApprovalPath(reportsDir, approval.incidentId), approval);
}

export function loadRemediationApproval(
  reportsDir: string,
  incidentId: string,
): RemediationApproval {
  assertIncidentId(incidentId);
  const target = remediationApprovalPath(reportsDir, incidentId);
  let parsed: RemediationApproval;
  try {
    parsed = JSON.parse(readFileSync(target, "utf8")) as RemediationApproval;
  } catch (error) {
    if (isErrno(error, "ENOENT")) {
      throw new RemediationApprovalError(`Remediation approval not found for ${incidentId}.`);
    }
    throw error;
  }
  if (parsed.incidentId !== incidentId) {
    throw new RemediationApprovalError("Approval incident id mismatch.");
  }
  if (parsed.status !== "remediation_authorized") {
    throw new RemediationApprovalError("Remediation is not authorized.");
  }
  if (parsed.authorizes !== "temp_workspace_remediation_only") {
    throw new RemediationApprovalError("Approval does not authorize temp-workspace remediation.");
  }
  if (!parsed.attributedTo?.trim()) {
    throw new RemediationApprovalError("Approval is missing approver attribution.");
  }
  return parsed;
}

export function assertRemediationApprovalFresh(input: {
  readonly approval: RemediationApproval;
  readonly proposal: RemediationProposal;
  readonly incident: IncidentReport;
  readonly investigation: InvestigationReport;
  readonly repoRoot: string;
}): void {
  if (input.approval.proposalHash !== input.proposal.proposalHash) {
    throw new RemediationApprovalError("Approval does not match the current proposal.");
  }
  if (hashIncidentConclusion(input.incident) !== input.approval.incidentConclusionHash) {
    throw new RemediationApprovalError("Incident conclusion hash no longer matches approval.");
  }
  if (
    hashInvestigationFindings(input.investigation.findings) !==
    input.approval.investigationConclusionHash
  ) {
    throw new RemediationApprovalError("Investigation conclusion hash no longer matches approval.");
  }
  const repoState = hashRepositoryState(input.repoRoot);
  if (repoState.hash !== input.approval.repoStateHash) {
    throw new RemediationApprovalError("Repository state hash no longer matches approval.");
  }
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
