import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectDuplicateReservations } from "./incident/detector.js";
import { reproducePaymentRedelivery } from "./incident/scenario.js";
import { buildIncidentReport, writeIncidentReport } from "./report/incident-report.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));

const reproduction = reproducePaymentRedelivery();
const violations = detectDuplicateReservations(reproduction.store);

if (violations.length === 0) {
  console.error(
    "No duplicate payment reservations detected. Incident report was not written.",
  );
  process.exitCode = 1;
} else {
  const report = buildIncidentReport({
    runs: reproduction.runs,
    violations,
    repoRoot,
    detectedAt: new Date(),
  });
  const written = writeIncidentReport(path.join(repoRoot, "reports"), report);
  console.log(`incident ${report.incidentId}`);
  console.log(`detectedAt ${report.detectedAt}`);
  console.log(`severity ${report.severity}`);
  console.log(`summary ${report.summary}`);
  console.log(`conclusionHash ${report.conclusionHash}`);
  console.log(`repoStateHash ${report.repoStateHash}`);
  console.log(`report ${written}`);
}
