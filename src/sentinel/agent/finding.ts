export interface InvestigationEvidence {
  readonly path: string;
  readonly lines: string;
  readonly note: string;
}

export interface JiraInvestigationContext {
  readonly project: string;
  readonly status: string;
  readonly priority: string;
  readonly assignee: string;
  readonly description: string;
  readonly initialObservations: readonly string[];
  readonly acceptanceCriteria: readonly string[];
}

export interface InvestigationFinding {
  readonly incidentId: string;
  readonly jiraIssueKey: string;
  readonly jiraTitle: string;
  readonly jiraContext: JiraInvestigationContext;
  /** Facts taken from the Jira ticket through MCP. Not conclusions from code. */
  readonly jiraFacts: readonly string[];
  /** Conclusions established by inspecting the repository. */
  readonly codeConclusions: readonly string[];
  readonly rootCause: string;
  readonly explanation: string;
  readonly evidence: readonly InvestigationEvidence[];
  readonly affectedComponents: readonly string[];
  readonly businessImpact: string;
  readonly recommendedFix: string;
  readonly proposedVerificationTests: readonly string[];
  readonly confidence: "low" | "medium" | "high";
  readonly limitations: string;
}

const confidences = new Set(["low", "medium", "high"]);

export function parseInvestigationFinding(
  text: string,
  expectedIncidentId: string,
): InvestigationFinding {
  const body = extractJson(text);
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    throw new FindingParseError("The investigation result was not valid JSON.");
  }
  if (!isRecord(parsed)) {
    throw new FindingParseError("The investigation result was not a JSON object.");
  }

  const incidentId = requiredString(parsed, "incidentId");
  if (incidentId !== expectedIncidentId) {
    throw new FindingParseError(
      `The investigation result names incident ${incidentId}, expected ${expectedIncidentId}.`,
    );
  }

  const confidence = requiredString(parsed, "confidence");
  if (!confidences.has(confidence)) {
    throw new FindingParseError("confidence must be low, medium, or high.");
  }

  return {
    incidentId,
    jiraIssueKey: requiredString(parsed, "jiraIssueKey"),
    jiraTitle: requiredString(parsed, "jiraTitle"),
    jiraContext: requiredJiraContext(parsed),
    jiraFacts: requiredStringList(parsed, "jiraFacts"),
    codeConclusions: requiredStringList(parsed, "codeConclusions"),
    rootCause: requiredString(parsed, "rootCause"),
    explanation: requiredString(parsed, "explanation"),
    evidence: requiredEvidence(parsed),
    affectedComponents: requiredStringList(parsed, "affectedComponents"),
    businessImpact: requiredString(parsed, "businessImpact"),
    recommendedFix: requiredString(parsed, "recommendedFix"),
    proposedVerificationTests: requiredStringList(parsed, "proposedVerificationTests"),
    confidence: confidence as InvestigationFinding["confidence"],
    limitations: requiredString(parsed, "limitations"),
  };
}

export class FindingParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FindingParseError";
  }
}

function requiredJiraContext(record: Record<string, unknown>): JiraInvestigationContext {
  const value = record["jiraContext"];
  if (!isRecord(value)) {
    throw new FindingParseError("jiraContext must be an object.");
  }
  return {
    project: requiredString(value, "project"),
    status: requiredString(value, "status"),
    priority: requiredString(value, "priority"),
    assignee: requiredString(value, "assignee"),
    description: requiredString(value, "description"),
    initialObservations: requiredStringList(value, "initialObservations"),
    acceptanceCriteria: requiredStringList(value, "acceptanceCriteria"),
  };
}

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced?.[1]?.trim() ?? trimmed;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new FindingParseError("The investigation result did not contain a JSON object.");
  }
  return body.slice(start, end + 1);
}

function requiredEvidence(record: Record<string, unknown>): InvestigationEvidence[] {
  const value = record["evidence"];
  if (!Array.isArray(value) || value.length === 0) {
    throw new FindingParseError("evidence must list at least one file reference.");
  }
  return value.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new FindingParseError(`evidence[${index}] must be an object.`);
    }
    return {
      path: requiredString(entry, "path"),
      lines: requiredString(entry, "lines"),
      note: requiredString(entry, "note"),
    };
  });
}

function requiredStringList(record: Record<string, unknown>, key: string): string[] {
  const value = record[key];
  if (!Array.isArray(value) || value.length === 0) {
    throw new FindingParseError(`${key} must be a non-empty list.`);
  }
  return value.map((entry, index) => {
    if (typeof entry !== "string" || entry.trim().length === 0) {
      throw new FindingParseError(`${key}[${index}] must be a non-empty string.`);
    }
    return entry;
  });
}

function requiredString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new FindingParseError(`${key} must be a non-empty string.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
