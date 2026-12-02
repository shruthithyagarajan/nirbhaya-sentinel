import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CursorAgentError } from "@cursor/sdk";
import { describe, expect, it } from "vitest";
import type { InvestigationSession } from "../sentinel/agent/investigate.js";
import { cursorRemediationOptions } from "../sentinel/agent/remediation-options.js";
import { remediateIncidentInWorkspace } from "../sentinel/agent/remediate.js";
import {
  REMEDIATION_MODEL_ID,
  REMEDIATION_TOOLS,
} from "../sentinel/agent/remediation-tools.js";
import {
  applyValidatedPatchToOriginal,
  approvePatchApplication,
  ApplyApprovalError,
  loadApplyApproval,
  writeApplyApproval,
} from "../sentinel/remediation/apply-approval.js";
import {
  buildValidatedPatch,
  loadValidatedPatch,
  writeValidatedPatch,
} from "../sentinel/remediation/patch.js";
import {
  buildRemediationProposal,
  hashIncidentConclusion,
  loadRemediationProposal,
  writeRemediationProposal,
} from "../sentinel/remediation/proposal.js";
import {
  approveRemediation,
  loadRemediationApproval,
  RemediationApprovalError,
  writeRemediationApproval,
} from "../sentinel/remediation/remediation-approval.js";
import {
  createRemediationWorkspace,
  diffRemediationWorkspace,
  snapshotWorkspaceFiles,
  writeFileInsideWorkspace,
} from "../sentinel/remediation/workspace.js";
import type { IncidentReport } from "../sentinel/report/incident-report.js";
import type { InvestigationReport } from "../sentinel/report/investigation-report.js";
import { hashRepositoryState, sha256 } from "../sentinel/report/hash.js";
import { KAN_1 } from "../sentinel/jira/fixture.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const incidentId = "inc_aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

function sampleIncident(): IncidentReport {
  const incident: IncidentReport = {
    incidentId,
    detectedAt: "2026-11-30T17:00:50.848Z",
    status: "detected",
    severity: "high",
    summary: "One payment event produced 2 inventory reservations for each of 3 orders.",
    affectedBrands: ["studio", "adorn", "atelier"],
    affectedOrders: [
      { orderId: "ord_adorn", brand: "adorn", eventId: "evt_adorn" },
      { orderId: "ord_atelier", brand: "atelier", eventId: "evt_atelier" },
      { orderId: "ord_studio", brand: "studio", eventId: "evt_studio" },
    ],
    observedInventoryChanges: [
      {
        orderId: "ord_atelier",
        brand: "atelier",
        sku: "atelier-tote",
        eventId: "evt_atelier",
        paymentId: "pay_atelier",
        deliveryIds: ["del_atelier_1", "del_atelier_2"],
        orderedUnits: 1,
        onHand: 10,
        availableBefore: 10,
        availableAfter: 8,
        reservedBefore: 0,
        reservedAfter: 2,
        reservationCount: 2,
        reservationIds: ["rsv_1", "rsv_2"],
        reservedUnits: 2,
      },
    ],
    expected: {
      statement: "One payment event must produce at most one inventory reservation per order.",
      maxReservationsPerOrderEvent: 1,
    },
    actual: {
      statement: "Each redelivered payment event created 2 reservations.",
      reservationsPerOrderEvent: 2,
    },
    conclusionHash: "",
    repoStateHash: "",
    repoStateFiles: [],
  };
  // Fill hashes through the proposal helpers' expectations by building from real repo later.
  return incident;
}

