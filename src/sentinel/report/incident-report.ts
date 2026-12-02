import { randomUUID } from "node:crypto";
import { closeSync, fsyncSync, mkdirSync, openSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Brand } from "../../commerce/domain/types.js";
import type { ReservationViolation } from "../incident/detector.js";
import type { RedeliveryRun } from "../incident/scenario.js";
import { canonicalJson, hashRepositoryState, sha256 } from "./hash.js";

const brandOrder = ["studio", "adorn", "atelier"] as const satisfies readonly Brand[];

const brandLabel: Record<Brand, string> = {
  studio: "Nirbhaya Studio",
  adorn: "Nirbhaya Adorn",
  atelier: "Nirbhaya Atelier",
};

export interface InventoryChange {
  readonly orderId: string;
  readonly brand: Brand;
  readonly sku: string;
  readonly eventId: string;
  readonly paymentId: string;
  readonly deliveryIds: readonly string[];
  readonly orderedUnits: number;
  readonly onHand: number;
  readonly availableBefore: number;
  readonly availableAfter: number;
  readonly reservedBefore: number;
  readonly reservedAfter: number;
  readonly reservationCount: number;
  readonly reservationIds: readonly string[];
  readonly reservedUnits: number;
}

export interface IncidentConclusion {
  readonly severity: "high";
  readonly summary: string;
  readonly affectedBrands: readonly Brand[];
  readonly affectedOrders: readonly {
    readonly orderId: string;
    readonly brand: Brand;
    readonly eventId: string;
  }[];
  readonly observedInventoryChanges: readonly InventoryChange[];
  readonly expected: {
    readonly statement: string;
    readonly maxReservationsPerOrderEvent: 1;
  };
  readonly actual: {
    readonly statement: string;
    readonly reservationsPerOrderEvent: number;
  };
}

export interface IncidentReport extends IncidentConclusion {
  readonly incidentId: string;
  readonly detectedAt: string;
  readonly status: "detected";
  readonly conclusionHash: string;
  readonly repoStateHash: string;
  readonly repoStateFiles: readonly string[];
}

/** Hash of the incident conclusion only. Detection time and incident id are excluded. */
export function hashIncidentConclusion(conclusion: IncidentConclusion): string {
  return sha256(
    canonicalJson({
      severity: conclusion.severity,
      summary: conclusion.summary,
      affectedBrands: conclusion.affectedBrands,
      affectedOrders: conclusion.affectedOrders,
      observedInventoryChanges: conclusion.observedInventoryChanges,
      expected: conclusion.expected,
      actual: conclusion.actual,
    }),
  );
}

export function buildIncidentReport(input: {
  readonly runs: readonly RedeliveryRun[];
  readonly violations: readonly ReservationViolation[];
  readonly repoRoot: string;
  readonly detectedAt: Date;
}): IncidentReport {
  const conclusion = buildConclusion(input.runs, input.violations);
  const conclusionHash = hashIncidentConclusion(conclusion);
  const repoState = hashRepositoryState(input.repoRoot);
  return {
    // Identifies this occurrence. The conclusion hash stays independent of it.
    incidentId: `inc_${randomUUID()}`,
    detectedAt: input.detectedAt.toISOString(),
    status: "detected",
    ...conclusion,
    conclusionHash,
    repoStateHash: repoState.hash,
    repoStateFiles: repoState.files,
  };
}

export function buildConclusion(
  runs: readonly RedeliveryRun[],
  violations: readonly ReservationViolation[],
): IncidentConclusion {
  if (violations.length === 0) {
    throw new Error("no duplicate reservations to report");
  }

  const violated = new Set(violations.map((violation) => `${violation.orderId}\0${violation.eventId}`));
  const changes = runs
    .filter((run) => violated.has(`${run.orderId}\0${run.eventId}`))
    .map((run) => toInventoryChange(run))
    .sort((left, right) => (left.orderId < right.orderId ? -1 : left.orderId > right.orderId ? 1 : 0));

  if (changes.length !== violations.length) {
    throw new Error("reproduction is missing an order for a detected violation");
  }

  const affectedBrands = brandOrder.filter((brand) =>
    changes.some((change) => change.brand === brand),
  );
  const reservationCounts = [...new Set(changes.map((change) => change.reservationCount))].sort(
    (left, right) => left - right,
  );
  const observedCount = reservationCounts[0];
  if (observedCount === undefined || reservationCounts.length !== 1) {
    throw new Error("duplicate reservation counts differ across orders");
  }

  const brandList = affectedBrands.map((brand) => brandLabel[brand]).join(", ");
  return {
    severity: "high",
    summary:
      `One payment event produced ${observedCount} inventory reservations for each of ` +
      `${changes.length} orders (${brandList}). Expected at most 1 reservation per order.`,
    affectedBrands,
    affectedOrders: changes.map((change) => ({
      orderId: change.orderId,
      brand: change.brand,
      eventId: change.eventId,
    })),
    observedInventoryChanges: changes,
    expected: {
      statement:
        "One payment event must produce at most one inventory reservation per order, " +
        "and stock must move by the ordered quantity once.",
      maxReservationsPerOrderEvent: 1,
    },
    actual: {
      statement:
        `Each redelivered payment event created ${observedCount} reservations and ` +
        `moved stock ${observedCount} times for a single ordered quantity.`,
      reservationsPerOrderEvent: observedCount,
    },
  };
}

/**
 * Writes the report by fsyncing a temporary file in the same directory, then
 * renaming it onto the destination. Readers see the previous file or the
 * complete replacement.
 */
export function writeIncidentReport(reportsDir: string, report: IncidentReport): string {
  mkdirSync(reportsDir, { recursive: true });
  const target = path.join(reportsDir, `${report.incidentId}.json`);
  const temporary = `${target}.tmp`;
  const payload = `${JSON.stringify(report, null, 2)}\n`;
  const fd = openSync(temporary, "w");
  try {
    writeFileSync(fd, payload);
    fsyncSync(fd);
  } catch (error) {
    closeSync(fd);
    rmSync(temporary, { force: true });
    throw error;
  }
  closeSync(fd);
  try {
    renameSync(temporary, target);
  } catch (error) {
    rmSync(temporary, { force: true });
    throw error;
  }
  return target;
}

function toInventoryChange(run: RedeliveryRun): InventoryChange {
  return {
    orderId: run.orderId,
    brand: run.brand,
    sku: run.sku,
    eventId: run.eventId,
    paymentId: run.paymentId,
    deliveryIds: [...run.deliveryIds],
    orderedUnits: run.orderedUnits,
    onHand: run.onHand,
    availableBefore: run.availableBefore,
    availableAfter: run.availableAfter,
    reservedBefore: run.reservedBefore,
    reservedAfter: run.reservedAfter,
    reservationCount: run.reservationCount,
    reservationIds: [...run.reservationIds].sort(),
    reservedUnits: run.reservedUnits,
  };
}
