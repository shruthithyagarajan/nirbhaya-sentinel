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

/** Interview occurrence. This remains open until the live demo. */
export const INTERVIEW_INCIDENT: JiraIssue = {
  key: "KAN-2",
  project: "KAN",
  title:
    "Duplicate inventory reservations following payment confirmation retries — interview occurrence",
  status: "To Do",
  priority: "Highest",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:07.098+08:00",
  labels: ["fictional-data", "interview-occurrence", "inventory", "nirbhaya-demo", "payments", "production-incident"],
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

/** Rehearsal occurrence of the same symptom, retained as a completed record. */
export const REHEARSAL_INCIDENT: JiraIssue = {
  key: "KAN-1",
  project: "KAN",
  title: "Inventory over-reserved after successful payment retry — rehearsal occurrence",
  status: "To Do",
  priority: "Highest",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:17:57.693+08:00",
  labels: ["fictional-data", "inventory", "nirbhaya-demo", "payments", "production-incident", "rehearsal-occurrence"],
  description:
    "A prior provider retry for a completed payment was followed by duplicate inventory " +
    "reservations. This occurrence was investigated during the engineering rehearsal.",
  initialObservations: [
    "The payment provider reported one stable event with multiple delivery attempts.",
    "The order showed more than one reservation after the retry.",
    "No root cause was included in the incident report.",
  ],
  acceptanceCriteria: [
    "Identify the source of duplicate processing.",
    "Verify the remediation against payment redelivery.",
    "Record independent test and review evidence.",
  ],
};

export const FULFILLMENT_DELAY: JiraIssue = {
  key: "KAN-6",
  project: "KAN",
  title: "UAE fulfillment status delayed after carrier handoff",
  status: "To Do",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:21.515+08:00",
  labels: ["fictional-data", "fulfillment", "nirbhaya-demo", "uae"],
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

export const REFUND_WEBHOOK_DELAY: JiraIssue = {
  key: "KAN-4",
  project: "KAN",
  title: "Refund webhook remains pending after gateway acknowledgement",
  status: "To Do",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:21.192+08:00",
  labels: ["fictional-data", "nirbhaya-demo", "payments", "refunds", "webhook"],
  description:
    "Some acknowledged refunds remain pending until the next reconciliation cycle.",
  initialObservations: [
    "Gateway refund IDs are present.",
    "The issue does not alter inventory reservations.",
  ],
  acceptanceCriteria: [
    "Measure acknowledgement-to-status latency.",
    "Confirm reconciliation updates all affected refunds.",
  ],
};

export const CARRIER_WEBHOOK_TIMEOUT: JiraIssue = {
  key: "KAN-8",
  project: "KAN",
  title: "Carrier webhook signature validation intermittently times out",
  status: "To Do",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:21.781+08:00",
  labels: ["carrier", "fictional-data", "nirbhaya-demo", "reliability", "webhook"],
  description:
    "A subset of carrier callbacks time out during signature validation and retry later.",
  initialObservations: [
    "Retries eventually succeed.",
    "No payment or inventory inconsistency has been observed.",
  ],
  acceptanceCriteria: [
    "Profile signature validation latency.",
    "Keep validation fail-closed while reducing timeout retries.",
  ],
};

export const CATALOG_IMAGE_DELAY: JiraIssue = {
  key: "KAN-5",
  project: "KAN",
  title: "Studio product imagery intermittently missing in UK catalog",
  status: "To Do",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:21.266+08:00",
  labels: ["catalog", "fictional-data", "nirbhaya-demo", "uk"],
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

export const LOW_STOCK_ALERT_DELAY: JiraIssue = {
  key: "KAN-3",
  project: "KAN",
  title: "Low-stock alert delayed for Atelier warehouse transfers",
  status: "To Do",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:21.035+08:00",
  labels: ["alerts", "atelier", "fictional-data", "inventory", "nirbhaya-demo"],
  description:
    "Low-stock alerts for warehouse transfers can arrive after the replenishment window.",
  initialObservations: [
    "The inventory ledger remains internally consistent.",
    "Only alert delivery is delayed.",
  ],
  acceptanceCriteria: [
    "Measure alert lag.",
    "Verify transfer processing remains unchanged.",
  ],
};

export const SEARCH_FACET_STALENESS: JiraIssue = {
  key: "KAN-7",
  project: "KAN",
  title: "Adorn search facets briefly show stale collection counts",
  status: "To Do",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:18:21.717+08:00",
  labels: ["adorn", "catalog", "fictional-data", "nirbhaya-demo", "search"],
  description:
    "Collection counts can lag product publication for several minutes.",
  initialObservations: [
    "Checkout and product availability are unaffected.",
    "Counts converge after the search index refresh.",
  ],
  acceptanceCriteria: [
    "Confirm the indexing delay.",
    "Document the expected convergence window.",
  ],
};

export const JIRA_ISSUES: ReadonlyMap<string, JiraIssue> = new Map(
  [
    INTERVIEW_INCIDENT,
    REHEARSAL_INCIDENT,
    REFUND_WEBHOOK_DELAY,
    CARRIER_WEBHOOK_TIMEOUT,
    FULFILLMENT_DELAY,
    LOW_STOCK_ALERT_DELAY,
    CATALOG_IMAGE_DELAY,
    SEARCH_FACET_STALENESS,
  ].map((issue) => [issue.key, issue]),
);

export const JIRA_ISSUE_KEY = INTERVIEW_INCIDENT.key;
