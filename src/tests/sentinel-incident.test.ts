import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { catalog, seedStore } from "../commerce/catalog/seed.js";
import { processPaymentConfirmed } from "../commerce/handlers/payment-confirmed.js";
import { placeOrder } from "../commerce/orders/place-order.js";
import { inventoryKey } from "../commerce/store/memory-store.js";
import { detectDuplicateReservations } from "../sentinel/incident/detector.js";
import type { RedeliveryReproduction } from "../sentinel/incident/scenario.js";
import { canonicalJson, hashRepositoryState, sha256 } from "../sentinel/report/hash.js";
import {
  buildIncidentReport,
  writeIncidentReport,
  type IncidentReport,
} from "../sentinel/report/incident-report.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const detectedAt = new Date("2026-11-30T16:00:00.000Z");

/** A stored duplicate, independent of whether the payment handler still creates one. */
function duplicateReproduction(): RedeliveryReproduction {
  const store = seedStore();
  const runs: RedeliveryReproduction["runs"][number][] = [];
  for (const item of catalog) {
    const orderId = `ord_${item.brand}`;
    const eventId = `evt_${item.brand}`;
    const paymentId = `pay_${item.brand}`;
    const deliveryIds = [`del_${item.brand}_1`, `del_${item.brand}_2`] as const;
    const order = placeOrder(store, {
      id: orderId,
      brand: item.brand,
      region: item.region,
      currency: item.currency,
      lines: [{ sku: item.sku, quantity: 1 }],
    });
    const position = store.inventory.get(inventoryKey(item.brand, item.region, item.sku));
    if (position === undefined) {
      throw new Error(`missing seed stock for ${item.sku}`);
    }
    const reservationIds = deliveryIds.map(
      (deliveryId) => `rsv_${order.id}_${deliveryId}_${item.sku}`,
    );
    for (const [index, deliveryId] of deliveryIds.entries()) {
      const reservationId = reservationIds[index];
      if (reservationId === undefined) {
        throw new Error(`missing reservation id for ${deliveryId}`);
      }
      store.reservations.push({
        id: reservationId,
        orderId: order.id,
        paymentId,
        eventId,
        deliveryId,
        sku: item.sku,
        quantity: 1,
      });
      store.processedDeliveryIds.add(deliveryId);
    }
    position.available -= 2;
    position.reserved += 2;
    order.reservedUnits = 2;
    order.status = "paid";
    order.paymentId = paymentId;
    runs.push({
      orderId: order.id,
      brand: order.brand,
      sku: item.sku,
      eventId,
      paymentId,
      deliveryIds,
      orderedUnits: 1,
      onHand: item.onHand,
      availableBefore: item.onHand,
      reservedBefore: 0,
      availableAfter: item.onHand - 2,
      reservedAfter: 2,
      reservedUnits: 2,
      reservationCount: 2,
      reservationIds,
    });
  }
  return { store, runs };
}

function incident(): IncidentReport {
  const reproduction = duplicateReproduction();
  return buildIncidentReport({
    runs: reproduction.runs,
    violations: detectDuplicateReservations(reproduction.store),
    repoRoot,
    detectedAt,
  });
}

describe("duplicate reservation detection", () => {
  it("finds one extra reservation per brand when one event was reserved twice", () => {
    const reproduction = duplicateReproduction();
    const violations = detectDuplicateReservations(reproduction.store);

    expect(violations).toEqual([
      expect.objectContaining({ orderId: "ord_adorn", eventId: "evt_adorn", reservationCount: 2 }),
      expect.objectContaining({ orderId: "ord_atelier", eventId: "evt_atelier", reservationCount: 2 }),
      expect.objectContaining({ orderId: "ord_studio", eventId: "evt_studio", reservationCount: 2 }),
    ]);
    expect(reproduction.runs.map((run) => run.reservationCount)).toEqual([2, 2, 2]);
  });

  it("accepts a single delivery of a payment event", () => {
    const store = seedStore();
    const order = placeOrder(store, {
      id: "ord_studio",
      brand: "studio",
      region: "US",
      currency: "USD",
      lines: [{ sku: "studio-kurta", quantity: 1 }],
    });
    const line = order.lines[0];
    if (line === undefined) {
      throw new Error("expected a line");
    }
    processPaymentConfirmed(store, {
      eventId: "evt_studio",
      paymentId: "pay_studio",
      deliveryId: "del_studio_1",
      orderId: order.id,
      amount: line.unitAmount * line.quantity,
      currency: order.currency,
    });

    expect(detectDuplicateReservations(store)).toEqual([]);
  });
});

