import { readFileSync } from "node:fs";
import path from "node:path";
import type { Brand } from "../../commerce/domain/types.js";
import type { IncidentReport } from "./incident-report.js";
import { canonicalJson, sha256 } from "./hash.js";

const incidentIdPattern =
  /^inc_(?:[0-9a-f]{16}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

const brands = new Set<Brand>(["studio", "adorn", "atelier"]);

export function assertIncidentId(incidentId: string): void {
  if (!incidentIdPattern.test(incidentId)) {
    throw new Error(`Invalid incident id: ${incidentId}`);
  }
}

export function loadIncidentReport(reportsDir: string, incidentId: string): IncidentReport {
  assertIncidentId(incidentId);
  const reports = path.resolve(reportsDir);
  const target = path.resolve(reports, `${incidentId}.json`);
  if (path.dirname(target) !== reports) {
    throw new Error(`Invalid incident id: ${incidentId}`);
  }

  let raw: string;
  try {
    raw = readFileSync(target, "utf8");
  } catch (error) {
    if (isErrno(error, "ENOENT")) {
      throw new Error(`Incident report not found: ${target}`);
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Incident report is not valid JSON: ${target}`);
  }
  return validateIncidentReport(parsed, incidentId);
}

function validateIncidentReport(value: unknown, expectedId: string): IncidentReport {
  if (!isRecord(value)) {
    throw new Error("Incident report must be a JSON object.");
  }
  const incidentId = requiredString(value, "incidentId");
  if (incidentId !== expectedId) {
    throw new Error(`Incident report id ${incidentId} does not match ${expectedId}.`);
  }
  if (value["status"] !== "detected") {
    throw new Error("Incident report status must be detected.");
  }
  if (value["severity"] !== "high") {
    throw new Error("Incident report severity must be high.");
  }
  const expected = requiredRecord(value, "expected");
  const actual = requiredRecord(value, "actual");
  if (expected["maxReservationsPerOrderEvent"] !== 1) {
    throw new Error("Incident report expected.maxReservationsPerOrderEvent must be 1.");
  }
  if (typeof actual["reservationsPerOrderEvent"] !== "number") {
    throw new Error("Incident report actual.reservationsPerOrderEvent must be a number.");
  }
  const report: IncidentReport = {
    incidentId,
    detectedAt: requiredString(value, "detectedAt"),
    status: "detected",
    severity: "high",
    summary: requiredString(value, "summary"),
    affectedBrands: requiredBrands(value),
    affectedOrders: requiredOrders(value),
    observedInventoryChanges: requiredChanges(value),
    expected: {
      statement: requiredString(expected, "statement"),
      maxReservationsPerOrderEvent: 1,
    },
    actual: {
      statement: requiredString(actual, "statement"),
      reservationsPerOrderEvent: actual["reservationsPerOrderEvent"] as number,
    },
    conclusionHash: requiredHash(value, "conclusionHash"),
    repoStateHash: requiredHash(value, "repoStateHash"),
    repoStateFiles: requiredStringList(value, "repoStateFiles"),
  };
  const recomputedConclusionHash = sha256(
    canonicalJson({
      severity: report.severity,
      summary: report.summary,
      affectedBrands: report.affectedBrands,
      affectedOrders: report.affectedOrders,
      observedInventoryChanges: report.observedInventoryChanges,
      expected: report.expected,
      actual: report.actual,
    }),
  );
  if (recomputedConclusionHash !== report.conclusionHash) {
    throw new Error(
      "Incident conclusion hash does not match report contents. Report may have been modified.",
    );
  }
  return report;
}

function requiredBrands(record: Record<string, unknown>): Brand[] {
  const value = record["affectedBrands"];
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("affectedBrands must be a non-empty list.");
  }
  return value.map((entry) => {
    if (typeof entry !== "string" || !brands.has(entry as Brand)) {
      throw new Error(`Unexpected brand in incident report: ${String(entry)}`);
    }
    return entry as Brand;
  });
}

function requiredOrders(record: Record<string, unknown>): IncidentReport["affectedOrders"][number][] {
  const value = record["affectedOrders"];
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("affectedOrders must be a non-empty list.");
  }
  return value.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Each affected order must be an object.");
    }
    const brand = requiredString(entry, "brand");
    if (!brands.has(brand as Brand)) {
      throw new Error(`Unexpected brand in incident report: ${brand}`);
    }
    return {
      orderId: requiredString(entry, "orderId"),
      brand: brand as Brand,
      eventId: requiredString(entry, "eventId"),
    };
  });
}

function requiredChanges(record: Record<string, unknown>): IncidentReport["observedInventoryChanges"] {
  const value = record["observedInventoryChanges"];
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error("observedInventoryChanges must be a non-empty list.");
  }
  return value.map((entry) => {
    if (!isRecord(entry)) {
      throw new Error("Each inventory change must be an object.");
    }
    const brand = requiredString(entry, "brand");
    if (!brands.has(brand as Brand)) {
      throw new Error(`Unexpected brand in incident report: ${brand}`);
    }
    return {
      orderId: requiredString(entry, "orderId"),
      brand: brand as Brand,
      sku: requiredString(entry, "sku"),
      eventId: requiredString(entry, "eventId"),
      paymentId: requiredString(entry, "paymentId"),
      deliveryIds: requiredStringList(entry, "deliveryIds"),
      orderedUnits: requiredNumber(entry, "orderedUnits"),
      onHand: requiredNumber(entry, "onHand"),
      availableBefore: requiredNumber(entry, "availableBefore"),
      availableAfter: requiredNumber(entry, "availableAfter"),
      reservedBefore: requiredNumber(entry, "reservedBefore"),
      reservedAfter: requiredNumber(entry, "reservedAfter"),
      reservationCount: requiredNumber(entry, "reservationCount"),
      reservationIds: requiredStringList(entry, "reservationIds"),
      reservedUnits: requiredNumber(entry, "reservedUnits"),
    };
  });
}

function requiredHash(record: Record<string, unknown>, key: string): string {
  const value = requiredString(record, key);
  if (!/^[0-9a-f]{64}$/.test(value)) {
    throw new Error(`${key} must be a SHA-256 hex digest.`);
  }
  return value;
}

function requiredStringList(record: Record<string, unknown>, key: string): string[] {
  const value = record[key];
  if (!Array.isArray(value) || value.length === 0 || value.some((entry) => typeof entry !== "string")) {
    throw new Error(`${key} must be a non-empty list of strings.`);
  }
  return value as string[];
}

function requiredNumber(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== "number") {
    throw new Error(`${key} must be a number.`);
  }
  return value;
}

function requiredRecord(record: Record<string, unknown>, key: string): Record<string, unknown> {
  const value = record[key];
  if (!isRecord(value)) {
    throw new Error(`${key} must be an object.`);
  }
  return value;
}

function requiredString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${key} must be a non-empty string.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrno(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}
