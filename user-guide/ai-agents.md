---
title: "Organization settings > Organization > AI: AI agents"
parent: User guide
nav_order: 10.4
---

# Organization settings > Organization > AI: AI agents

![A marker moves down lines of text and keeps one]({{ site.baseurl }}/assets/images/scenes/reading.svg)

See how it works: [AI agents and approvals](../how-it-works/remediation/ai-agents.md).

An **AI agent** takes part in triage like a person, as its own service account. It calls
the same finding commands a person calls, with its own role and data scope, and its
changes go through the same approvals, audit log and notifications. People or teams answer
for it, and it pauses on its own when nobody does. An AI agent has a role that names its work:
analyst (the default), remediator, reporter, hunter or router. The console creates analysts;
another role is set through the API. The role grants nothing;
permissions come from the preset and from what its owners hold. See
[AI in OpenCTEM](../overview/ai.md) for the whole picture.

**Organization settings > Organization > AI** (`/settings/ai`), tab **Features**, has an **AI agents** section. Everyone who
can use AI may read the list; creating and changing AI agents needs
`service_accounts:manage` (owners and administrators by default).

## The list

Each row shows the AI agent's **Name**, **Preset**, **Status**, who is **Accountable** and
the date it must be attested by (**Attest by**).

| Status | Meaning |
|---|---|
| **Active** | It may act. |
| **Paused** | It does nothing until resumed. The reason is shown: **No active accountable owner**, **Attestation overdue**, **Paused by an administrator** or **Missing permissions**. |
| **Disabled** | Switched off by an administrator. It cannot be resumed by its owners. |

## Create an AI agent

1. Choose **New AI agent**. Creating one asks for a recent sign-in.
2. Enter a **Name** and an optional **Description**.
3. Choose the **Preset**:
   - **Suggest**: reads findings, comments and opens approval requests. It never changes
     a finding itself.
   - **Triage**: may also confirm a new finding (when the triage
     [use case](ai-use-cases.md) is on **Auto-apply**) and ask for a lower severity, as a request
     someone decides. A higher severity stays a comment. An AI agent does not assign findings.
4. Choose the **Accountable owners**, people or teams. At least one is required.
5. **Create**.

A preset is a fixed set of permissions defined by the platform. The person who sets it must
hold those permissions themselves. A fixed deny list keeps approving, verifying, deleting,
exporting, revealing secrets, bulk changes and administration with people: no preset and no
owner can give them to an AI agent. An AI agent never signs in, has no API key, no MCP
grant and no role of its own, never holds full data access and does not use a seat.

## Accountable owners and attestation

- An AI agent never does more than its accountable owners could do themselves: its
  effective permissions are capped by what they hold.
- Every 90 days an accountable person (or an administrator) must **Attest**: confirm that the
  preset, scope and behavior are still right. An accountable person can also **Pause** their own
  AI agent.
- It pauses by itself when no owner is active any more (someone left, a team was emptied) or
  when the attestation runs out. This is checked when a run starts and by an hourly sweep.
  It starts again by itself when you name a new owner (**Change owners**, after no owner was
  active) or attest (after the attestation ran out). An AI agent paused by an administrator needs
  **Resume**.
- **Attest**, **Change owners**, **Change preset**, **Resume** and **Delete** ask for a recent
  sign-in. **Disable** is the kill switch: it stops the AI agent until an
  administrator turns it back on, and keeps its history. **Delete** removes the service
  account and its access; what it did stays in each finding's history.

## What it does and how you see it

- Every item an AI agent produces carries one **AI** badge: "AI agent {name}" with a second
  line "Accountable: {owners}". In a finding's activity, a change an AI agent made names the AI
  agent and its accountable owners. An AI application connected over MCP and the built-in AI
  triage result keep their own labels.
- The audit log carries the same provenance. Each run records the AI agent, the model, the
  prompt and the fields sent and withheld.
- Anything that lowers risk (a false positive, an accepted risk or a lower severity) is
  an approval request that a person decides, whatever the organization's approval levels.
- When a person starts an analysis on demand, the AI agent leaves a false-positive verdict or
  a severity downgrade as a comment instead of filing the request, because that person could
  otherwise approve it as the second person. Scheduled and event-triggered runs still file the
  request. A higher severity is always a comment.
- Before the built-in AI agent asks for a false positive or a lower severity, the opinion must
  quote something a tool or the platform reported (text that came with the finding is not enough),
  and the model is asked a second time without the finding's own text. If either check fails, you
  get a comment that says the AI is unsure. An AI worker's opinion is never filed as a request.
- On a finding, **AI review** shows the AI agent's run: where it ran, the model, who started it,
  what the AI agent did and why something was not applied.
- Read-only AI assistance, such as an assistant answering a question, runs under the viewer's
  own permissions and writes nothing.
- From v0.36.1 each quote a built-in AI agent gives as evidence is looked for in the field it
  names. A verdict or severity backed by a quote that is not there becomes a comment ("A quote is
  not in the finding"), and a person decides.
- Output without real evidence, with a placeholder the platform did not issue, from a context
  with injection markers, or under 0.5 confidence is written as a comment only. A change always
  re-reads the finding first: a concurrent change by someone else is never overwritten.

Everything the AI agent is shown is masked first; see [Organization settings > Organization > AI: data masking](ai-data-masking.md).
The same rules for suggestions apply: [AI suggestions and approval](ai-suggestions-and-approval.md).

### What AI agents and API keys did

From v0.36.1 every change made by a connected AI application, a built-in AI agent or an API key
carries a label: which one, and for whom. It comes from the credential, cannot be changed or
removed, and is in the audit log. To find what they did:

- in the findings list, **Query** mode, filter by the `via` field (`any` for any AI agent);
- in a findings export, the **AI agents** column names the agents that worked on each finding;
- through the API, the same `via` filter on findings, approvals, scan runs, remediation tasks and
  the audit log.

The console has no badge and no filter list for these labels: use the three ways above. A pentest
campaign's client sees none of them. Changes made before the upgrade have none.

The console shows these sections only when the server offers their routes. For the API, see
[AI triage](../api/ai-triage.md#ai-agents-and-analysis).
