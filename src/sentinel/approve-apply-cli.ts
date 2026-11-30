import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  approvePatchApplication,
  writeApplyApproval,
} from "./remediation/apply-approval.js";
import { formatPatchForReview, loadValidatedPatch } from "./remediation/patch.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const { incidentId, approver } = parseArgs(process.argv);
  const patch = loadValidatedPatch(reportsDir, incidentId);
  console.log("--- patch under review ---");
  process.stdout.write(formatPatchForReview(patch));
  const approval = approvePatchApplication({
    patch,
    repoRoot,
    attributedTo: approver,
    approvedAt: new Date(),
  });
  const written = writeApplyApproval(reportsDir, approval);
  console.log(`incident ${approval.incidentId}`);
  console.log(`status ${approval.status}`);
  console.log(`attributedTo ${approval.attributedTo}`);
  console.log(`patchHash ${approval.patchHash}`);
  console.log(`authorizes ${approval.authorizes}`);
  console.log(`approval ${written}`);
  console.log(
    "Gate 2 recorded. Application to the original repository still requires sentinel:apply.",
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : "Apply approval failed.");
  process.exitCode = 1;
}

function parseArgs(argv: readonly string[]): { incidentId: string; approver: string } {
  const args = argv.slice(2);
  const incidentIndex = args.indexOf("--incident");
  const approverIndex = args.indexOf("--approver");
  const incidentId = incidentIndex >= 0 ? args[incidentIndex + 1] : undefined;
  const approver = approverIndex >= 0 ? args[approverIndex + 1] : undefined;
  if (
    incidentId === undefined ||
    incidentId.startsWith("-") ||
    approver === undefined ||
    approver.startsWith("-")
  ) {
    throw new Error(
      "Usage: npm run sentinel:approve-apply -- --incident <incident-id> --approver <name>",
    );
  }
  return { incidentId, approver };
}
