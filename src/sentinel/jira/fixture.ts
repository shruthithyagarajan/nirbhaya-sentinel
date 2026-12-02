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
  updatedAt: "2026-12-02T05:36:08.415+08:00",
  labels: ["interview-occurrence", "inventory", "multi-brand", "payments", "production-incident", "shared-commerce"],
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
  updatedAt: "2026-12-02T05:36:08.237+08:00",
  labels: ["inventory", "multi-brand", "payments", "production-incident", "rehearsal-occurrence", "shared-commerce"],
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
  status: "In Progress",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:11.214+08:00",
  labels: ["atelier", "carrier", "fulfillment", "handbags", "leather-goods", "uae"],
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
  status: "Done",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:11.021+08:00",
  labels: ["erp", "finance", "payments", "reconciliation", "refunds", "uk"],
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
  status: "In Review",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:09.983+08:00",
  labels: ["checkout", "commerce", "customer-experience", "india", "oms", "provider-retry"],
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
  status: "In Review",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:10.858+08:00",
  labels: ["apparel", "catalog", "merchandising", "storefront", "studio", "uk"],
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
  status: "In Progress",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:09.860+08:00",
  labels: ["atelier", "fulfillment", "handbags", "inventory", "oms", "uae"],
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
  status: "Done",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:26:10.029+08:00",
  labels: ["adorn", "catalog", "india", "jewelry", "merchandising", "search"],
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

export const UK_SETTLEMENT_RECONCILIATION: JiraIssue = {
  key: "KAN-9",
  project: "KAN",
  title: "Reconcile UK payment settlement exports with ERP journal totals",
  status: "Done",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:09.000+08:00",
  labels: ["erp", "finance", "payments", "reconciliation", "reporting", "uk"],
  description:
    "Finance needs a repeatable comparison between UK provider settlements and ERP journals.",
  initialObservations: [
    "Settlement and payment references are available.",
    "Rounding variances need separate reporting.",
  ],
  acceptanceCriteria: [
    "Match records by settlement and payment references.",
    "Produce an auditable daily reconciliation summary.",
  ],
};

export const CHECKOUT_TAX_RECALCULATION: JiraIssue = {
  key: "KAN-10",
  project: "KAN",
  title: "US checkout tax total recalculates incorrectly after promotion removal",
  status: "In Progress",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:10.000+08:00",
  labels: ["checkout", "pricing", "promotions", "tax", "us"],
  description:
    "US checkout can retain a pre-removal tax total after a promotion is removed.",
  initialObservations: [
    "Cart line prices are correct.",
    "The mismatch appears before OMS order creation.",
  ],
  acceptanceCriteria: [
    "Recalculate tax from the final promotional state.",
    "Keep checkout and OMS totals consistent.",
  ],
};

export const DELIVERY_PROMISE_MESSAGING: JiraIssue = {
  key: "KAN-11",
  project: "KAN",
  title: "Add market-specific delivery promise messaging to brand storefronts",
  status: "In Progress",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:11.000+08:00",
  labels: ["customer-experience", "fulfillment", "localization", "multi-brand", "storefront"],
  description:
    "The three storefronts need delivery promises tailored to the US, UK, India, and UAE.",
  initialObservations: [
    "Fulfillment capabilities vary by market.",
    "Checkout and post-purchase messaging must remain consistent.",
  ],
  acceptanceCriteria: [
    "Source estimates from fulfillment capabilities.",
    "Support market-specific copy and cutoff times.",
  ],
};

export const ADORN_FRAUD_REVIEW: JiraIssue = {
  key: "KAN-12",
  project: "KAN",
  title: "Adorn high-value jewelry order skips manual fraud-review threshold",
  status: "In Review",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:12.000+08:00",
  labels: ["adorn", "fraud", "jewelry", "payments", "risk", "us"],
  description:
    "Some high-value US Adorn orders proceed without the configured manual review.",
  initialObservations: [
    "Payment authorization succeeds.",
    "The order value should require review before allocation.",
  ],
  acceptanceCriteria: [
    "Apply the review threshold consistently.",
    "Record an auditable review decision.",
  ],
};

export const CRM_ORDER_LOOKUP: JiraIssue = {
  key: "KAN-13",
  project: "KAN",
  title: "Add cross-brand order lookup to customer-service CRM",
  status: "In Progress",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:13.000+08:00",
  labels: ["crm", "customer-data", "customer-support", "multi-brand", "orders"],
  description:
    "Support agents need one CRM view for Studio, Adorn, and Atelier orders.",
  initialObservations: [
    "Order context is currently split by storefront.",
    "Payment credentials must not be exposed.",
  ],
  acceptanceCriteria: [
    "Search by customer identifier and order number.",
    "Respect market and customer-data access controls.",
  ],
};

export const STUDIO_AVAILABILITY_CACHE: JiraIssue = {
  key: "KAN-14",
  project: "KAN",
  title: "Studio size availability cache stale during seasonal collection launch",
  status: "In Progress",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:14.000+08:00",
  labels: ["apparel", "cache", "inventory", "merchandising", "storefront", "studio"],
  description:
    "Studio size options can remain available briefly after stock reaches zero.",
  initialObservations: [
    "The issue is most visible during seasonal launch traffic.",
    "The inventory service has the current quantity.",
  ],
  acceptanceCriteria: [
    "Invalidate availability by SKU and size.",
    "Preserve storefront performance during launches.",
  ],
};