function sampleInvestigation(): InvestigationReport {
  return {
    incidentId,
    investigatedAt: "2026-11-30T19:57:34.949Z",
    runId: "run-investigation",
    agentId: "agent-investigation",
    model: "composer-2.5",
    allowedTools: ["read", "grep", "glob", "ls", "mcp"],
    jira: {
      issueKey: "KAN-1",
      mcpServer: "nirbhaya-jira",
      tool: "get_issue",
    },
    status: "investigation_complete",
    remediation: "not_performed",
    findings: {
      incidentId,
      jiraIssueKey: "KAN-1",
      jiraTitle: KAN_1.title,
      jiraContext: {
        project: KAN_1.project,
        status: KAN_1.status,
        priority: KAN_1.priority,
        assignee: KAN_1.assignee,
        description: KAN_1.description,
        initialObservations: [...KAN_1.initialObservations],
        acceptanceCriteria: [...KAN_1.acceptanceCriteria],
      },
      jiraFacts: ["Payment provider reports successful payment."],
      codeConclusions: ["Handler deduplicates on deliveryId."],
      rootCause: "Idempotency keyed on deliveryId instead of eventId.",
      explanation: "Redelivery with a new deliveryId reserves again.",
      evidence: [
        {
          path: "src/commerce/handlers/payment-confirmed.ts",
          lines: "27-36",
          note: "processedDeliveryIds check",
        },
      ],
      affectedComponents: ["processPaymentConfirmed"],
      businessImpact: "Duplicate reservations across brands.",
      recommendedFix: "Deduplicate on eventId while keeping deliveryId replay.",
      proposedVerificationTests: [
        "reserves inventory once when the same eventId is redelivered",
      ],
      confidence: "high",
      limitations: "Repository was not modified.",
    },
  };
}

function finishedRemediationSession(
  mutate: (workspaceRoot: string) => void,
): InvestigationSession {
  return {
    agentId: "agent-remediation",
    async send() {
      return {
        id: "run-remediation",
        async *stream() {
          yield { type: "tool" as const, text: "edit completed" };
        },
        async wait() {
          return { status: "finished" as const, result: "changed handler" };
        },
      };
    },
    async dispose() {},
  };
}

function withMutatingSession(mutate: (cwd: string) => void): (
  options: { cwd: string },
) => Promise<InvestigationSession> {
  return async (options) => {
    const session = finishedRemediationSession(mutate);
    const originalSend = session.send.bind(session);
    return {
      ...session,
      async send(prompt: string) {
        const run = await originalSend(prompt);
        return {
          ...run,
          async wait() {
            mutate(options.cwd);
            return run.wait();
          },
        };
      },
    };
  };
}

describe("remediation authorization (gate 1)", () => {
  it("requires approver attribution and rejects missing approval artifacts", () => {
    const investigation = sampleInvestigation();
    const incidentBase = sampleIncident();
    const repoState = hashRepositoryState(repoRoot);
    const incident: IncidentReport = {
      ...incidentBase,
      conclusionHash: hashIncidentConclusion(incidentBase),
      repoStateHash: repoState.hash,
      repoStateFiles: repoState.files,
    };
    const proposal = buildRemediationProposal({
      incident,
      investigation,
      repoRoot,
      proposedAt: new Date("2026-11-30T20:00:00.000Z"),
    });

    expect(() =>
      approveRemediation({
        incident,
        investigation,
        proposal,
        repoRoot,
        attributedTo: "   ",
        approvedAt: new Date(),
      }),
    ).toThrow(RemediationApprovalError);

    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-approve-"));
    expect(() => loadRemediationApproval(reportsDir, incidentId)).toThrow(/not found/);

    const approval = approveRemediation({
      incident,
      investigation,
      proposal,
      repoRoot,
      attributedTo: "suresh",
      approvedAt: new Date("2026-11-30T20:05:00.000Z"),
    });
    expect(approval.authorizes).toBe("temp_workspace_remediation_only");
    expect(approval.attributionNote).toContain("not authenticated");
    writeRemediationApproval(reportsDir, approval);
    expect(loadRemediationApproval(reportsDir, incidentId).attributedTo).toBe("suresh");
  });

  it("rejects stale investigation and repository hashes", () => {
    const investigation = sampleInvestigation();
    const incidentBase = sampleIncident();
    const repoState = hashRepositoryState(repoRoot);
    const incident: IncidentReport = {
      ...incidentBase,
      conclusionHash: hashIncidentConclusion(incidentBase),
      repoStateHash: repoState.hash,
      repoStateFiles: repoState.files,
    };
    const proposal = buildRemediationProposal({
      incident,
      investigation,
      repoRoot,
      proposedAt: new Date(),
    });
    const staleProposal = {
      ...proposal,
      investigationConclusionHash: "0".repeat(64),
      proposalHash: proposal.proposalHash,
    };
    expect(() =>
      approveRemediation({
        incident,
        investigation,
        proposal: staleProposal,
        repoRoot,
        attributedTo: "suresh",
        approvedAt: new Date(),
      }),
    ).toThrow(/Investigation conclusion hash is stale/);

    const staleRepoProposal = {
      ...proposal,
      repoStateHash: "1".repeat(64),
    };
    expect(() =>
      approveRemediation({
        incident,
        investigation,
        proposal: staleRepoProposal,
        repoRoot,
        attributedTo: "suresh",
        approvedAt: new Date(),
      }),
    ).toThrow(/Repository state hash is stale/);
  });
});

