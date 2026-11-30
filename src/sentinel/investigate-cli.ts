import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { openCursorInvestigationSession } from "./agent/cursor-session.js";
import { toInvestigationFailure } from "./agent/failures.js";
import { investigateIncident } from "./agent/investigate.js";
import { loadIncidentReport } from "./report/load-incident.js";

loadEnv();

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const incidentId = parseIncidentArgument(process.argv);
  const incident = loadIncidentReport(reportsDir, incidentId);
  const investigation = await investigateIncident({
    report: incident,
    reportsDir,
    repoRoot,
    apiKey: process.env["CURSOR_API_KEY"],
    investigatedAt: new Date(),
    createSession: openCursorInvestigationSession,
    onProgress: (line) => {
      process.stdout.write(`${line}\n`);
    },
  });
  console.log(`incident ${investigation.report.incidentId}`);
  console.log(`run ${investigation.report.runId}`);
  console.log(`model ${investigation.report.model}`);
  console.log(`status ${investigation.report.status}`);
  console.log(`remediation ${investigation.report.remediation}`);
  console.log(`rootCause ${investigation.report.findings.rootCause}`);
  console.log(`report ${investigation.path}`);
} catch (error) {
  const failure = toInvestigationFailure(error);
  console.error(failure.message);
  process.exitCode = failure.exitCode;
}

function parseIncidentArgument(argv: readonly string[]): string {
  const args = argv.slice(2);
  const incidentFlag = args[0];
  const incidentId = args[1];
  if (args.length !== 2 || incidentFlag !== "--incident" || incidentId === undefined || incidentId.startsWith("-")) {
    throw new Error("Usage: npm run sentinel:investigate -- --incident <incident-id>");
  }
  return incidentId;
}
