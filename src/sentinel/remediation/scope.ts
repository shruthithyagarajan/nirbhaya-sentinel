/** Relative paths the remediation agent may modify inside the temp workspace. */
export const REMEDIATION_WRITE_ALLOWLIST = [
  "src/commerce/handlers/payment-confirmed.ts",
  "src/commerce/store/memory-store.ts",
  "src/commerce/domain/types.ts",
] as const;

export type RemediationWritablePath = (typeof REMEDIATION_WRITE_ALLOWLIST)[number];

/** Paths copied into the temp workspace for the agent to inspect. */
export const REMEDIATION_COPY_ROOTS = [
  "src/commerce",
  "src/tests",
  "package.json",
  "package-lock.json",
  "tsconfig.json",
] as const;

const secretNamePattern = /^\.env(\..+)?$/i;

export function isRemediationWritablePath(relativePath: string): boolean {
  return (REMEDIATION_WRITE_ALLOWLIST as readonly string[]).includes(relativePath);
}

export function isSecretFileName(name: string): boolean {
  return secretNamePattern.test(name) || name === "credentials.json" || name.endsWith(".pem");
}
