import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { toInvestigationFailure } from "./agent/failures.js";
import { remediateIncidentInWorkspace } from "./agent/remediate.js";
import { openCursorRemediationSession } from "./agent/remediation-session.js";
import { loadRemediationApproval } from "./remediation/remediation-approval.js";
import { formatPatchForReview, loadValidatedPatch } from "./remediation/patch.js";
import { loadRemediationProposal } from "./remediation/proposal.js";
import { loadIncidentReport } from "./report/load-incident.js";
import { loadInvestigationReport } from "./report/load-investigation.js";

loadEnv();

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const incidentId = parseIncidentArgument(process.argv);
  const incident = loadIncidentReport(reportsDir, incidentId);
  const investigation = loadInvestigationReport(reportsDir, incidentId);
  const proposal = loadRemediationProposal(reportsDir, incidentId);
  const approval = loadRemediationApproval(reportsDir, incidentId);
  const result = await remediateIncidentInWorkspace({
    incident,
    investigation,
    proposal,
    approval,
    reportsDir,
    repoRoot,
    apiKey: process.env["CURSOR_API_KEY"],
    completedAt: new Date(),
    createSession: openCursorRemediationSession,
    onProgress: (line) => {
      process.stdout.write(`${line}\n`);
    },
  });
  console.log(`incident ${result.audit.incidentId}`);
  console.log(`status ${result.audit.status}`);
  console.log(`remediationRun ${result.audit.remediationRunId}`);
  console.log(`audit ${result.auditPath}`);
  if (result.patchPath) {
    const patch = loadValidatedPatch(reportsDir, incidentId);
    console.log(`patch ${result.patchPath}`);
    console.log(`patchHash ${patch.patchHash}`);
    console.log("--- validated patch for human review ---");
    process.stdout.write(formatPatchForReview(patch));
    console.log(
      "Patch is NOT applied. Run sentinel:approve-apply with --approver, then sentinel:apply after authorization.",
    );
  } else if (result.audit.rejectionReason) {
    console.error(`rejected ${result.audit.rejectionReason}`);
    process.exitCode = 1;
  }
} catch (error) {
  const failure = toInvestigationFailure(error);
  console.error(failure.message);
  process.exitCode = failure.exitCode;
}

function parseIncidentArgument(argv: readonly string[]): string {
  const args = argv.slice(2);
  if (args.length !== 2 || args[0] !== "--incident" || !args[1] || args[1].startsWith("-")) {
    throw new Error("Usage: npm run sentinel:remediate -- --incident <incident-id>");
  }
  return args[1];
}
