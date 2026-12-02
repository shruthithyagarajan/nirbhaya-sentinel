---
name: triage-jira
description: Retrieves and summarizes the Nirbhaya Jira queue. Tries live Atlassian Jira first and falls back to the local nirbhaya-jira fixture. Use when the user asks to open, list, triage, or prioritize Jira issues for this repository.
disable-model-invocation: true
---

# Triage Nirbhaya Jira

Label the source of every queue before listing issues. Keep ticket facts separate from conclusions drawn from source code.

Every issue key in the queue, and every later mention of a selected key, must be a markdown link to the live issue:

`[KAN-1](https://shruthisworkspace-12043216.atlassian.net/browse/KAN-1)`

Build each link as `https://shruthisworkspace-12043216.atlassian.net/browse/<KEY>`. Do this for live Jira and for the local fixture. A bare key is not enough, because the workspace cannot open it.

## Live Jira

1. Use the authenticated Atlassian MCP tools. Do not call `nirbhaya-jira` on this attempt.
2. Search project `KAN` with JQL:
   `project = KAN AND statusCategory != Done ORDER BY priority ASC, updated DESC`
3. If that search returns issues, label the source `live Jira`.
4. Present the queue in the returned order. The key column must be the markdown link above. Also show priority, status, title, assignee, and labels.
5. Name the highest-priority open issue and ask whether to inspect it. If both `KAN-1` and `KAN-2` are open, say they are two occurrences of the same reported symptom and ask which occurrence to inspect.
6. For the selected issue, retrieve the full Atlassian issue. Link the key, then summarize symptoms, initial observations, and acceptance criteria.

## Local fallback

Use this path only when Atlassian authentication, connection, or search fails. Say that live Jira was unavailable and label the source `local Jira fixture`.

1. Call `list_open_issues` on the `nirbhaya-jira` MCP server.
2. Do not infer issue details that are absent from the tool result.
3. Present the queue in the order returned by the tool.
4. For each issue show the linked key, priority, status, title, assignee, and labels.
5. Name the highest-priority open issue and ask whether to inspect it.
6. If an issue is selected, call `get_issue` with its key. Link the key, then summarize:
   - reported symptoms
   - initial observations
   - acceptance criteria

This skill is read-only. Never create, edit, transition, or comment on Jira issues. Investigation and remediation stay read-only with respect to Jira.
