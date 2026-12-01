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

/** Rehearsal occurrence of the same symptom, retained as a completed record. */
export const PAY_1038: JiraIssue = {
  key: "PAY-1038",
  project: "NIRBHAYA",
  title: "Inventory over-reserved after successful payment retry",
  status: "Done",
  priority: "Critical",
  assignee: "Payments Engineering",
  updatedAt: "2026-12-01T18:20:00.000Z",
  labels: ["production-incident", "payments", "inventory", "rehearsal-occurrence"],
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

export const PAY_1036: JiraIssue = {
  key: "PAY-1036",
  project: "NIRBHAYA",
  title: "Refund webhook remains pending after gateway acknowledgement",
  status: "Open",
  priority: "High",
  assignee: "Payments Engineering",
  updatedAt: "2026-11-30T14:10:00.000Z",
  labels: ["payments", "refunds", "webhook"],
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

export const INT_552: JiraIssue = {
  key: "INT-552",
  project: "NIRBHAYA",
  title: "Carrier webhook signature validation intermittently times out",
  status: "Open",
  priority: "High",
  assignee: "Platform Integrations",
  updatedAt: "2026-11-30T12:45:00.000Z",
  labels: ["webhook", "carrier", "reliability"],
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

export const INV_224: JiraIssue = {
  key: "INV-224",
  project: "NIRBHAYA",
  title: "Low-stock alert delayed for Atelier warehouse transfers",
  status: "Open",
  priority: "Medium",
  assignee: "Inventory Platform",
  updatedAt: "2026-11-29T16:30:00.000Z",
  labels: ["inventory", "atelier", "alerts"],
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

export const CAT_321: JiraIssue = {
  key: "CAT-321",
  project: "NIRBHAYA",
  title: "Adorn search facets briefly show stale collection counts",
  status: "Open",
  priority: "Low",
  assignee: "Catalog Experience",
  updatedAt: "2026-11-29T15:05:00.000Z",
  labels: ["catalog", "adorn", "search"],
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
    PAY_1042,
    PAY_1038,
    PAY_1036,
    INT_552,
    ORD_886,
    INV_224,
    CAT_317,
    CAT_321,
  ].map((issue) => [issue.key, issue]),
);

export const JIRA_ISSUE_KEY = PAY_1042.key;
