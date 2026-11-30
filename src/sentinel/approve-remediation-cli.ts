import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  approveRemediation,
  writeRemediationApproval,
} from "./remediation/remediation-approval.js";
import { loadRemediationProposal } from "./remediation/proposal.js";
import { loadIncidentReport } from "./report/load-incident.js";
import { loadInvestigationReport } from "./report/load-investigation.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const { incidentId, approver } = parseArgs(process.argv);
  const incident = loadIncidentReport(reportsDir, incidentId);
  const investigation = loadInvestigationReport(reportsDir, incidentId);
  const proposal = loadRemediationProposal(reportsDir, incidentId);
  const approval = approveRemediation({
    incident,
    investigation,
    proposal,
    repoRoot,
    attributedTo: approver,
    approvedAt: new Date(),
  });
  const written = writeRemediationApproval(reportsDir, approval);
  console.log(`incident ${approval.incidentId}`);
  console.log(`status ${approval.status}`);
  console.log(`attributedTo ${approval.attributedTo}`);
  console.log(`authorizes ${approval.authorizes}`);
  console.log(`approval ${written}`);
  console.log(
    "Gate 1 only: the agent may remediate in a temp workspace. Applying a patch requires a separate apply approval.",
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : "Remediation approval failed.");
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
      "Usage: npm run sentinel:approve-remediation -- --incident <incident-id> --approver <name>",
    );
  }
  return { incidentId, approver };
}