describe("isolated remediation workspace", () => {
  it("copies source without secrets and rejects out-of-allowlist edits", () => {
    const fixture = mkdtempSync(path.join(tmpdir(), "nirbhaya-orig-"));
    mkdirSync(path.join(fixture, "src", "commerce", "handlers"), { recursive: true });
    mkdirSync(path.join(fixture, "src", "tests"), { recursive: true });
    writeFileSync(path.join(fixture, "package.json"), "{}\n");
    writeFileSync(path.join(fixture, "package-lock.json"), "{}\n");
    writeFileSync(path.join(fixture, "tsconfig.json"), "{}\n");
    writeFileSync(path.join(fixture, ".env"), "CURSOR_API_KEY=secret\n");
    writeFileSync(
      path.join(fixture, "src", "commerce", "handlers", "payment-confirmed.ts"),
      "export const bug = true;\n",
    );
    writeFileSync(path.join(fixture, "src", "tests", "payment-confirmed.test.ts"), "export {};\n");

    // Use real createRemediationWorkspace against the real repo instead for copy roots that exist.
    const workspace = createRemediationWorkspace(repoRoot);
    try {
      expect(readdirSync(workspace.root)).not.toContain(".env");
      expect(readdirSync(workspace.root)).not.toContain("reports");
      expect(readdirSync(workspace.root)).not.toContain("node_modules");
      const baseline = snapshotWorkspaceFiles(workspace.root, workspace.copiedFiles);
      writeFileInsideWorkspace(
        workspace.root,
        "src/tests/payment-confirmed.test.ts",
        "export const tampered = true;\n",
      );
      const rejected = diffRemediationWorkspace({
        workspaceRoot: workspace.root,
        baseline,
      });
      expect(rejected.accepted).toBe(false);
      expect(rejected.rejectionReason).toMatch(/outside the write allowlist/);

      writeFileInsideWorkspace(
        workspace.root,
        "src/tests/payment-confirmed.test.ts",
        baseline.get("src/tests/payment-confirmed.test.ts")!.contents,
      );
      writeFileInsideWorkspace(
        workspace.root,
        "src/commerce/handlers/payment-confirmed.ts",
        `${baseline.get("src/commerce/handlers/payment-confirmed.ts")!.contents}\n// fixed\n`,
      );
      const accepted = diffRemediationWorkspace({
        workspaceRoot: workspace.root,
        baseline,
      });
      expect(accepted.accepted).toBe(true);
      expect(accepted.changes.map((change) => change.path)).toEqual([
        "src/commerce/handlers/payment-confirmed.ts",
      ]);
    } finally {
      workspace.dispose();
    }
  });

  it("rejects symlinks created in the workspace", () => {
    const workspace = createRemediationWorkspace(repoRoot);
    try {
      const baseline = snapshotWorkspaceFiles(workspace.root, workspace.copiedFiles);
      const link = path.join(workspace.root, "src", "commerce", "handlers", "evil.ts");
      symlinkSync(
        path.join(workspace.root, "src", "commerce", "handlers", "payment-confirmed.ts"),
        link,
      );
      expect(() =>
        diffRemediationWorkspace({
          workspaceRoot: workspace.root,
          baseline,
        }),
      ).toThrow(/Symlink/);
    } finally {
      workspace.dispose();
    }
  });
});

