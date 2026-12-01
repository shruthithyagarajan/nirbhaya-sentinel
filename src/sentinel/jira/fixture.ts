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
  title: "Paid orders reserve inventory twice after provider retry — interview occurrence",
  status: "To Do",
  priority: "Highest",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:10.807+08:00",
  labels: ["fictional-data", "interview-occurrence", "inventory", "multi-brand", "nirbhaya-demo", "payments", "production-incident", "shared-commerce"],
  description:
    "Paid one-unit orders for Studio apparel, Adorn jewelry, and Atelier handbags produce " +
    "unexpected additional inventory reservations after payment-provider retries.",
  initialObservations: [
    "The provider reports one stable payment event and payment ID per order.",
    "The confirmations can arrive through multiple delivery attempts.",
    "Available-to-sell stock is understated and reserved stock is overstated.",
    "The symptom appears across all three brands on shared commerce services.",
    "Root cause has not been established.",
  ],
  acceptanceCriteria: [
    "Establish the root cause from repository evidence, not ticket assumptions.",
    "Recommend the smallest safe remediation.",
    "Preserve same-delivery replay and conflicting-payment behavior.",
    "Verify one reservation per stable payment event across all three brands.",
    "Record independent test, CI, and Bugbot review evidence.",
  ],
};

/** Rehearsal occurrence of the same symptom, retained as a completed record. */
export const REHEARSAL_INCIDENT: JiraIssue = {
  key: "KAN-1",
  project: "KAN",
  title: "Duplicate stock reservations after payment retry across three brands — rehearsal occurrence",
  status: "To Do",
  priority: "Highest",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:10.859+08:00",
  labels: ["fictional-data", "inventory", "multi-brand", "nirbhaya-demo", "payments", "production-incident", "rehearsal-occurrence", "shared-commerce"],
  description:
    "Paid one-unit orders for a Studio apparel item, an Adorn jewelry item, and an Atelier " +
    "handbag each show two inventory reservations after a payment-provider retry.",
  initialObservations: [
    "The provider reports one stable payment event and payment ID per order.",
    "Each event arrived through more than one delivery attempt.",
    "Available-to-sell stock is understated and reserved stock is overstated.",
    "The symptom crosses all three storefronts on the shared commerce platform.",
    "Root cause has not been established.",
  ],
  acceptanceCriteria: [
    "Establish the root cause from repository evidence, not ticket assumptions.",
    "Recommend the smallest safe remediation.",
    "Preserve same-delivery replay and conflicting-payment behavior.",
    "Verify one reservation per stable payment event across all three brands.",
    "Record independent test and review evidence.",
  ],
};

export const FULFILLMENT_DELAY: JiraIssue = {
  key: "KAN-6",
  project: "KAN",
  title: "Atelier leather-goods shipment status delayed after UAE carrier handoff",
  status: "To Do",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:11.214+08:00",
  labels: ["atelier", "carrier", "fictional-data", "fulfillment", "handbags", "leather-goods", "nirbhaya-demo", "uae"],
  description:
    "Some Atelier handbag and leather-goods orders in the UAE remain dispatched after carrier acceptance.",
  initialObservations: [
    "Warehouse handoff and carrier acceptance are recorded.",
    "Carrier status callbacks arrive later than the normal service-level objective.",
    "Payment and inventory commitments remain consistent.",
  ],
  acceptanceCriteria: [
    "Measure carrier-handoff-to-status-update latency.",
    "Confirm delayed orders transition to in_transit exactly once.",
    "Keep customer-facing delivery estimates accurate during callback delays.",
  ],
};

export const REFUND_WEBHOOK_DELAY: JiraIssue = {
  key: "KAN-4",
  project: "KAN",
  title: "UK refund remains pending in ERP after gateway acknowledgement",
  status: "To Do",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:11.021+08:00",
  labels: ["erp", "fictional-data", "finance", "nirbhaya-demo", "payments", "reconciliation", "refunds", "uk"],
  description:
    "Some UK refunds acknowledged by the payment gateway remain pending in ERP until finance reconciliation.",
  initialObservations: [
    "Gateway refund IDs and successful acknowledgements are present.",
    "Customer orders and inventory reservations are unchanged.",
    "The delay is between payment processing and finance reporting.",
  ],
  acceptanceCriteria: [
    "Measure gateway-acknowledgement-to-ERP-posting latency.",
    "Confirm reconciliation updates all affected refunds exactly once.",
    "Provide customer support with a reliable status source.",
  ],
};

