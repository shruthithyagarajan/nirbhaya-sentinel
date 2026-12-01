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
  const { incidentId, issueKey } = parseArguments(process.argv);
  const incident = loadIncidentReport(reportsDir, incidentId);
  const investigation = await investigateIncident({
    report: incident,
    jiraIssueKey: issueKey,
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

function parseArguments(argv: readonly string[]): {
  readonly incidentId: string;
  readonly issueKey: string;
} {
  const args = argv.slice(2);
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 2) {
    const flag = args[index];
    const value = args[index + 1];
    if (
      flag === undefined ||
      value === undefined ||
      value.startsWith("-") ||
      (flag !== "--incident" && flag !== "--issue")
    ) {
      throw usageError();
    }
    values.set(flag, value);
  }
  const incidentId = values.get("--incident");
  const issueKey = values.get("--issue");
  if (args.length !== 4 || incidentId === undefined || issueKey === undefined) {
    throw usageError();
  }
  return { incidentId, issueKey };
}

function usageError(): Error {
  return new Error(
    "Usage: npm run sentinel:investigate -- --incident <incident-id> --issue <jira-key>",
  );
}
