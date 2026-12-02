import { JIRA_ISSUES, type JiraIssue } from "./fixture.js";

const issueKeyPattern = /^[A-Z][A-Z0-9]+-\d+$/;

export class JiraLookupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JiraLookupError";
  }
}

export function assertIssueKey(issueKey: string): string {
  const key = issueKey.trim().toUpperCase();
  if (!issueKeyPattern.test(key)) {
    throw new JiraLookupError(
      `Invalid Jira issue key: ${issueKey}. Expected a key such as KAN-2.`,
    );
  }
  return key;
}

export function getIssue(issueKey: string): JiraIssue {
  const key = assertIssueKey(issueKey);
  const issue = JIRA_ISSUES.get(key);
  if (issue === undefined) {
    throw new JiraLookupError(`Unknown Jira issue: ${key}`);
  }
  return issue;
}

const priorityRank: Readonly<Record<string, number>> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const OPEN_STATUSES = new Set(["To Do", "In Progress", "In Review", "Open"]);

/** Returns the simulated open queue in a stable, demo-friendly priority order. */
export function listOpenIssues(): readonly JiraIssue[] {
  return [...JIRA_ISSUES.values()]
    .filter((issue) => OPEN_STATUSES.has(issue.status))
    .sort((left, right) => {
      const priority =
        (priorityRank[left.priority] ?? Number.MAX_SAFE_INTEGER) -
        (priorityRank[right.priority] ?? Number.MAX_SAFE_INTEGER);
      return priority || right.updatedAt.localeCompare(left.updatedAt) || left.key.localeCompare(right.key);
    });
}
