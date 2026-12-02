export interface JiraIssue {
  readonly key: string;
  readonly project: string;
  readonly title: string;
  readonly status: "To Do" | "In Progress" | "In Review" | "Done";
  readonly priority: "Critical" | "High" | "Medium" | "Low";
  readonly assignee: string;
  readonly updatedAt: string;
  readonly labels: readonly string[];
  readonly description: string;
  readonly initialObservations: readonly string[];
  readonly acceptanceCriteria: readonly string[];
}

/**
 * Rehearsal occurrence. Same customer-visible failure as KAN-2, with a
 * different order, time, and provider reference. The ticket does not state
 * the root cause.
 */
export const KAN_1: JiraIssue = {
  key: "KAN-1",
  project: "KAN",
  title: "Duplicate inventory reservations after a Studio payment confirmation retry",
  status: "To Do",
  priority: "Critical",
  assignee: "Payments Engineering",
  updatedAt: "2026-12-01T18:40:00.000Z",
  labels: ["payments", "inventory", "studio"],
  description:
    "Nirbhaya Studio order NS-18421, a US linen kurta, shows two inventory reservations " +
    "after the payment provider retried the confirmation. The customer was charged once. " +
    "Provider reference del_ns_18421_b. First observed 2026-12-01 18:12 UTC. " +
    "The cause has not been established.",
  initialObservations: [
    "The payment provider reports one successful charge for order NS-18421.",
    "The order shows two inventory reservations for one linen kurta.",
    "A later provider delivery reference differs from the first attempt.",
    "Studio store associates see the unit as unavailable to another customer.",
  ],
  acceptanceCriteria: [
    "Identify why this order reserved inventory more than once.",
    "Recommend a remediation that does not change the payment amount.",
    "Verify that a repeated payment confirmation cannot reserve inventory twice.",
    "Preserve the current behavior when the same confirmation is replayed unchanged.",
    "Preserve rejection when a second, different payment arrives for a paid order.",
  ],
};

/**
 * Friday interview occurrence. Independent order, timestamp, and provider
 * reference. Same symptom and acceptance criteria as KAN-1, and still open.
 */
export const KAN_2: JiraIssue = {
  key: "KAN-2",
  project: "KAN",
  title: "Duplicate inventory reservations after an Atelier payment confirmation retry",
  status: "To Do",
  priority: "Critical",
  assignee: "Payments Engineering",
  updatedAt: "2026-12-02T09:15:00.000Z",
  labels: ["payments", "inventory", "atelier"],
  description:
    "Nirbhaya Atelier order AT-22018, a UAE leather tote, shows two inventory reservations " +
    "after the payment provider retried the confirmation. The customer was charged once. " +
    "Provider reference del_at_22018_b. First observed 2026-12-02 08:47 UTC. " +
    "The cause has not been established.",
  initialObservations: [
    "The payment provider reports one successful charge for order AT-22018.",
    "The order shows two inventory reservations for one leather tote.",
    "A later provider delivery reference differs from the first attempt.",
    "The Dubai boutique shows the tote as unavailable.",
  ],
  acceptanceCriteria: [
    "Identify why this order reserved inventory more than once.",
    "Recommend a remediation that does not change the payment amount.",
    "Verify that a repeated payment confirmation cannot reserve inventory twice.",
    "Preserve the current behavior when the same confirmation is replayed unchanged.",
    "Preserve rejection when a second, different payment arrives for a paid order.",
  ],
};

export const KAN_3: JiraIssue = {
  key: "KAN-3",
  project: "KAN",
  title: "Adorn return authorization stuck after a UK boutique drop-off",
  status: "In Progress",
  priority: "High",
  assignee: "Refunds",
  updatedAt: "2026-11-26T10:15:00.000Z",
  labels: ["refunds", "adorn", "uk"],
  description:
    "A gold ring returned at the London boutique remains in return-pending and has not " +
    "issued a refund to the original tender.",
  initialObservations: [
    "The associate scanned the return on 2026-11-25.",
    "The refund has not appeared on the customer's statement.",
  ],
  acceptanceCriteria: [
    "Show why the return authorization did not advance.",
    "Confirm the refund amount matches the captured ring price.",
  ],
};

