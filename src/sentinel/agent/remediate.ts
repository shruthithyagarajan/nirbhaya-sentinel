import path from "node:path";
import { CursorAgentError } from "@cursor/sdk";
import {
  assertRemediationApprovalFresh,
  type RemediationApproval,
} from "../remediation/remediation-approval.js";
import { buildValidatedPatch, writeValidatedPatch } from "../remediation/patch.js";
import type { RemediationProposal } from "../remediation/proposal.js";
import {
  createRemediationWorkspace,
  diffRemediationWorkspace,
  snapshotWorkspaceFiles,
} from "../remediation/workspace.js";
import type { IncidentReport } from "../report/incident-report.js";
import type { InvestigationReport } from "../report/investigation-report.js";
import { hashRepositoryState } from "../report/hash.js";
import {
  auditFromValidatedPatch,
  writeRemediationAuditReport,
  type RemediationAuditReport,
} from "../report/remediation-report.js";
import { InvestigationError } from "./investigate.js";
import { remediationPrompt } from "./remediation-prompt.js";
import {
  REMEDIATION_MODEL_ID,
  REMEDIATION_TOOLS,
  type RemediationSessionFactory,
} from "./remediation-session.js";

export async function remediateIncidentInWorkspace(input: {
  readonly incident: IncidentReport;
  readonly investigation: InvestigationReport;
  readonly proposal: RemediationProposal;
  readonly approval: RemediationApproval;
  readonly reportsDir: string;
  readonly repoRoot: string;
  readonly apiKey: string | undefined;
  readonly completedAt: Date;
  readonly createSession: RemediationSessionFactory;
  readonly onProgress: (line: string) => void;
}): Promise<{
  readonly audit: RemediationAuditReport;
  readonly auditPath: string;
  readonly patchPath?: string;
}> {
  const apiKey = input.apiKey?.trim() ?? "";
  if (apiKey.length === 0) {
    throw new InvestigationError(
      "CURSOR_API_KEY is not set. Remediation was not started.",
      1,
    );
  }

  assertRemediationApprovalFresh({
    approval: input.approval,
    proposal: input.proposal,
    incident: input.incident,
    investigation: input.investigation,
    repoRoot: input.repoRoot,
  });

  // Recheck immediately before creating the agent / workspace.
  assertRemediationApprovalFresh({
    approval: input.approval,
    proposal: input.proposal,
    incident: input.incident,
    investigation: input.investigation,
    repoRoot: input.repoRoot,
  });

  const workspace = createRemediationWorkspace(input.repoRoot);
  const baseline = snapshotWorkspaceFiles(workspace.root, workspace.copiedFiles);
  let session;
  try {
    session = await input.createSession({
      apiKey,
      cwd: workspace.root,
      modelId: REMEDIATION_MODEL_ID,
      tools: REMEDIATION_TOOLS,
    });
  } catch (error) {
    workspace.dispose();
    if (error instanceof InvestigationError || error instanceof CursorAgentError) {
      throw error;
    }
    const detail = error instanceof Error ? error.message : "unknown SDK error";
    throw new InvestigationError(`Remediation session could not start: ${detail}`, 1);
  }

  try {
    const run = await session.send(
      remediationPrompt({
        incidentId: input.incident.incidentId,
        proposal: input.proposal,
        findings: input.investigation.findings,
      }),
    );
    input.onProgress(`run ${run.id}`);
    for await (const event of run.stream()) {
      input.onProgress(event.type === "tool" ? `tool ${event.text}` : event.text);
    }
    const result = await run.wait();
    if (result.status !== "finished") {
      throw new InvestigationError(
        `Remediation run ${run.id} ended with status ${result.status}.`,
        2,
      );
    }

    const diff = diffRemediationWorkspace({
      workspaceRoot: workspace.root,
      baseline,
    });
    const repoState = hashRepositoryState(input.repoRoot);
    if (!diff.accepted) {
      const audit: RemediationAuditReport = {
        incidentId: input.incident.incidentId,
        completedAt: input.completedAt.toISOString(),
        status: "rejected_scope",
        investigationRunId: input.investigation.runId,
        remediationRunId: run.id,
        remediationAgentId: session.agentId,
        model: REMEDIATION_MODEL_ID,
        allowedTools: REMEDIATION_TOOLS,
        remediationApprover: input.approval.attributedTo,
        remediationApprovedAt: input.approval.approvedAt,
        repoStateHash: repoState.hash,
        workspaceRootName: path.basename(workspace.root),
        changedFiles: [],
        rejectionReason: diff.rejectionReason ?? "Remediation diff was rejected.",
        notes:
          "Remediation changes were rejected. The original repository was not modified.",
      };
      const auditPath = writeRemediationAuditReport(input.reportsDir, audit);
      return { audit, auditPath };
    }

    const patch = buildValidatedPatch({
      incidentId: input.incident.incidentId,
      createdAt: input.completedAt,
      remediationRunId: run.id,
      remediationAgentId: session.agentId,
      repoStateHashAtValidation: repoState.hash,
      investigationConclusionHash: input.approval.investigationConclusionHash,
      incidentConclusionHash: input.approval.incidentConclusionHash,
      remediationApprovalAttributedTo: input.approval.attributedTo,
      changes: diff.changes,
    });
    const patchFile = writeValidatedPatch(input.reportsDir, patch);
    const audit = auditFromValidatedPatch({
      patch,
      investigationRunId: input.investigation.runId,
      remediationApprover: input.approval.attributedTo,
      remediationApprovedAt: input.approval.approvedAt,
      workspaceRootName: path.basename(workspace.root),
      completedAt: input.completedAt,
    });
    const auditPath = writeRemediationAuditReport(input.reportsDir, audit);
    return { audit, auditPath, patchPath: patchFile };
  } finally {
    await session.dispose();
    workspace.dispose();
  }
}
