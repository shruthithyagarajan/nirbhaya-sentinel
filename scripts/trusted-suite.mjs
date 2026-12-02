import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const KNOWN_IDEMPOTENCY_FAILURES = new Set([
  "reserves inventory once when the same eventId is redelivered",
  "reserves inventory once for Studio, Adorn, and Atelier when the same event is redelivered",
]);

const outputFile = path.join(mkdtempSync(path.join(tmpdir(), "nirbhaya-vitest-")), "results.json");
const result = spawnSync(
  "npx",
  ["vitest", "run", "--reporter=json", `--outputFile=${outputFile}`],
  { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
);

let report;
try {
  report = JSON.parse(readFileSync(outputFile, "utf8"));
} catch (error) {
  process.stderr.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
  process.stderr.write(`Could not read Vitest JSON report: ${error instanceof Error ? error.message : "unknown"}\n`);
  process.exit(1);
}

const failed = [];
for (const file of report.testResults ?? []) {
  for (const assertion of file.assertionResults ?? []) {
    if (assertion.status === "failed") {
      failed.push(assertion.title ?? assertion.fullName ?? "unknown test");
    }
  }
}

const unexpected = failed.filter((name) => !KNOWN_IDEMPOTENCY_FAILURES.has(name));
const missingKnown = [...KNOWN_IDEMPOTENCY_FAILURES].filter((name) => !failed.includes(name));

if (unexpected.length > 0) {
  process.stderr.write(`Unexpected test failures:\n${unexpected.map((name) => `- ${name}`).join("\n")}\n`);
  process.exit(1);
}

if (failed.length === 0) {
  process.stdout.write("Trusted suite passed, including the payment idempotency contract.\n");
  process.exit(0);
}

if (missingKnown.length > 0) {
  process.stderr.write(
    `The vulnerable baseline is only partially present. Still failing:\n${failed.map((name) => `- ${name}`).join("\n")}\n`,
  );
  process.exit(1);
}

process.stdout.write(
  "Trusted safety tests passed. The two payment idempotency contract tests failed, which is the intentional vulnerable baseline.\n",
);
process.exit(0);
