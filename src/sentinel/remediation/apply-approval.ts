import { readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { writeJsonAtomic } from "../report/atomic-write.js";
import { hashRepositoryState, sha256 } from "../report/hash.js";
import { assertIncidentId } from "../report/load-incident.js";
import type { ValidatedRemediationPatch } from "./patch.js";
import { isRemediationWritablePath } from "./scope.js";

/**
 * Gate 2: authorizes Sentinel to apply an exact validated patch to the original repo.
 * Remediation approval (gate 1) never implies this permission.
 */
export interface ApplyApproval {
  readonly incidentId: string;
  readonly approvedAt: string;
  readonly status: "apply_authorized";
  /**
   * Operator-supplied attribution only. Sentinel does not authenticate this value.
   */
  readonly attributedTo: string;
  readonly attributionNote: "operator-supplied; not authenticated identity";
  readonly patchHash: string;
  readonly repoStateHash: string;
  readonly authorizes: "apply_validated_patch_to_original_repo";
}

export class ApplyApprovalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApplyApprovalError";
  }
}

export function applyApprovalPath(reportsDir: string, incidentId: string): string {
  return path.join(reportsDir, `${incidentId}.apply-approval.json`);
}

export function approvePatchApplication(input: {
  readonly patch: ValidatedRemediationPatch;
  readonly repoRoot: string;
  readonly attributedTo: string;
  readonly approvedAt: Date;
}): ApplyApproval {
  const attributedTo = input.attributedTo.trim();
  if (attributedTo.length === 0) {
    throw new ApplyApprovalError("Approver attribution is required for patch application.");
  }
  const repoState = hashRepositoryState(input.repoRoot);
  if (repoState.hash !== input.patch.repoStateHashAtValidation) {
    throw new ApplyApprovalError(
      "Repository state has changed since the patch was validated. Re-run remediation.",
    );
  }
  return {
    incidentId: input.patch.incidentId,
    approvedAt: input.approvedAt.toISOString(),
    status: "apply_authorized",
    attributedTo,
    attributionNote: "operator-supplied; not authenticated identity",
    patchHash: input.patch.patchHash,
    repoStateHash: repoState.hash,
    authorizes: "apply_validated_patch_to_original_repo",
  };
}

export function writeApplyApproval(reportsDir: string, approval: ApplyApproval): string {
  return writeJsonAtomic(applyApprovalPath(reportsDir, approval.incidentId), approval);
}

export function loadApplyApproval(reportsDir: string, incidentId: string): ApplyApproval {
  assertIncidentId(incidentId);
  const target = applyApprovalPath(reportsDir, incidentId);
  let parsed: ApplyApproval;
  try {
    parsed = JSON.parse(readFileSync(target, "utf8")) as ApplyApproval;
  } catch (error) {
    if (isErrno(error, "ENOENT")) {
      throw new ApplyApprovalError(`Apply approval not found for ${incidentId}.`);
    }
    throw error;
  }
  if (parsed.incidentId !== incidentId) {
    throw new ApplyApprovalError("Apply approval incident id mismatch.");
  }
  if (parsed.status !== "apply_authorized") {
    throw new ApplyApprovalError("Patch application is not authorized.");
  }
  if (parsed.authorizes !== "apply_validated_patch_to_original_repo") {
    throw new ApplyApprovalError("Approval does not authorize patch application.");
  }
  if (!parsed.attributedTo?.trim()) {
    throw new ApplyApprovalError("Apply approval is missing approver attribution.");
  }
  return parsed;
}

export function assertApplyApprovalFresh(input: {
  readonly approval: ApplyApproval;
  readonly patch: ValidatedRemediationPatch;
  readonly repoRoot: string;
}): void {
  if (input.approval.patchHash !== input.patch.patchHash) {
    throw new ApplyApprovalError("Apply approval does not match the current patch hash.");
  }
  const repoState = hashRepositoryState(input.repoRoot);
  if (repoState.hash !== input.approval.repoStateHash) {
    throw new ApplyApprovalError("Repository state hash no longer matches apply approval.");
  }
  if (repoState.hash !== input.patch.repoStateHashAtValidation) {
    throw new ApplyApprovalError("Repository state no longer matches the validated patch.");
  }
}

/**
 * Applies a validated patch to the original repository after gate-2 approval.
 * Not invoked by live Phase 4 commands in this implementation phase.
 */
export function applyValidatedPatchToOriginal(input: {
  readonly repoRoot: string;
  readonly patch: ValidatedRemediationPatch;
  readonly approval: ApplyApproval;
}): readonly string[] {
  assertApplyApprovalFresh(input);
  const prepared: Array<{
    readonly path: string;
    readonly absolute: string;
    readonly before: string;
    readonly after: string;
  }> = [];
  const seen = new Set<string>();
  for (const change of input.patch.changes) {
    if (!isRemediationWritablePath(change.path)) {
      throw new ApplyApprovalError(`Refusing to apply non-allowlisted path: ${change.path}`);
    }
    if (seen.has(change.path)) {
      throw new ApplyApprovalError(`Refusing duplicate patch path: ${change.path}`);
    }
    seen.add(change.path);
    const absolute = path.resolve(input.repoRoot, change.path);
    const prefix = path.resolve(input.repoRoot) + path.sep;
    if (!absolute.startsWith(prefix)) {
      throw new ApplyApprovalError(`Refusing path traversal on apply: ${change.path}`);
    }
    const current = readFileSync(absolute, "utf8");
    const currentHash = sha256(current);
    if (currentHash !== change.beforeSha256) {
      throw new ApplyApprovalError(
        `Original file changed since patch validation: ${change.path}`,
      );
    }
    if (sha256(change.after) !== change.afterSha256) {
      throw new ApplyApprovalError(`Validated after hash is invalid: ${change.path}`);
    }
    prepared.push({ path: change.path, absolute, before: current, after: change.after });
  }

  const written: typeof prepared = [];
  try {
    for (const file of prepared) {
      const temporary = `${file.absolute}.sentinel-apply.tmp`;
      try {
        writeFileSync(temporary, file.after, { flag: "wx" });
        renameSync(temporary, file.absolute);
      } finally {
        rmSync(temporary, { force: true });
      }
      written.push(file);
    }
  } catch (error) {
    for (const file of written.reverse()) {
      writeFileSync(file.absolute, file.before);
    }
    throw new ApplyApprovalError(
      `Patch application failed and prior writes were rolled back: ${
        error instanceof Error ? error.message : "unknown write error"
      }`,
    );
  }
  return written.map((file) => file.path);
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