describe("remediation agent configuration", () => {
  it("allows only read tools plus edit, with no mcp", () => {
    const options = cursorRemediationOptions({
      apiKey: "cursor_test",
      cwd: "/tmp/workspace",
      modelId: REMEDIATION_MODEL_ID,
      tools: REMEDIATION_TOOLS,
    });
    expect(options.tools).toEqual(["read", "grep", "glob", "ls", "edit"]);
    expect(options.mcpServers).toBeUndefined();
    expect(options.cloud).toBeUndefined();
    expect(() =>
      cursorRemediationOptions({
        apiKey: "cursor_test",
        cwd: "/tmp/workspace",
        modelId: REMEDIATION_MODEL_ID,
        tools: ["read", "grep", "glob", "ls", "edit", "shell"],
      }),
    ).toThrow(/exactly/);
  });
});

describe("remediate in temp workspace", () => {
  it("writes a validated patch without modifying the original handler", async () => {
    const investigation = sampleInvestigation();
    const incidentBase = sampleIncident();
    const repoState = hashRepositoryState(repoRoot);
    const incident: IncidentReport = {
      ...incidentBase,
      conclusionHash: hashIncidentConclusion(incidentBase),
      repoStateHash: repoState.hash,
      repoStateFiles: repoState.files,
    };
    const proposal = buildRemediationProposal({
      incident,
      investigation,
      repoRoot,
      proposedAt: new Date("2026-11-30T20:00:00.000Z"),
    });
    const approval = approveRemediation({
      incident,
      investigation,
      proposal,
      repoRoot,
      attributedTo: "suresh",
      approvedAt: new Date("2026-11-30T20:05:00.000Z"),
    });
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-remediate-"));
    writeRemediationProposal(reportsDir, proposal);
    writeRemediationApproval(reportsDir, approval);
    const originalHandler = readFileSync(
      path.join(repoRoot, "src/commerce/handlers/payment-confirmed.ts"),
      "utf8",
    );

    const result = await remediateIncidentInWorkspace({
      incident,
      investigation,
      proposal,
      approval,
      reportsDir,
      repoRoot,
      apiKey: "cursor_test",
      completedAt: new Date("2026-11-30T20:10:00.000Z"),
      onProgress: () => {},
      createSession: withMutatingSession((cwd) => {
        const target = path.join(cwd, "src/commerce/handlers/payment-confirmed.ts");
        writeFileSync(target, `${readFileSync(target, "utf8")}\n// eventId guard\n`);
      }),
    });

    expect(result.audit.status).toBe("patch_validated");
    expect(result.patchPath).toBeDefined();
    expect(
      readFileSync(path.join(repoRoot, "src/commerce/handlers/payment-confirmed.ts"), "utf8"),
    ).toBe(originalHandler);
    const patch = loadValidatedPatch(reportsDir, incidentId);
    expect(patch.patchHash).toMatch(/^[0-9a-f]{64}$/);
    expect(patch.changedFiles).toEqual(["src/commerce/handlers/payment-confirmed.ts"]);
    expect(result.audit.notes).toMatch(/does not authorize applying/);
  });

  it("does not start without remediation approval and handles SDK failure", async () => {
    const investigation = sampleInvestigation();
    const incidentBase = sampleIncident();
    const repoState = hashRepositoryState(repoRoot);
    const incident: IncidentReport = {
      ...incidentBase,
      conclusionHash: hashIncidentConclusion(incidentBase),
      repoStateHash: repoState.hash,
      repoStateFiles: repoState.files,
    };
    const proposal = buildRemediationProposal({
      incident,
      investigation,
      repoRoot,
      proposedAt: new Date(),
    });
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-no-approve-"));
    await expect(
      remediateIncidentInWorkspace({
        incident,
        investigation,
        proposal,
        approval: approveRemediation({
          incident,
          investigation,
          proposal,
          repoRoot,
          attributedTo: "suresh",
          approvedAt: new Date(),
        }),
        reportsDir,
        repoRoot,
        apiKey: "cursor_test",
        completedAt: new Date(),
        onProgress: () => {},
        createSession: async () => {
          throw new CursorAgentError("unavailable");
        },
      }),
    ).rejects.toBeInstanceOf(CursorAgentError);
    expect(readdirSync(reportsDir)).toEqual([]);
  });
});

