---
name: triage-jira
description: Retrieves and summarizes the live Nirbhaya Jira queue, with the local read-only queue as an explicit fallback. Use when the user asks to open, list, triage, or prioritize Jira issues for this repository.
disable-model-invocation: true
---

# Triage Nirbhaya Jira

1. Try the authenticated Atlassian MCP first. Search Jira with JQL:
   `project = KAN AND statusCategory != Done ORDER BY priority DESC, updated DESC`.
   Request key, summary, priority, status, assignee, labels, description, and updated.
2. If the Atlassian MCP is unavailable because of authentication, network, site, or
   permission failure, call `list_open_issues` on the local `nirbhaya-jira` MCP server.
   Do not silently mix live and fallback results.
3. Label the displayed source as either `Live Atlassian Jira` or
   `Local deterministic fallback`.
4. An empty live result is not a connection failure. Report the empty queue instead of
   falling back and treating local tickets as live.
5. Do not infer issue details that are absent from the selected tool result.
6. Sort and present the queue in the order returned by Jira.
7. For each issue show: key, priority, status, title, assignee, and labels.
   When the source is Live Atlassian Jira, the key cell must be a markdown link
   to that issue, not plain text. Use the site `url` from
   `getAccessibleAtlassianResources` and this form:
   `[KAN-2](https://<site>.atlassian.net/browse/KAN-2)`.
   Strip a trailing slash from the site URL before appending `/browse/<key>`.
   Link every row. When the source is the local fallback, keep keys as plain
   text, because that local queue does not return browse URLs.
8. Call out the highest-priority issue as a markdown link to the same browse
   URL, and ask whether to inspect it.
9. If an issue is selected, retrieve it from the same source used for the queue and summarize:
   - reported symptoms
   - initial observations
   - acceptance criteria
10. Keep ticket facts separate from conclusions drawn from source code.

This skill is read-only. Never create, edit, transition, or comment on Jira issues.
Creating tickets is a separate setup operation and is never part of triage.
