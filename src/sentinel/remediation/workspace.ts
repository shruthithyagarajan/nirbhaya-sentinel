import { createHash } from "node:crypto";
import {
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  isRemediationWritablePath,
  isSecretFileName,
  REMEDIATION_COPY_ROOTS,
  REMEDIATION_WRITE_ALLOWLIST,
} from "./scope.js";

export interface WorkspaceFileSnapshot {
  readonly relativePath: string;
  readonly sha256: string;
  readonly contents: string;
}

export interface ValidatedFileChange {
  readonly path: string;
  readonly beforeSha256: string;
  readonly afterSha256: string;
  readonly before: string;
  readonly after: string;
  readonly unifiedDiff: string;
}

export interface WorkspaceDiffResult {
  readonly accepted: boolean;
  readonly changes: readonly ValidatedFileChange[];
  readonly rejectionReason?: string;
}

export interface RemediationWorkspace {
  readonly root: string;
  readonly copiedFiles: readonly string[];
  dispose(): void;
}

export function createRemediationWorkspace(repoRoot: string): RemediationWorkspace {
  const root = mkdtempSync(path.join(tmpdir(), "nirbhaya-remediate-"));
  const copiedFiles: string[] = [];
  try {
    for (const entry of REMEDIATION_COPY_ROOTS) {
      copyEntry(repoRoot, root, entry, copiedFiles);
    }
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
  return {
    root,
    copiedFiles: [...copiedFiles].sort(),
    dispose() {
      rmSync(root, { recursive: true, force: true });
    },
  };
}

export function snapshotWorkspaceFiles(
  workspaceRoot: string,
  relativePaths: readonly string[],
): Map<string, WorkspaceFileSnapshot> {
  const snapshots = new Map<string, WorkspaceFileSnapshot>();
  for (const relativePath of relativePaths) {
    const absolute = resolveInside(workspaceRoot, relativePath);
    const contents = readFileSync(absolute, "utf8");
    snapshots.set(relativePath, {
      relativePath,
      contents,
      sha256: hashText(contents),
    });
  }
  return snapshots;
}

export function diffRemediationWorkspace(input: {
  readonly workspaceRoot: string;
  readonly baseline: ReadonlyMap<string, WorkspaceFileSnapshot>;
}): WorkspaceDiffResult {
  const afterFiles = listRegularFiles(input.workspaceRoot);
  const changes: ValidatedFileChange[] = [];

  for (const relativePath of afterFiles) {
    if (relativePath.split("/").some((part) => part === ".." || part === "")) {
      return rejected("Path traversal detected in workspace file list.");
    }
    const absolute = resolveInside(input.workspaceRoot, relativePath);
    const stat = lstatSync(absolute);
    if (stat.isSymbolicLink()) {
      return rejected(`Symlink is not allowed in remediation workspace: ${relativePath}`);
    }
    if (!stat.isFile()) {
      return rejected(`Unexpected non-file path in remediation workspace: ${relativePath}`);
    }
    if (!relativePath.endsWith(".ts") && !relativePath.endsWith(".json")) {
      return rejected(`Unexpected file type in remediation workspace: ${relativePath}`);
    }

    const after = readFileSync(absolute, "utf8");
    const beforeSnap = input.baseline.get(relativePath);
    if (beforeSnap === undefined) {
      return rejected(`Unexpected new file outside the copied set: ${relativePath}`);
    }
    if (after === beforeSnap.contents) {
      continue;
    }
    if (!isRemediationWritablePath(relativePath)) {
      return rejected(`Modified file is outside the write allowlist: ${relativePath}`);
    }
    changes.push({
      path: relativePath,
      beforeSha256: beforeSnap.sha256,
      afterSha256: hashText(after),
      before: beforeSnap.contents,
      after,
      unifiedDiff: unifiedDiff(relativePath, beforeSnap.contents, after),
    });
  }

  for (const relativePath of input.baseline.keys()) {
    if (!afterFiles.includes(relativePath)) {
      return rejected(`Remediation deleted a required file: ${relativePath}`);
    }
  }

  if (changes.length === 0) {
    return rejected("Remediation produced no allowlisted file changes.");
  }

  for (const change of changes) {
    if (!(REMEDIATION_WRITE_ALLOWLIST as readonly string[]).includes(change.path)) {
      return rejected(`Validated change escaped allowlist: ${change.path}`);
    }
  }

  return { accepted: true, changes: changes.sort((a, b) => (a.path < b.path ? -1 : 1)) };
}

function copyEntry(
  repoRoot: string,
  workspaceRoot: string,
  relativeEntry: string,
  copiedFiles: string[],
): void {
  const source = resolveInside(repoRoot, relativeEntry);
  const destination = resolveInside(workspaceRoot, relativeEntry);
  const stat = lstatSync(source);
  if (stat.isSymbolicLink()) {
    throw new Error(`Refusing to copy symlink into remediation workspace: ${relativeEntry}`);
  }
  if (stat.isDirectory()) {
    mkdirSync(destination, { recursive: true });
    for (const name of readdirSync(source)) {
      if (isSecretFileName(name) || name === "node_modules" || name === ".git") {
        continue;
      }
      copyEntry(repoRoot, workspaceRoot, path.posix.join(toPosix(relativeEntry), name), copiedFiles);
    }
    return;
  }
  if (!stat.isFile()) {
    throw new Error(`Refusing to copy non-file into remediation workspace: ${relativeEntry}`);
  }
  if (isSecretFileName(path.basename(relativeEntry))) {
    throw new Error(`Refusing to copy secret file into remediation workspace: ${relativeEntry}`);
  }
  mkdirSync(path.dirname(destination), { recursive: true });
  cpSync(source, destination);
  copiedFiles.push(toPosix(relativeEntry));
}

function listRegularFiles(root: string): string[] {
  const files: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      const relative = toPosix(path.relative(root, absolute));
      if (entry.isSymbolicLink()) {
        throw new Error(`Symlink found while scanning workspace: ${relative}`);
      }
      if (entry.isDirectory()) {
        walk(absolute);
      } else if (entry.isFile()) {
        files.push(relative);
      } else {
        throw new Error(`Unexpected file type while scanning workspace: ${relative}`);
      }
    }
  };
  walk(root);
  return files.sort();
}

