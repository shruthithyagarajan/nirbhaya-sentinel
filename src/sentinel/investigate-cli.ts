import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";
import { openCursorInvestigationSession } from "./agent/cursor-session.js";
import { toInvestigationFailure } from "./agent/failures.js";
import { investigateIncident } from "./agent/investigate.js";
import { getIssue } from "./jira/lookup.js";
import { loadIncidentReport } from "./report/load-incident.js";

loadEnv();

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const reportsDir = path.join(repoRoot, "reports");

try {
  const { incidentId, issueKey } = parseInvestigateArguments(process.argv);
  const incident = loadIncidentReport(reportsDir, incidentId);
  const issue = getIssue(issueKey);
  const investigation = await investigateIncident({
    report: incident,
    reportsDir,
    repoRoot,
    apiKey: process.env["CURSOR_API_KEY"],
    jiraIssueKey: issue.key,
    investigatedAt: new Date(),
    createSession: openCursorInvestigationSession,
    onProgress: (line) => {
      process.stdout.write(`${line}\n`);
    },
  });
  console.log(`incident ${investigation.report.incidentId}`);
  console.log(`jira ${investigation.report.jira.issueKey}`);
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

function parseInvestigateArguments(argv: readonly string[]): {
  incidentId: string;
  issueKey: string;
} {
  const args = argv.slice(2);
  let incidentId: string | undefined;
  let issueKey: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    const value = args[index + 1];
    if (flag === "--incident" && value !== undefined && !value.startsWith("-")) {
      incidentId = value;
      index += 1;
      continue;
    }
    if (flag === "--issue" && value !== undefined && !value.startsWith("-")) {
      issueKey = value;
      index += 1;
      continue;
    }
    throw new Error(
      "Usage: npm run sentinel:investigate -- --incident <incident-id> --issue <ISSUE-KEY>",
    );
  }
  if (incidentId === undefined || issueKey === undefined) {
    throw new Error(
      "Usage: npm run sentinel:investigate -- --incident <incident-id> --issue <ISSUE-KEY>",
    );
  }
  return { incidentId, issueKey };
}