export const KAN_4: JiraIssue = {
  key: "KAN-4",
  project: "KAN",
  title: "Studio US checkout rounds multi-quantity linen sets incorrectly",
  status: "In Review",
  priority: "High",
  assignee: "Tax",
  updatedAt: "2026-11-28T15:40:00.000Z",
  labels: ["checkout", "studio", "us"],
  description:
    "A two-piece linen set in the US checkout shows a tax total that is one cent higher " +
    "than the sum of the line taxes.",
  initialObservations: [
    "The mismatch appears only when quantity is greater than one.",
    "Single-unit kurta orders calculate correctly.",
  ],
  acceptanceCriteria: [
    "Make the order tax equal the sum of rounded line taxes.",
    "Add a checkout example for a two-unit linen set.",
  ],
};

export const KAN_5: JiraIssue = {
  key: "KAN-5",
  project: "KAN",
  title: "Atelier UAE orders stay dispatched after carrier handoff",
  status: "To Do",
  priority: "High",
  assignee: "Fulfillment Platform",
  updatedAt: "2026-11-30T11:05:00.000Z",
  labels: ["fulfillment", "atelier", "uae"],
  description:
    "A subset of Atelier orders remain in dispatched after the UAE carrier accepts the package.",
  initialObservations: [
    "The carrier scan exists in the carrier portal.",
    "No payment or inventory inconsistency has been reported on these orders.",
  ],
  acceptanceCriteria: [
    "Measure how long the handoff status lags the carrier scan.",
    "Confirm delayed orders eventually move to in transit.",
  ],
};

export const KAN_6: JiraIssue = {
  key: "KAN-6",
  project: "KAN",
  title: "Studio UK catalog omits images on newly published kurtas",
  status: "In Progress",
  priority: "Medium",
  assignee: "Catalog Experience",
  updatedAt: "2026-11-25T18:20:00.000Z",
  labels: ["catalog", "studio", "uk"],
  description:
    "Some UK catalog requests return a newly published kurta before the responsive image set is available.",
  initialObservations: [
    "The product title, price, and add-to-bag action still render.",
    "The image appears after a later refresh.",
  ],
  acceptanceCriteria: [
    "Identify the image publication race.",
    "Show a placeholder until every variant is available.",
  ],
};

export const KAN_7: JiraIssue = {
  key: "KAN-7",
  project: "KAN",
  title: "Adorn gift-wrap SKU did not decrement on-hand quantity",
  status: "Done",
  priority: "Medium",
  assignee: "Store Operations",
  updatedAt: "2026-11-18T09:40:00.000Z",
  labels: ["inventory", "adorn", "in"],
  description:
    "Gift wrap added in the India boutique was charged but the wrap SKU on-hand count stayed unchanged. The stock adjustment has shipped.",
  initialObservations: [
    "The wrap fee appeared on the receipt.",
    "The wrap SKU count was corrected by the inventory adjustment.",
  ],
  acceptanceCriteria: [
    "Confirm new gift-wrap orders decrement the wrap SKU.",
    "Leave the completed adjustment in place.",
  ],
};

export const KAN_8: JiraIssue = {
  key: "KAN-8",
  project: "KAN",
  title: "Studio US payment webhook rejects a rotated provider signature",
  status: "To Do",
  priority: "Medium",
  assignee: "Payments Engineering",
  updatedAt: "2026-11-27T13:45:00.000Z",
  labels: ["webhooks", "payments", "studio"],
  description:
    "Sandbox payment webhooks for the US Studio merchant started failing signature checks after the provider rotated the signing secret.",
  initialObservations: [
    "Production webhooks signed with the current secret still succeed.",
    "The sandbox secret in the configuration dashboard shows the previous value.",
  ],
  acceptanceCriteria: [
    "Accept webhooks signed with the rotated sandbox secret.",
    "Reject webhooks signed with the retired secret.",
  ],
};

export const KAN_9: JiraIssue = {
  key: "KAN-9",
  project: "KAN",
  title: "Atelier size guide is truncated on the mobile product page",
  status: "In Review",
  priority: "Low",
  assignee: "Catalog Experience",
  updatedAt: "2026-11-20T12:00:00.000Z",
  labels: ["catalog", "atelier"],
  description:
    "The Atelier size guide on small screens cuts off the last two rows of the leather-goods measurements.",
  initialObservations: [
    "Desktop and tablet layouts show the full table.",
    "The product can still be added to bag.",
  ],
  acceptanceCriteria: [
    "Show the full measurement table at the narrow breakpoint.",
    "Keep the current desktop layout.",
  ],
};