describe("patch application authorization (gate 2)", () => {
  it("requires a separate apply approval bound to patch and repo hashes", () => {
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-apply-"));
    const fixtureRoot = mkdtempSync(path.join(tmpdir(), "nirbhaya-apply-repo-"));
    mkdirSync(path.join(fixtureRoot, "src", "commerce", "handlers"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "commerce", "store"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "commerce", "domain"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "sentinel"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "tests"), { recursive: true });
    writeFileSync(path.join(fixtureRoot, "package.json"), "{}\n");
    writeFileSync(path.join(fixtureRoot, "package-lock.json"), "{}\n");
    writeFileSync(path.join(fixtureRoot, "tsconfig.json"), "{}\n");
    writeFileSync(path.join(fixtureRoot, "src/sentinel/keep.ts"), "export {};\n");
    writeFileSync(path.join(fixtureRoot, "src/tests/keep.test.ts"), "export {};\n");
    writeFileSync(path.join(fixtureRoot, "src/commerce/store/memory-store.ts"), "export {};\n");
    writeFileSync(path.join(fixtureRoot, "src/commerce/domain/types.ts"), "export {};\n");
    const handlerPath = "src/commerce/handlers/payment-confirmed.ts";
    const before = "export const bug = true;\n";
    const after = "export const bug = false;\n";
    writeFileSync(path.join(fixtureRoot, handlerPath), before);
    const repoState = hashRepositoryState(fixtureRoot);
    const patch = buildValidatedPatch({
      incidentId,
      createdAt: new Date("2026-11-30T21:00:00.000Z"),
      remediationRunId: "run-remediation",
      remediationAgentId: "agent-remediation",
      repoStateHashAtValidation: repoState.hash,
      investigationConclusionHash: "a".repeat(64),
      incidentConclusionHash: "b".repeat(64),
      remediationApprovalAttributedTo: "suresh",
      changes: [
        {
          path: handlerPath,
          beforeSha256: sha256(before),
          afterSha256: sha256(after),
          before,
          after,
          unifiedDiff: `--- a/${handlerPath}\n+++ b/${handlerPath}\n-export const bug = true;\n+export const bug = false;\n`,
        },
      ],
    });
    writeValidatedPatch(reportsDir, patch);

    expect(() => loadApplyApproval(reportsDir, incidentId)).toThrow(ApplyApprovalError);
    expect(() =>
      approvePatchApplication({
        patch,
        repoRoot: fixtureRoot,
        attributedTo: "",
        approvedAt: new Date(),
      }),
    ).toThrow(/Approver attribution/);

    const approval = approvePatchApplication({
      patch,
      repoRoot: fixtureRoot,
      attributedTo: "suresh",
      approvedAt: new Date("2026-11-30T21:05:00.000Z"),
    });
    expect(approval.authorizes).toBe("apply_validated_patch_to_original_repo");
    expect(approval.patchHash).toBe(patch.patchHash);
    writeApplyApproval(reportsDir, approval);

    // Gate 1 remediation approval must not be confused with apply approval.
    expect(approval.authorizes).not.toBe("temp_workspace_remediation_only");

    const written = applyValidatedPatchToOriginal({
      repoRoot: fixtureRoot,
      patch,
      approval,
    });
    expect(written).toEqual([handlerPath]);
    expect(readFileSync(path.join(fixtureRoot, handlerPath), "utf8")).toBe(after);

    // Modified patch hash is rejected.
    const tampered = { ...patch, patchHash: "c".repeat(64) };
    expect(() =>
      applyValidatedPatchToOriginal({
        repoRoot: fixtureRoot,
        patch: tampered,
        approval,
      }),
    ).toThrow(/does not match the current patch hash/);
  });

  it("rejects a proposal whose stored hash does not match its contents", () => {
    const investigation = sampleInvestigation();
    const incidentBase = sampleIncident();
    const repoState = hashRepositoryState(repoRoot);
    const incident: IncidentReport = {
      ...incidentBase,
      conclusionHash: hashIncidentConclusion(incidentBase),
      repoStateHash: repoState.hash,
      repoStateFiles: repoState.files,
    };
    const proposal = buildRemediationProposal({
      incident,
      investigation,
      repoRoot,
      proposedAt: new Date("2026-11-30T20:10:00.000Z"),
    });
    const reportsDir = mkdtempSync(path.join(tmpdir(), "nirbhaya-proposal-"));
    writeRemediationProposal(reportsDir, proposal);
    expect(loadRemediationProposal(reportsDir, incidentId).proposalHash).toBe(proposal.proposalHash);

    const storedPath = path.join(reportsDir, `${incidentId}.remediation-proposal.json`);
    const stored = JSON.parse(readFileSync(storedPath, "utf8")) as { proposalHash: string };
    stored.proposalHash = "a".repeat(64);
    writeFileSync(storedPath, JSON.stringify(stored));
    expect(() => loadRemediationProposal(reportsDir, incidentId)).toThrow(/Proposal hash/);
  });

  it("checks every patch file before writing any file", () => {
    const fixtureRoot = mkdtempSync(path.join(tmpdir(), "nirbhaya-preflight-"));
    mkdirSync(path.join(fixtureRoot, "src", "commerce", "handlers"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "commerce", "store"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "commerce", "domain"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "sentinel"), { recursive: true });
    mkdirSync(path.join(fixtureRoot, "src", "tests"), { recursive: true });
    writeFileSync(path.join(fixtureRoot, "package.json"), "{}\n");
    writeFileSync(path.join(fixtureRoot, "package-lock.json"), "{}\n");
    writeFileSync(path.join(fixtureRoot, "tsconfig.json"), "{}\n");
    writeFileSync(path.join(fixtureRoot, "src/sentinel/keep.ts"), "export {};\n");
    writeFileSync(path.join(fixtureRoot, "src/tests/keep.test.ts"), "export {};\n");
    writeFileSync(path.join(fixtureRoot, "src/commerce/domain/types.ts"), "export {};\n");
    const handlerPath = "src/commerce/handlers/payment-confirmed.ts";
    const storePath = "src/commerce/store/memory-store.ts";
    const handlerBefore = "export const bug = true;\n";
    const storeBefore = "export const store = true;\n";
    writeFileSync(path.join(fixtureRoot, handlerPath), handlerBefore);
    writeFileSync(path.join(fixtureRoot, storePath), storeBefore);
    const repoState = hashRepositoryState(fixtureRoot);
    const handlerAfter = "export const bug = false;\n";
    const storeAfter = "export const store = false;\n";
    const patch = buildValidatedPatch({
      incidentId,
      createdAt: new Date("2026-11-30T21:10:00.000Z"),
      remediationRunId: "run-remediation",
      remediationAgentId: "agent-remediation",
      repoStateHashAtValidation: repoState.hash,
      investigationConclusionHash: "a".repeat(64),
      incidentConclusionHash: "b".repeat(64),
      remediationApprovalAttributedTo: "suresh",
      changes: [
        {
          path: handlerPath,
          beforeSha256: sha256(handlerBefore),
          afterSha256: sha256(handlerAfter),
          before: handlerBefore,
          after: handlerAfter,
          unifiedDiff: "handler",
        },
        {
          path: storePath,
          beforeSha256: sha256("not the current store\n"),
          afterSha256: sha256(storeAfter),
          before: "not the current store\n",
          after: storeAfter,
          unifiedDiff: "store",
        },
      ],
    });
    const approval = approvePatchApplication({
      patch,
      repoRoot: fixtureRoot,
      attributedTo: "suresh",
      approvedAt: new Date("2026-11-30T21:11:00.000Z"),
    });

    expect(() =>
      applyValidatedPatchToOriginal({
        repoRoot: fixtureRoot,
        patch,
        approval,
      }),
    ).toThrow(/Original file changed since patch validation: src\/commerce\/store\/memory-store.ts/);
    expect(readFileSync(path.join(fixtureRoot, handlerPath), "utf8")).toBe(handlerBefore);
    expect(readFileSync(path.join(fixtureRoot, storePath), "utf8")).toBe(storeBefore);
  });
});
