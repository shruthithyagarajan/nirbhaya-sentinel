import { readFileSync } from "node:fs";
import path from "node:path";
import type { InvestigationFinding } from "../agent/finding.js";
import type { InvestigationReport } from "../report/investigation-report.js";
import { writeJsonAtomic } from "../report/atomic-write.js";
import { canonicalJson, hashRepositoryState, sha256 } from "../report/hash.js";
import type { IncidentReport } from "../report/incident-report.js";
import { assertIncidentId } from "../report/load-incident.js";
import { REMEDIATION_WRITE_ALLOWLIST } from "./scope.js";

export interface RemediationProposal {
  readonly incidentId: string;
  readonly proposedAt: string;
  readonly status: "awaiting_remediation_approval";
  readonly investigationRunId: string;
  readonly investigationAgentId: string;
  readonly incidentConclusionHash: string;
  readonly investigationConclusionHash: string;
  readonly repoStateHash: string;
  readonly repoStateFiles: readonly string[];
  readonly allowedWritePaths: typeof REMEDIATION_WRITE_ALLOWLIST;
  readonly summary: {
    readonly rootCause: string;
    readonly recommendedFix: string;
    readonly proposedVerificationTests: readonly string[];
  };
  readonly proposalHash: string;
}

export function hashInvestigationFindings(findings: InvestigationFinding): string {
  return sha256(canonicalJson(findings));
}

export function hashIncidentConclusion(incident: IncidentReport): string {
  return sha256(
    canonicalJson({
      severity: incident.severity,
      summary: incident.summary,
      affectedBrands: incident.affectedBrands,
      affectedOrders: incident.affectedOrders,
      observedInventoryChanges: incident.observedInventoryChanges,
      expected: incident.expected,
      actual: incident.actual,
    }),
  );
}

export function buildRemediationProposal(input: {
  readonly incident: IncidentReport;
  readonly investigation: InvestigationReport;
  readonly repoRoot: string;
  readonly proposedAt: Date;
}): RemediationProposal {
  if (input.incident.incidentId !== input.investigation.incidentId) {
    throw new Error("Incident and investigation ids do not match.");
  }
  const incidentConclusionHash = hashIncidentConclusion(input.incident);
  if (incidentConclusionHash !== input.incident.conclusionHash) {
    throw new Error("Incident conclusion hash does not match the stored report.");
  }
  const investigationConclusionHash = hashInvestigationFindings(input.investigation.findings);
  const repoState = hashRepositoryState(input.repoRoot);
  const body = {
    incidentId: input.incident.incidentId,
    proposedAt: input.proposedAt.toISOString(),
    status: "awaiting_remediation_approval" as const,
    investigationRunId: input.investigation.runId,
    investigationAgentId: input.investigation.agentId,
    incidentConclusionHash,
    investigationConclusionHash,
    repoStateHash: repoState.hash,
    repoStateFiles: repoState.files,
    allowedWritePaths: REMEDIATION_WRITE_ALLOWLIST,
    summary: {
      rootCause: input.investigation.findings.rootCause,
      recommendedFix: input.investigation.findings.recommendedFix,
      proposedVerificationTests: input.investigation.findings.proposedVerificationTests,
    },
  };
  return {
    ...body,
    proposalHash: sha256(canonicalJson(body)),
  };
}

export function proposalPath(reportsDir: string, incidentId: string): string {
  return path.join(reportsDir, `${incidentId}.remediation-proposal.json`);
}

export function writeRemediationProposal(reportsDir: string, proposal: RemediationProposal): string {
  return writeJsonAtomic(proposalPath(reportsDir, proposal.incidentId), proposal);
}

export function loadRemediationProposal(
  reportsDir: string,
  incidentId: string,
): RemediationProposal {
  assertIncidentId(incidentId);
  const target = proposalPath(reportsDir, incidentId);
  const parsed = JSON.parse(readFileSync(target, "utf8")) as RemediationProposal;
  if (parsed.incidentId !== incidentId) {
    throw new Error(`Proposal incident id ${parsed.incidentId} does not match ${incidentId}.`);
  }
  if (parsed.status !== "awaiting_remediation_approval") {
    throw new Error("Remediation proposal is not awaiting approval.");
  }
  const { proposalHash, ...body } = parsed;
  const recomputed = sha256(canonicalJson(body));
  if (recomputed !== proposalHash) {
    throw new Error(
      "Proposal hash does not match proposal contents. Proposal may have been modified.",
    );
  }
  return parsed;
}