export const CHECKOUT_ADDRESS_RETRY: JiraIssue = {
  key: "KAN-8",
  project: "KAN",
  title: "India checkout address-validation retries delay order creation",
  status: "To Do",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:09.983+08:00",
  labels: ["checkout", "commerce", "customer-experience", "fictional-data", "india", "nirbhaya-demo", "oms", "provider-retry"],
  description:
    "Some India storefront checkouts pause before order creation when address validation retries.",
  initialObservations: [
    "The cart and customer profile remain available.",
    "No payment capture occurs before the OMS order is created.",
    "Retried validation eventually succeeds for most affected checkouts.",
  ],
  acceptanceCriteria: [
    "Measure validation retry latency and abandonment impact.",
    "Prevent duplicate OMS orders when a retry succeeds.",
    "Preserve a consistent checkout status for customer support.",
  ],
};

export const CATALOG_IMAGE_DELAY: JiraIssue = {
  key: "KAN-5",
  project: "KAN",
  title: "Studio seasonal apparel imagery missing from UK storefront variants",
  status: "To Do",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:10.858+08:00",
  labels: ["apparel", "catalog", "fictional-data", "merchandising", "nirbhaya-demo", "storefront", "studio", "uk"],
  description:
    "New Studio seasonal apparel can appear on the UK storefront before image variants finish publishing.",
  initialObservations: [
    "Product details, price, and checkout remain available.",
    "The issue is limited to newly published apparel styles.",
    "Other markets receive the complete image set after publication finishes.",
  ],
  acceptanceCriteria: [
    "Identify the image-publication ordering gap.",
    "Show a branded placeholder until required variants are available.",
    "Verify publication behavior across desktop and mobile breakpoints.",
  ],
};

export const ATELIER_AVAILABILITY_DELAY: JiraIssue = {
  key: "KAN-3",
  project: "KAN",
  title: "Atelier handbag availability update delayed after warehouse allocation",
  status: "To Do",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:09.860+08:00",
  labels: ["atelier", "fictional-data", "fulfillment", "handbags", "inventory", "nirbhaya-demo", "oms", "uae"],
  description:
    "Available-to-sell stock for Atelier handbags updates late after OMS allocation for UAE orders.",
  initialObservations: [
    "Warehouse allocation succeeds and the order remains fulfillable.",
    "The delay affects storefront availability, not reservation counts.",
    "Payment state is consistent.",
  ],
  acceptanceCriteria: [
    "Measure allocation-to-availability latency.",
    "Confirm the inventory ledger and fulfillment commitment remain consistent.",
    "Restore availability updates within the agreed operating window.",
  ],
};

export const SEARCH_FACET_STALENESS: JiraIssue = {
  key: "KAN-7",
  project: "KAN",
  title: "Adorn gemstone and material filters stale after India catalog publish",
  status: "To Do",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:10.029+08:00",
  labels: ["adorn", "catalog", "fictional-data", "india", "jewelry", "merchandising", "nirbhaya-demo", "search"],
  description:
    "New Adorn jewelry appears in India before gemstone, metal, and material facets refresh.",
  initialObservations: [
    "Product pages contain the correct detailed attributes.",
    "Checkout and stock availability are unaffected.",
    "Search facets converge after the catalog index refresh.",
  ],
  acceptanceCriteria: [
    "Confirm the catalog-publication-to-indexing delay.",
    "Preserve detailed jewelry attributes during indexing.",
    "Document and monitor the expected facet-convergence window.",
  ],
};

export const JIRA_ISSUES: ReadonlyMap<string, JiraIssue> = new Map(
  [
    INTERVIEW_INCIDENT,
    REHEARSAL_INCIDENT,
    REFUND_WEBHOOK_DELAY,
    CHECKOUT_ADDRESS_RETRY,
    FULFILLMENT_DELAY,
    ATELIER_AVAILABILITY_DELAY,
    CATALOG_IMAGE_DELAY,
    SEARCH_FACET_STALENESS,
  ].map((issue) => [issue.key, issue]),
);

export const JIRA_ISSUE_KEY = INTERVIEW_INCIDENT.key;