export const KAN_10: JiraIssue = {
  key: "KAN-10",
  project: "KAN",
  title: "Studio loyalty points were applied twice on a cancelled order",
  status: "Done",
  priority: "Low",
  assignee: "Clienteling",
  updatedAt: "2026-11-16T15:05:00.000Z",
  labels: ["studio", "checkout"],
  description:
    "Cancelling a Studio order returned loyalty points twice. The ledger correction has been released.",
  initialObservations: [
    "The customer balance was high by the order's point value.",
    "The correction entry has been posted.",
  ],
  acceptanceCriteria: [
    "Confirm a cancelled order returns points once.",
    "Keep the posted correction.",
  ],
};

export const KAN_11: JiraIssue = {
  key: "KAN-11",
  project: "KAN",
  title: "Adorn split-tender refund does not return the store-credit portion",
  status: "In Progress",
  priority: "High",
  assignee: "Refunds",
  updatedAt: "2026-12-01T16:20:00.000Z",
  labels: ["refunds", "adorn"],
  description:
    "When an Adorn order was paid with card plus store credit, the refund returns the card amount and leaves the store credit outstanding.",
  initialObservations: [
    "The card portion matches the captured card amount.",
    "The store-credit ledger still shows the original redemption.",
  ],
  acceptanceCriteria: [
    "Return both tenders for a full refund.",
    "Leave a partial refund allocated to the tender the associate selects.",
  ],
};

export const KAN_12: JiraIssue = {
  key: "KAN-12",
  project: "KAN",
  title: "Studio wholesale inventory sync lags for US doors",
  status: "To Do",
  priority: "Medium",
  assignee: "Store Operations",
  updatedAt: "2026-11-28T09:00:00.000Z",
  labels: ["inventory", "studio", "us"],
  description:
    "Wholesale buyers see US door inventory that is about an hour behind the retail available-to-sell count.",
  initialObservations: [
    "The retail product page updates immediately after a sale.",
    "The wholesale portal catches up on the next hourly file.",
  ],
  acceptanceCriteria: [
    "Measure the current lag across US doors.",
    "Propose a sync cadence that stays within fifteen minutes.",
  ],
};

export const KAN_13: JiraIssue = {
  key: "KAN-13",
  project: "KAN",
  title: "Atelier monogram lead time is missing at checkout",
  status: "In Review",
  priority: "Medium",
  assignee: "Checkout",
  updatedAt: "2026-11-29T17:30:00.000Z",
  labels: ["checkout", "atelier"],
  description:
    "Personalized Atelier totes do not show the additional monogram production days on the checkout delivery estimate.",
  initialObservations: [
    "The product page states the monogram lead time.",
    "Checkout shows the standard tote delivery window.",
  ],
  acceptanceCriteria: [
    "Add the monogram days to the checkout estimate.",
    "Leave non-personalized totes on the standard window.",
  ],
};

export const KAN_14: JiraIssue = {
  key: "KAN-14",
  project: "KAN",
  title: "Studio lookbook publish left a draft price visible in the US",
  status: "Done",
  priority: "High",
  assignee: "Catalog Experience",
  updatedAt: "2026-11-19T13:25:00.000Z",
  labels: ["catalog", "studio", "us"],
  description:
    "A scheduled Studio lookbook briefly showed a draft price for the linen kurta. The published price has been restored.",
  initialObservations: [
    "The draft price was visible for less than ten minutes.",
    "Orders placed in that window were adjusted.",
  ],
  acceptanceCriteria: [
    "Confirm the live price matches the approved price list.",
    "Keep the customer adjustments that already posted.",
  ],
};

export const KAN_15: JiraIssue = {
  key: "KAN-15",
  project: "KAN",
  title: "Adorn associate app shows a stale India rupee price",
  status: "To Do",
  priority: "Low",
  assignee: "Clienteling",
  updatedAt: "2026-11-22T08:30:00.000Z",
  labels: ["adorn", "in"],
  description:
    "The boutique associate app in India can show yesterday's gold-ring price until the associate signs in again.",
  initialObservations: [
    "The customer-facing product page shows the current price.",
    "Signing out and back in refreshes the associate app.",
  ],
  acceptanceCriteria: [
    "Refresh the associate price when the price list changes.",
    "Keep the customer-facing price path unchanged.",
  ],
};

