import { readFileSync } from "node:fs";
import path from "node:path";
import type { InvestigationFinding } from "../agent/finding.js";
import type { InvestigationReport } from "../report/investigation-report.js";
import { writeJsonAtomic } from "../report/atomic-write.js";
import { canonicalJson, hashRepositoryState, sha256 } from "../report/hash.js";
import { hashIncidentConclusion, type IncidentReport } from "../report/incident-report.js";
import { assertIncidentId } from "../report/load-incident.js";
import { REMEDIATION_WRITE_ALLOWLIST } from "./scope.js";

export { hashIncidentConclusion };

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
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(target, "utf8"));
  } catch (error) {
    if (isErrno(error, "ENOENT")) {
      throw new Error(`Remediation proposal not found: ${target}`);
    }
    throw new Error(`Remediation proposal is not valid JSON: ${target}`);
  }
  if (!isRecord(parsed)) {
    throw new Error("Remediation proposal must be a JSON object.");
  }
  if (parsed["incidentId"] !== incidentId) {
    throw new Error(`Proposal incident id ${String(parsed["incidentId"])} does not match ${incidentId}.`);
  }
  if (parsed["status"] !== "awaiting_remediation_approval") {
    throw new Error("Remediation proposal is not awaiting approval.");
  }
  const proposalHash = requiredHash(parsed, "proposalHash");
  const body = {
    incidentId,
    proposedAt: requiredString(parsed, "proposedAt"),
    status: "awaiting_remediation_approval" as const,
    investigationRunId: requiredString(parsed, "investigationRunId"),
    investigationAgentId: requiredString(parsed, "investigationAgentId"),
    incidentConclusionHash: requiredHash(parsed, "incidentConclusionHash"),
    investigationConclusionHash: requiredHash(parsed, "investigationConclusionHash"),
    repoStateHash: requiredHash(parsed, "repoStateHash"),
    repoStateFiles: requiredStringList(parsed, "repoStateFiles"),
    allowedWritePaths: requiredStringList(parsed, "allowedWritePaths"),
    summary: requiredSummary(parsed),
  };
  const recomputed = sha256(canonicalJson(body));
  if (recomputed !== proposalHash) {
    throw new Error("Proposal hash does not match proposal contents. Proposal may have been modified.");
  }
  if (
    body.allowedWritePaths.length !== REMEDIATION_WRITE_ALLOWLIST.length ||
    body.allowedWritePaths.some((entry, index) => entry !== REMEDIATION_WRITE_ALLOWLIST[index])
  ) {
    throw new Error("Proposal write allowlist does not match the remediation scope.");
  }
  return {
    ...body,
    allowedWritePaths: REMEDIATION_WRITE_ALLOWLIST,
    proposalHash,
  };
}

function requiredSummary(record: Record<string, unknown>): RemediationProposal["summary"] {
  const summary = record["summary"];
  if (!isRecord(summary)) {
    throw new Error("Proposal summary must be an object.");
  }
  return {
    rootCause: requiredString(summary, "rootCause"),
    recommendedFix: requiredString(summary, "recommendedFix"),
    proposedVerificationTests: requiredStringList(summary, "proposedVerificationTests"),
  };
}

function requiredHash(record: Record<string, unknown>, key: string): string {
  const value = requiredString(record, key);
  if (!/^[0-9a-f]{64}$/.test(value)) {
    throw new Error(`${key} must be a SHA-256 hex digest.`);
  }
  return value;
}

function requiredStringList(record: Record<string, unknown>, key: string): string[] {
  const value = record[key];
  if (!Array.isArray(value) || value.length === 0 || value.some((entry) => typeof entry !== "string")) {
    throw new Error(`${key} must be a non-empty list of strings.`);
  }
  return value as string[];
}

function requiredString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${key} must be a non-empty string.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
