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
      `Invalid Jira issue key: ${issueKey}. Expected a key such as PAY-1042.`,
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