describe("incident report", () => {
  it("records the redelivery incident with expected and actual stock movement", () => {
    const report = incident();

    expect(report.incidentId).toMatch(
      /^inc_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(report.detectedAt).toBe("2026-11-30T16:00:00.000Z");
    expect(report.status).toBe("detected");
    expect(report.severity).toBe("high");
    expect(report.summary.length).toBeGreaterThan(0);
    expect(report.affectedBrands).toEqual(["studio", "adorn", "atelier"]);
    expect(report.affectedOrders.map((order) => order.orderId)).toEqual([
      "ord_adorn",
      "ord_atelier",
      "ord_studio",
    ]);
    expect(report.expected).toEqual({
      statement:
        "One payment event must produce at most one inventory reservation per order, " +
        "and stock must move by the ordered quantity once.",
      maxReservationsPerOrderEvent: 1,
    });
    expect(report.actual.reservationsPerOrderEvent).toBe(2);
    expect(report.observedInventoryChanges).toHaveLength(3);
    for (const change of report.observedInventoryChanges) {
      expect(change.orderedUnits).toBe(1);
      expect(change.availableBefore).toBe(change.onHand);
      expect(change.availableAfter).toBe(change.onHand - 2);
      expect(change.reservedBefore).toBe(0);
      expect(change.reservedAfter).toBe(2);
      expect(change.reservationCount).toBe(2);
      expect(change.reservedUnits).toBe(2);
      expect(change.deliveryIds).toHaveLength(2);
      expect(change.reservationIds).toHaveLength(2);
    }
    expect(report.conclusionHash).toBe(sha256(canonicalJson({
      severity: report.severity,
      summary: report.summary,
      affectedBrands: report.affectedBrands,
      affectedOrders: report.affectedOrders,
      observedInventoryChanges: report.observedInventoryChanges,
      expected: report.expected,
      actual: report.actual,
    })));
  });

  it("writes a complete JSON file by renaming a temporary file into place", () => {
    const report = incident();
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-reports-"));
    const written = writeIncidentReport(reportsDir, report);
    const leftover = readdirSync(reportsDir);

    expect(written).toBe(path.join(reportsDir, `${report.incidentId}.json`));
    expect(leftover).toEqual([`${report.incidentId}.json`]);
    expect(JSON.parse(readFileSync(written, "utf8"))).toEqual(report);
  });
});

describe("incident hashes", () => {
  it("keeps the conclusion hash stable when only the detection time changes", () => {
    const reproduction = duplicateReproduction();
    const violations = detectDuplicateReservations(reproduction.store);
    const first = buildIncidentReport({
      runs: reproduction.runs,
      violations,
      repoRoot,
      detectedAt: new Date("2026-11-30T16:00:00.000Z"),
    });
    const second = buildIncidentReport({
      runs: reproduction.runs,
      violations,
      repoRoot,
      detectedAt: new Date("2026-12-01T00:00:00.000Z"),
    });

    expect(first.conclusionHash).toBe(second.conclusionHash);
    expect(first.repoStateHash).toBe(second.repoStateHash);
    expect(first.incidentId).not.toBe(second.incidentId);
    expect(first.detectedAt).not.toBe(second.detectedAt);
  });

  it("preserves a previous report when the same incident occurs again", () => {
    const reproduction = duplicateReproduction();
    const violations = detectDuplicateReservations(reproduction.store);
    const input = {
      runs: reproduction.runs,
      violations,
      repoRoot,
      detectedAt,
    };
    const first = buildIncidentReport(input);
    const second = buildIncidentReport(input);
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-reports-"));

    writeIncidentReport(reportsDir, first);
    writeIncidentReport(reportsDir, second);

    expect(first.incidentId).not.toBe(second.incidentId);
    expect(first.conclusionHash).toBe(second.conclusionHash);
    expect(first.repoStateHash).toBe(second.repoStateHash);
    expect(first.detectedAt).toBe(second.detectedAt);
    expect(readdirSync(reportsDir).sort()).toEqual(
      [`${first.incidentId}.json`, `${second.incidentId}.json`].sort(),
    );
    const storedFirst = JSON.parse(
      readFileSync(path.join(reportsDir, `${first.incidentId}.json`), "utf8"),
    ) as IncidentReport;
    const storedSecond = JSON.parse(
      readFileSync(path.join(reportsDir, `${second.incidentId}.json`), "utf8"),
    ) as IncidentReport;
    expect(storedFirst.incidentId).toBe(first.incidentId);
    expect(storedSecond.incidentId).toBe(second.incidentId);
    expect(storedSecond.summary).toBe(storedFirst.summary);
    expect(storedSecond.conclusionHash).toBe(storedFirst.conclusionHash);
  });

  it("hashes commerce, Sentinel, tests, and project files in a stable order", () => {
    const first = hashRepositoryState(repoRoot);
    const second = hashRepositoryState(repoRoot);

    expect(first.hash).toBe(second.hash);
    expect(first.files).toEqual(second.files);
    expect(first.files).toEqual([...first.files].sort());
    expect(first.files).toContain("package.json");
    expect(first.files).toContain("package-lock.json");
    expect(first.files).toContain("tsconfig.json");
    expect(first.files).toContain("src/commerce/handlers/payment-confirmed.ts");
    expect(first.files).toContain("src/tests/payment-confirmed.test.ts");
    expect(first.files).toContain("src/tests/sentinel-incident.test.ts");
    expect(first.files).toContain("src/sentinel/incident/detector.ts");
    expect(first.files).toContain("src/sentinel/report/incident-report.ts");
    expect(first.files).toContain("src/sentinel/cli.ts");
    for (const file of first.files) {
      const included =
        file === "package.json" ||
        file === "package-lock.json" ||
        file === "tsconfig.json" ||
        file.startsWith("src/commerce/") ||
        file.startsWith("src/sentinel/") ||
        file.startsWith("src/tests/");
      expect(included).toBe(true);
    }
  });

  it("changes the repository hash when a relevant file changes", () => {
    const fixture = mkdtempSync(path.join(tmpdir(), "nirbhaya-repo-"));
    const commerce = path.join(fixture, "src", "commerce");
    const sentinel = path.join(fixture, "src", "sentinel");
    const tests = path.join(fixture, "src", "tests");
    mkdirSync(commerce, { recursive: true });
    mkdirSync(sentinel, { recursive: true });
    mkdirSync(tests, { recursive: true });
    writeFileSync(path.join(fixture, "package.json"), "{}\n");
    writeFileSync(path.join(fixture, "package-lock.json"), "{}\n");
    writeFileSync(path.join(fixture, "tsconfig.json"), "{}\n");
    writeFileSync(path.join(commerce, "handler.ts"), "export const version = 1;\n");
    writeFileSync(path.join(sentinel, "detector.ts"), "export const version = 1;\n");
    writeFileSync(path.join(tests, "handler.test.ts"), "export const version = 1;\n");

    const before = hashRepositoryState(fixture);
    const repeated = hashRepositoryState(fixture);
    writeFileSync(path.join(commerce, "handler.ts"), "export const version = 2;\n");
    const afterCommerce = hashRepositoryState(fixture);
    writeFileSync(path.join(sentinel, "detector.ts"), "export const version = 2;\n");
    const afterSentinel = hashRepositoryState(fixture);

    expect(before.files).toEqual([
      "package-lock.json",
      "package.json",
      "src/commerce/handler.ts",
      "src/sentinel/detector.ts",
      "src/tests/handler.test.ts",
      "tsconfig.json",
    ]);
    expect(repeated.hash).toBe(before.hash);
    expect(afterCommerce.hash).not.toBe(before.hash);
    expect(afterSentinel.hash).not.toBe(afterCommerce.hash);
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(canonicalJson({ a: { c: 3, d: 2 }, b: 1 }));
  });
});
