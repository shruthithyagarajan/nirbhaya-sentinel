export interface JiraIssue {
  readonly key: string;
  readonly project: string;
  readonly title: string;
  readonly status: string;
  readonly priority: string;
  readonly assignee: string;
  readonly updatedAt: string;
  readonly labels: readonly string[];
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
  updatedAt: "2026-11-30T15:42:00.000Z",
  labels: ["production-incident", "payments", "inventory"],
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

export const ORD_886: JiraIssue = {
  key: "ORD-886",
  project: "NIRBHAYA",
  title: "UAE fulfillment status delayed after carrier handoff",
  status: "Open",
  priority: "Medium",
  assignee: "Fulfillment Platform",
  updatedAt: "2026-11-30T13:15:00.000Z",
  labels: ["fulfillment", "uae"],
  description:
    "A subset of Atelier orders remain in dispatched status after the carrier accepts them.",
  initialObservations: [
    "The carrier webhook is arriving later than its normal service-level objective.",
    "No inventory or payment inconsistency has been observed.",
  ],
  acceptanceCriteria: [
    "Measure carrier webhook delay.",
    "Confirm delayed orders eventually transition to in_transit.",
  ],
};

export const CAT_317: JiraIssue = {
  key: "CAT-317",
  project: "NIRBHAYA",
  title: "Studio product imagery intermittently missing in UK catalog",
  status: "Open",
  priority: "Low",
  assignee: "Catalog Experience",
  updatedAt: "2026-11-29T18:05:00.000Z",
  labels: ["catalog", "uk"],
  description:
    "Some UK catalog requests return products before all responsive image variants are available.",
  initialObservations: [
    "The issue is limited to newly published Studio products.",
    "Product details and checkout remain available.",
  ],
  acceptanceCriteria: [
    "Identify the image publication race.",
    "Show a placeholder until all variants are available.",
  ],
};

export const JIRA_ISSUES: ReadonlyMap<string, JiraIssue> = new Map(
  [PAY_1042, ORD_886, CAT_317].map((issue) => [issue.key, issue]),
);

export const JIRA_ISSUE_KEY = PAY_1042.key;
