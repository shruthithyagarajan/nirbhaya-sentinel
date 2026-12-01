---
name: triage-jira
description: Retrieves and summarizes the live Nirbhaya Jira queue, with the local read-only fixture as an explicit fallback. Use when the user asks to open, list, triage, or prioritize Jira issues for this repository.
disable-model-invocation: true
---

# Triage Nirbhaya Jira

1. Try the authenticated Atlassian MCP first. Search Jira with JQL:
   `labels = "nirbhaya-demo" AND statusCategory != Done ORDER BY priority DESC, updated DESC`.
   Request key, summary, priority, status, assignee, labels, description, and updated.
2. If the Atlassian MCP is unavailable because of authentication, network, site, or
   permission failure, call `list_open_issues` on the local `nirbhaya-jira` MCP server.
   Do not silently mix live and fallback results.
3. Label the displayed source as either `Live Atlassian Jira` or
   `Local deterministic fallback`.
4. An empty live result is not a connection failure. Report the empty queue instead of
   falling back and pretending fixture tickets are live.
5. Do not infer issue details that are absent from the selected tool result.
6. Sort and present the queue in the order returned by Jira.
7. For each issue show: key, priority, status, title, assignee, and labels.
8. Call out the highest-priority issue and ask whether to inspect it.
9. If an issue is selected, retrieve it from the same source used for the queue and summarize:
   - reported symptoms
   - initial observations
   - acceptance criteria
10. Keep ticket facts separate from conclusions drawn from source code.

This skill is read-only. Never create, edit, transition, or comment on Jira issues.
Ticket seeding is a separate setup operation and is never part of triage.