export const CARRIER_EVENT_STANDARDIZATION: JiraIssue = {
  key: "KAN-15",
  project: "KAN",
  title: "Standardize carrier tracking event names across UK and UAE integrations",
  status: "Done",
  priority: "Low",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:15.000+08:00",
  labels: ["carrier", "fulfillment", "integrations", "oms", "uae", "uk"],
  description:
    "UK and UAE carrier integrations use different names for equivalent shipment milestones.",
  initialObservations: [
    "Source carrier detail must remain available.",
    "OMS requires canonical tracking states.",
  ],
  acceptanceCriteria: [
    "Map each carrier event to a canonical state.",
    "Document retry and out-of-order behavior.",
  ],
};

export const FINANCE_RECONCILIATION_DASHBOARD: JiraIssue = {
  key: "KAN-16",
  project: "KAN",
  title: "Add payment-to-order reconciliation dashboard for finance operations",
  status: "To Do",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:16.000+08:00",
  labels: ["erp", "finance", "orders", "payments", "reporting"],
  description:
    "Finance needs a shared view of payments, OMS orders, refunds, and reservation exceptions.",
  initialObservations: [
    "Stable payment and order identifiers are available.",
    "Exceptions need brand and market context.",
  ],
  acceptanceCriteria: [
    "Reconcile payment and order identifiers.",
    "Provide exportable evidence without exposing credentials.",
  ],
};

export const UAE_CANCELLATION_ALLOCATION: JiraIssue = {
  key: "KAN-17",
  project: "KAN",
  title: "UAE order cancellation releases Atelier allocation after excessive delay",
  status: "To Do",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:17.000+08:00",
  labels: ["atelier", "cancellation", "fulfillment", "inventory", "oms", "uae"],
  description:
    "Cancelled UAE Atelier orders can retain handbag allocations beyond the release window.",
  initialObservations: [
    "The order is cancelled in OMS.",
    "Inventory returns to available-to-sell late.",
  ],
  acceptanceCriteria: [
    "Release eligible allocations exactly once.",
    "Preserve fulfillment history for audit.",
  ],
};

export const CRM_GUEST_DUPLICATE: JiraIssue = {
  key: "KAN-18",
  project: "KAN",
  title: "Guest checkout conversion creates duplicate CRM customer profile",
  status: "Done",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:18.000+08:00",
  labels: ["checkout", "crm", "customer-data", "identity", "multi-brand"],
  description:
    "Converting a guest checkout can create a second CRM profile for an existing customer.",
  initialObservations: [
    "The order remains valid.",
    "Cross-brand order history becomes split across profiles.",
  ],
  acceptanceCriteria: [
    "Match profiles using verified identity attributes.",
    "Avoid unsafe merges when identity confidence is low.",
  ],
};

export const WEBHOOK_SECRET_ROTATION: JiraIssue = {
  key: "KAN-19",
  project: "KAN",
  title: "Rotate payment webhook signing secret across storefront environments",
  status: "In Review",
  priority: "Medium",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:19.000+08:00",
  labels: ["payments", "platform", "security", "webhook"],
  description:
    "The payment webhook signing secret requires rotation without dropping valid callbacks.",
  initialObservations: [
    "Development, staging, and production use separate configuration.",
    "An overlap window is required.",
  ],
  acceptanceCriteria: [
    "Support old and new secrets during the overlap.",
    "Remove the retired secret after verification.",
  ],
};

export const INDIA_SETTLEMENT_ROUNDING: JiraIssue = {
  key: "KAN-20",
  project: "KAN",
  title: "ERP currency conversion rounds India settlement variance incorrectly",
  status: "To Do",
  priority: "High",
  assignee: "Unassigned",
  updatedAt: "2026-12-02T05:38:20.000+08:00",
  labels: ["erp", "finance", "india", "payments", "reconciliation"],
  description:
    "INR settlement variances are rounded inconsistently between payment reports and ERP.",
  initialObservations: [
    "Settled customer charges are correct.",
    "The mismatch affects finance reconciliation.",
  ],
  acceptanceCriteria: [
    "Apply the approved precision and rounding policy.",
    "Preserve source and converted amounts for audit.",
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
    UK_SETTLEMENT_RECONCILIATION,
    CHECKOUT_TAX_RECALCULATION,
    DELIVERY_PROMISE_MESSAGING,
    ADORN_FRAUD_REVIEW,
    CRM_ORDER_LOOKUP,
    STUDIO_AVAILABILITY_CACHE,
    CARRIER_EVENT_STANDARDIZATION,
    FINANCE_RECONCILIATION_DASHBOARD,
    UAE_CANCELLATION_ALLOCATION,
    CRM_GUEST_DUPLICATE,
    WEBHOOK_SECRET_ROTATION,
    INDIA_SETTLEMENT_ROUNDING,
  ].map((issue) => [issue.key, issue]),
);

export const JIRA_ISSUE_KEY = INTERVIEW_INCIDENT.key;
