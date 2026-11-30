---
name: triage-jira
description: Retrieves and summarizes the simulated Nirbhaya Jira queue through MCP. Use when the user asks to open, list, triage, or prioritize Jira issues for this repository.
disable-model-invocation: true
---

# Triage Nirbhaya Jira

1. Call `list_open_issues` on the `nirbhaya-jira` MCP server.
2. Do not infer issue details that are absent from the tool result.
3. Sort and present the queue in the order returned by Jira.
4. For each issue show: key, priority, status, title, assignee, and labels.
5. Call out the highest-priority issue and ask whether to inspect it.
6. If an issue is selected, call `get_issue` with its key and summarize:
   - reported symptoms
   - initial observations
   - acceptance criteria
7. Keep ticket facts separate from conclusions drawn from source code.

This skill is read-only. Never create, edit, transition, or comment on Jira issues.