function resolveInside(root: string, relativePath: string): string {
  const resolvedRoot = path.resolve(root);
  const absolute = path.resolve(resolvedRoot, relativePath);
  const prefix = resolvedRoot.endsWith(path.sep) ? resolvedRoot : resolvedRoot + path.sep;
  if (absolute !== resolvedRoot && !absolute.startsWith(prefix)) {
    throw new Error(`Path escapes workspace root: ${relativePath}`);
  }
  return absolute;
}

function toPosix(relativePath: string): string {
  return relativePath.split(path.sep).join("/");
}

function hashText(contents: string): string {
  return createHash("sha256").update(contents).digest("hex");
}

function unifiedDiff(filePath: string, before: string, after: string): string {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");
  const lines = [`--- a/${filePath}`, `+++ b/${filePath}`];
  const max = Math.max(beforeLines.length, afterLines.length);
  for (let index = 0; index < max; index += 1) {
    const left = beforeLines[index];
    const right = afterLines[index];
    if (left === right) {
      if (left !== undefined) {
        lines.push(` ${left}`);
      }
      continue;
    }
    if (left !== undefined) {
      lines.push(`-${left}`);
    }
    if (right !== undefined) {
      lines.push(`+${right}`);
    }
  }
  return `${lines.join("\n")}\n`;
}

export function writeFileInsideWorkspace(
  workspaceRoot: string,
  relativePath: string,
  contents: string,
): void {
  const absolute = resolveInside(workspaceRoot, relativePath);
  mkdirSync(path.dirname(absolute), { recursive: true });
  writeFileSync(absolute, contents);
}

export function pathExistsInside(workspaceRoot: string, relativePath: string): boolean {
  try {
    return statSync(resolveInside(workspaceRoot, relativePath)).isFile();
  } catch {
    return false;
  }
}

function rejected(reason: string): WorkspaceDiffResult {
  return { accepted: false, changes: [], rejectionReason: reason };
}
