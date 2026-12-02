import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { INTERVIEW_ISSUE_KEY, REHEARSAL_ISSUE_KEY } from "./fixture.js";
import { jiraMcpServerConfig } from "./mcp-config.js";

const repoRoot = path.resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const config = jiraMcpServerConfig(repoRoot);
if (!("command" in config)) {
  throw new Error("Expected a stdio Jira MCP config.");
}

const transport = new StdioClientTransport({
  command: config.command,
  args: config.args ?? [],
  cwd: config.cwd ?? repoRoot,
  env: process.env as Record<string, string>,
});
const client = new Client({ name: "nirbhaya-jira-demo", version: "1.0.0" });

try {
  await client.connect(transport);
  const tools = await client.listTools();
  console.log(`tools ${tools.tools.map((tool) => tool.name).join(",")}`);
  const queue = await client.callTool({
    name: "list_open_issues",
    arguments: {},
  });
  console.log("open issues");
  console.log(JSON.stringify(queue, null, 2));
  for (const issueKey of [REHEARSAL_ISSUE_KEY, INTERVIEW_ISSUE_KEY]) {
    const result = await client.callTool({
      name: "get_issue",
      arguments: { issueKey },
    });
    console.log(JSON.stringify(result, null, 2));
  }
} finally {
  await client.close();
}
