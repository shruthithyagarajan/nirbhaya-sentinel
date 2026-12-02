import { readFileSync, writeFileSync } from "node:fs";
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

interface PreparedPatchWrite {
  readonly path: string;
  readonly absolute: string;
  readonly after: string;
}

/**
 * Applies a validated patch to the original repository after gate-2 approval.
 * Every file is checked before the first write so a later rejection cannot
 * leave an earlier file changed.
 */
export function applyValidatedPatchToOriginal(input: {
  readonly repoRoot: string;
  readonly patch: ValidatedRemediationPatch;
  readonly approval: ApplyApproval;
}): readonly string[] {
  assertApplyApprovalFresh(input);
  const prepared = preflightPatchWrites(input.repoRoot, input.patch);
  const written: string[] = [];
  for (const change of prepared) {
    writeFileSync(change.absolute, change.after);
    written.push(change.path);
  }
  return written;
}

function preflightPatchWrites(
  repoRoot: string,
  patch: ValidatedRemediationPatch,
): readonly PreparedPatchWrite[] {
  const root = path.resolve(repoRoot);
  const prefix = root + path.sep;
  return patch.changes.map((change) => {
    if (!isRemediationWritablePath(change.path)) {
      throw new ApplyApprovalError(`Refusing to apply non-allowlisted path: ${change.path}`);
    }
    if (change.path.split("/").some((part) => part === ".." || part === "")) {
      throw new ApplyApprovalError(`Refusing path traversal on apply: ${change.path}`);
    }
    const absolute = path.resolve(root, change.path);
    if (!absolute.startsWith(prefix)) {
      throw new ApplyApprovalError(`Refusing path traversal on apply: ${change.path}`);
    }
    if (sha256(change.after) !== change.afterSha256) {
      throw new ApplyApprovalError(
        `Patch after-image hash does not match contents: ${change.path}`,
      );
    }
    let current: string;
    try {
      current = readFileSync(absolute, "utf8");
    } catch (error) {
      if (isErrno(error, "ENOENT")) {
        throw new ApplyApprovalError(`Original file is missing: ${change.path}`);
      }
      throw error;
    }
    if (sha256(current) !== change.beforeSha256) {
      throw new ApplyApprovalError(
        `Original file changed since patch validation: ${change.path}`,
      );
    }
    return { path: change.path, absolute, after: change.after };
  });
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
