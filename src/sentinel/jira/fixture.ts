export interface JiraIssue {
  readonly key: string;
  readonly project: string;
  readonly title: string;
  readonly status: string;
  readonly priority: string;
  readonly assignee: string;
  readonly description: string;
  readonly initialObservations: readonly string[];
  readonly acceptanceCriteria: readonly string[];
}

/** Simulated Nirbhaya Jira ticket. Local fixture only. */
export const PAY_1042: JiraIssue = {
  key: "PAY-1042",
  project: "NIRBHAYA",
  title: "Duplicate inventory reservations following payment confirmation retries",
  status: "In Progress",
  priority: "Critical",
  assignee: "Payments Engineering",
  description:
    "Customers are experiencing order-processing inconsistencies across Nirbhaya Studio, " +
    "Nirbhaya Adorn, and Nirbhaya Atelier. Payment confirmations appear to be processed " +
    "more than once following provider retries, resulting in unexpected inventory reservations.",
  initialObservations: [
    "Payment provider reports successful payment.",
    "Some orders show multiple inventory reservations.",
    "The issue appears across all three brands.",
    "Root cause has not yet been established.",
  ],
  acceptanceCriteria: [
    "Identify the source of duplicate processing.",
    "Recommend a remediation.",
    "Verify that repeated payment events cannot reserve inventory twice.",
  ],
};

export const JIRA_ISSUES: ReadonlyMap<string, JiraIssue> = new Map([[PAY_1042.key, PAY_1042]]);

export const JIRA_ISSUE_KEY = PAY_1042.key;
