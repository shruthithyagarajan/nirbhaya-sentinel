# Nirbhaya interview talk track

Copy this into a document and keep it off the shared screen. Spoken lines are in quotes. Bracketed lines are actions.

## 0:00 — Open

"I'll use a production-style incident at Nirbhaya, a multi-brand retailer, to show how I would investigate and fix it in Grok Build. The interesting part is not that an agent can edit a file. It is that the agent can gather evidence, stay inside an approval boundary, and hand the result to the same checks a team already trusts."

"Before I touch the incident, here is the workspace. On the left are the repository and earlier conversations. In the center is the agent, where the plan and the work stay visible. On the right are the files, terminal, and browser. I can choose the model for the kind of work in front of me. For root cause, I want a high-reasoning model."

## 2:00 — Repository

"This repository is the commerce path for Studio, Adorn, and Atelier, plus a small incident workflow called Sentinel. Sentinel can reproduce an incident, read Jira, and prepare a fix. It cannot apply that fix to the original tree until a person approves it twice: once to work in an isolated workspace, and once to apply the exact validated patch."

[Ask mode.]

"Explain this repository to a new engineer. Cover the commerce path, the Sentinel workflow, the Jira sources, and the two approval gates. Do not modify files."

## 3:00 — Jira

"The ticket queue is a real Jira project. If that connection is down, the same facts are in a local read-only fixture, and I will say which source I am using."

[Run `/triage-jira`.]

"The queue is sorted by priority. KAN-2 is the critical open incident: an Atelier customer was charged once, but the leather tote was reserved twice after the payment provider retried the confirmation. The ticket tells me the symptom and the acceptance criteria. It does not tell me the cause. I am going to go find that in the code."

## 5:00 — Debug

[Debug mode.]

"Debug KAN-2. Reproduce the reported behavior from the repository, separate what Jira reports from what the code does, and do not modify files."

"What I want back is a citation, not a hunch. The handler treats the provider's delivery id as the identity of the payment. A retry keeps the business event the same and changes the delivery id, so the second attempt looks new and reserves inventory again."

## 8:00 — Plan

[Plan mode.]

"Plan the smallest fix. A repeated business event must reserve inventory once. An exact replay of the same delivery must still be ignored. A second, different payment for an order that is already paid must still be rejected. Do not change the tests. Tell me how to verify it and how to roll it back."

"I am going to pause on that plan. The tests that describe the right behavior are already red. I do not want an agent rewriting the contract in order to look green."

## 9:30 — Gates

"I am not going to ask an unrestricted agent to edit the repository. Sentinel has to reproduce the incident, investigate with read-only tools, and write a proposal. I approve the isolated attempt. It comes back with a patch. I read that patch, and only then do I approve applying that exact patch."

```bash
npm run sentinel:reproduce
export INCIDENT_ID="inc_<generated-id>"
npm run sentinel:investigate -- --incident "$INCIDENT_ID" --issue KAN-2
npm run sentinel:propose -- --incident "$INCIDENT_ID"
npm run sentinel:approve-remediation -- --incident "$INCIDENT_ID" --approver "Shruthi Thyagarajan"
npm run sentinel:remediate -- --incident "$INCIDENT_ID"
npm run sentinel:approve-apply -- --incident "$INCIDENT_ID" --approver "Shruthi Thyagarajan"
npm run sentinel:apply -- --incident "$INCIDENT_ID"
npm test
```

"The name on the approval is attribution. It is not an identity check. The control is that nothing is applied without that second record, and the tests run outside the agent that wrote the patch."

## 13:00 — Review

"The local suite is now green. That is necessary and not sufficient. I want this on a pull request, with the trusted check running in GitHub and Bugbot reading the diff. Bugbot is the reviewer here. Sentinel authored the fix. I still merge."

[Open the pull request. Show the handler diff, the check, and the Bugbot review.]

"If Bugbot finds something I missed, that patch goes through the same validation. I would not treat an automatic review comment as permission to change production."

## Close

"The demo is the path I want a team to trust: evidence from the ticket and the code, a small plan, a human gate before implementation, a second gate before the original tree changes, and an independent test and review after that."

## If something fails

"Live Jira is not connected, so I am continuing from the local fixture. It has the same KAN-2 facts."

"The agent call did not complete. I prepared a fallback pull request from this same baseline. I am opening that and labeling it as fallback, not as a result from this live run."
