import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyValidatedPatchToOriginal,
  loadApplyApproval,
} from "./remediation/apply-approval.js";
import { loadValidatedPatch } from "./remediation/patch.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const incidentId = parseIncidentArgument(process.argv);
  const patch = loadValidatedPatch(reportsDir, incidentId);
  const approval = loadApplyApproval(reportsDir, incidentId);
  const written = applyValidatedPatchToOriginal({
    repoRoot,
    patch,
    approval,
  });
  console.log(`incident ${incidentId}`);
  console.log(`applied ${written.join(", ")}`);
  console.log(`patchHash ${patch.patchHash}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : "Apply failed.");
  process.exitCode = 1;
}

function parseIncidentArgument(argv: readonly string[]): string {
  const args = argv.slice(2);
  if (args.length !== 2 || args[0] !== "--incident" || !args[1] || args[1].startsWith("-")) {
    throw new Error("Usage: npm run sentinel:apply -- --incident <incident-id>");
  }
  return args[1];
}