export const KAN_16: JiraIssue = {
  key: "KAN-16",
  project: "KAN",
  title: "Studio UK return window is one day shorter than the policy",
  status: "In Progress",
  priority: "Medium",
  assignee: "Refunds",
  updatedAt: "2026-12-01T12:00:00.000Z",
  labels: ["refunds", "studio", "uk"],
  description:
    "UK Studio orders become ineligible for return on the 29th day even though the published policy is 30 days.",
  initialObservations: [
    "US orders still follow the 30-day window.",
    "The eligibility date appears to use the dispatch date rather than delivery.",
  ],
  acceptanceCriteria: [
    "Count the UK window from delivery.",
    "Show the eligibility date the associate sees.",
  ],
};

export const KAN_17: JiraIssue = {
  key: "KAN-17",
  project: "KAN",
  title: "Atelier lookbook video does not start in Safari",
  status: "In Review",
  priority: "Low",
  assignee: "Catalog Experience",
  updatedAt: "2026-11-24T16:00:00.000Z",
  labels: ["catalog", "atelier"],
  description:
    "The Atelier homepage lookbook video stays on the poster frame in current Safari versions.",
  initialObservations: [
    "Chrome and the iOS app play the same asset.",
    "The poster image and shop-the-look links still work.",
  ],
  acceptanceCriteria: [
    "Start playback from the poster control in Safari.",
    "Keep the current asset for other browsers.",
  ],
};

export const KAN_18: JiraIssue = {
  key: "KAN-18",
  project: "KAN",
  title: "Carrier sandbox webhooks exceeded the fulfillment rate limit",
  status: "Done",
  priority: "Medium",
  assignee: "Fulfillment Platform",
  updatedAt: "2026-11-21T11:10:00.000Z",
  labels: ["webhooks", "fulfillment"],
  description:
    "A carrier sandbox replay sent status webhooks faster than the fulfillment intake allowed. The rate-limit change has shipped.",
  initialObservations: [
    "Production carrier volume was unaffected.",
    "Sandbox replays now queue instead of failing the intake.",
  ],
  acceptanceCriteria: [
    "Confirm a sandbox replay no longer drops status events.",
    "Keep the production rate limit.",
  ],
};

export const KAN_19: JiraIssue = {
  key: "KAN-19",
  project: "KAN",
  title: "Studio preorder deposit is not released when confirmation is late",
  status: "To Do",
  priority: "High",
  assignee: "Payments Engineering",
  updatedAt: "2026-12-02T08:05:00.000Z",
  labels: ["payments", "studio"],
  description:
    "A Studio preorder deposit stays authorized when the balance confirmation arrives after the stated release window.",
  initialObservations: [
    "The customer still has the deposit hold on the card.",
    "The order remains in awaiting-balance.",
  ],
  acceptanceCriteria: [
    "Release or capture the deposit according to the preorder policy.",
    "Show the associate which clock expired.",
  ],
};

export const KAN_20: JiraIssue = {
  key: "KAN-20",
  project: "KAN",
  title: "Adorn receipt email omits the hallmark certificate link",
  status: "In Progress",
  priority: "Low",
  assignee: "Clienteling",
  updatedAt: "2026-12-01T09:10:00.000Z",
  labels: ["adorn"],
  description:
    "The Adorn receipt email for gold jewelry no longer includes the link to the hallmark certificate.",
  initialObservations: [
    "The certificate is present on the order in the associate tool.",
    "The email template renders the product name and price.",
  ],
  acceptanceCriteria: [
    "Include the certificate link for hallmark items.",
    "Omit the link for products that do not have a certificate.",
  ],
};

export const SEEDED_JIRA_ISSUES: readonly JiraIssue[] = [
  KAN_1,
  KAN_2,
  KAN_3,
  KAN_4,
  KAN_5,
  KAN_6,
  KAN_7,
  KAN_8,
  KAN_9,
  KAN_10,
  KAN_11,
  KAN_12,
  KAN_13,
  KAN_14,
  KAN_15,
  KAN_16,
  KAN_17,
  KAN_18,
  KAN_19,
  KAN_20,
];

export const JIRA_ISSUES: ReadonlyMap<string, JiraIssue> = new Map(
  SEEDED_JIRA_ISSUES.map((issue) => [issue.key, issue]),
);

/** Expendable rehearsal occurrence. */
export const REHEARSAL_ISSUE_KEY = KAN_1.key;

/** Untouched Friday occurrence. */
export const INTERVIEW_ISSUE_KEY = KAN_2.key;
