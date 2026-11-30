import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildRemediationProposal,
  writeRemediationProposal,
} from "./remediation/proposal.js";
import { loadIncidentReport } from "./report/load-incident.js";
import { loadInvestigationReport } from "./report/load-investigation.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const incidentId = parseIncidentArgument(process.argv);
  const incident = loadIncidentReport(reportsDir, incidentId);
  const investigation = loadInvestigationReport(reportsDir, incidentId);
  const proposal = buildRemediationProposal({
    incident,
    investigation,
    repoRoot,
    proposedAt: new Date(),
  });
  const written = writeRemediationProposal(reportsDir, proposal);
  console.log(`incident ${proposal.incidentId}`);
  console.log(`status ${proposal.status}`);
  console.log(`investigationConclusionHash ${proposal.investigationConclusionHash}`);
  console.log(`repoStateHash ${proposal.repoStateHash}`);
  console.log(`proposalHash ${proposal.proposalHash}`);
  console.log(`proposal ${written}`);
  console.log(
    "Remediation is not authorized yet. Run sentinel:approve-remediation with --approver.",
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : "Propose failed.");
  process.exitCode = 1;
}

function parseIncidentArgument(argv: readonly string[]): string {
  const args = argv.slice(2);
  if (args.length !== 2 || args[0] !== "--incident" || !args[1] || args[1].startsWith("-")) {
    throw new Error("Usage: npm run sentinel:propose -- --incident <incident-id>");
  }
  return args[1];
}
