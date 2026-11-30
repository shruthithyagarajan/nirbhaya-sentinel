import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT_FILES = ["package.json", "package-lock.json", "tsconfig.json"] as const;
const SOURCE_DIRECTORIES = ["src/commerce", "src/sentinel", "src/tests"] as const;

export function sha256(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex");
}

/** Stable JSON: object keys are sorted, array order is preserved. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

export interface RepositoryStateHash {
  readonly hash: string;
  readonly files: readonly string[];
}

/**
 * Hash commerce, Sentinel, the test suite, and the project files that define
 * how that code is built. Paths are sorted, and each manifest line is the
 * relative path plus the SHA-256 of that file. The same tree always hashes
 * to the same value.
 */
export function hashRepositoryState(repoRoot: string): RepositoryStateHash {
  const files = listRepositoryFiles(repoRoot);
  const manifest = files
    .map((relativePath) => {
      const bytes = readFileSync(path.join(repoRoot, relativePath));
      return `${relativePath}\n${sha256(bytes)}\n`;
    })
    .join("");
  return { hash: sha256(manifest), files };
}

function listRepositoryFiles(repoRoot: string): string[] {
  const relativePaths: string[] = [];
  for (const rootFile of ROOT_FILES) {
    const absolute = path.join(repoRoot, rootFile);
    if (!statSync(absolute, { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`repository state is missing ${rootFile}`);
    }
    relativePaths.push(rootFile);
  }
  for (const directory of SOURCE_DIRECTORIES) {
    const absolute = path.join(repoRoot, directory);
    if (!statSync(absolute, { throwIfNoEntry: false })?.isDirectory()) {
      throw new Error(`repository state is missing ${directory}`);
    }
    for (const file of walkFiles(absolute)) {
      relativePaths.push(toPosix(path.relative(repoRoot, file)));
    }
  }
  relativePaths.sort();
  return relativePaths;
}

function walkFiles(directory: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(absolute));
    } else if (entry.isFile()) {
      files.push(absolute);
    }
  }
  return files;
}

function toPosix(relativePath: string): string {
  return relativePath.split(path.sep).join("/");
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => sortKeys(entry));
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).sort(([left], [right]) =>
      left < right ? -1 : left > right ? 1 : 0,
    );
    return Object.fromEntries(entries.map(([key, entry]) => [key, sortKeys(entry)]));
  }
  return value;
}
