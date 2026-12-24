---
title: Epic (campaign)
parent: Issue types
grand_parent: Run CTEM in Jira
nav_order: 3
description: The Epic issue type used for CTEM campaigns, its workflow, fields, resolutions and rules, at the Essentials and Full levels.
---

# Epic (campaign)
{: .no_toc }

1. TOC
{:toc}

## What it is for

An Epic groups the findings of one campaign: a pentest, a red team exercise,
a scan wave, an audit, or the response to a new CVE. Security creates and
follows it, so the results of a whole campaign sit in one place.

Example: `[CAMP-140] Mobile app pentest, first quarter`, with its findings
pointing to it in their **Parent** field.

An Epic is done when the campaign ends. **Closing an Epic does not close its
findings**: each finding still needs its own retest.

## Statuses

| Status | Category | Meaning | Level |
|---|---|---|---|
| To Do | To Do | Planned, not started | Essentials |
| In Progress | In Progress | Running: findings are being created and fixed | Essentials |
| Retesting | In Progress | Testing is over; fixed findings are being retested | Full |
| Done | Done | Ended or cancelled. The resolution says which | Essentials |

## Workflow (Essentials)

Epic, Sub-task and Task share one three-status workflow, **CTEM Basic**. Full
keeps it for Sub-task and Task, so those two never change.

```mermaid
stateDiagram-v2
    state "To Do" as ToDo
    state "In Progress" as InProgress
    state "Done" as Done
    [*] --> ToDo
    ToDo --> InProgress: Start
    InProgress --> Done: Done
    ToDo --> Done: Cancel
    InProgress --> Done: Cancel
```

| Transition | From → To | Who can press it | Screen | Resolution |
|---|---|---|---|---|
| Start | To Do → In Progress | Members, Security verdicts | none | |
| Done | In Progress → Done | Members, Security verdicts | none | Done |
| Cancel | To Do, In Progress → Done | Members, Security verdicts | Comment: why | Won't Do |

When you publish CTEM Basic over an existing workflow, map the old statuses:
Backlog and Selected for Development to To Do, In Progress to In Progress,
Done to Done.

## Workflow (Full)

Workflow name: **CTEM Epic**, a copy of CTEM Basic with Retesting and a
Re-open. All three Essentials statuses stay, so the switch needs no status
mapping.

```mermaid
stateDiagram-v2
    state "To Do" as ToDo
    state "In Progress" as InProgress
    state "Retesting" as Retesting
    state "Done" as Done
    [*] --> ToDo
    ToDo --> InProgress: Start
    InProgress --> Retesting: Start retest
    InProgress --> Done: Done
    Retesting --> Done: Done
    ToDo --> Done: Cancel
    InProgress --> Done: Cancel
    Done --> InProgress: Re-open
```

| Transition | From → To | Who can press it | Screen | Resolution |
|---|---|---|---|---|
| Start | To Do → In Progress | Members, Security verdicts | none | |
| Start retest | In Progress → Retesting | Members, Security verdicts | none | |
| Done | In Progress, Retesting → Done | Members, Security verdicts | none | Done |
| Cancel | To Do, In Progress → Done | Members, Security verdicts | Comment: why | Won't Do |
| Re-open | Done → In Progress | Members, Security verdicts | Comment | cleared |

## Fields

| Field | Required | Who fills it | Notes | Level |
|---|---|---|---|---|
| Summary | Create | Security | The rule adds `[CAMP-n]` | Essentials |
| Description | Create | Security | Template: kind of campaign, systems in scope, testers (internal or the vendor), link to the report | Essentials |
| Start date, Due date | no | Security | First and last day of the campaign | Essentials |
| Attachment | no | Security | The report | Essentials |
| Security level | no | Security | Confidential for a red team exercise while it runs | Essentials |
| Labels | no | OpenCTEM | Keep Labels on the Epic create screen if OpenCTEM creates epics (see below) | Essentials |
| Engagement type | Create (see the note below) | Security | Pentest, Red team, VA cycle, Config review, Audit, Threat response, Validation exercise | Full |
| Systems in scope | no | Security | Same list as Affected system. The quarterly dashboard counts tested systems from it | Full |
| Tester | no | Security | Internal or the vendor's name | Full |
| Report link | no | Security | URL of the report | Full |
| CTEM Tag | no | Security, rules | `openctem-campaign` on epics OpenCTEM created | Full |

If OpenCTEM creates epics, it fills only built-in fields. A required custom
field without a default makes Jira refuse its epic: keep Engagement type
optional on the create screen and catch empty ones with a saved filter.

## Resolutions

Done when the campaign ends, Won't Do when it is cancelled.

## Automation

The title prefix rule adds `[CAMP-n]`. In Full, the security-level rule sets
Confidential on red team epics. No other rule acts on Epics.

## Who can see and create it

Members and Security verdicts can create Epics; in practice Security does.
The default level is Restricted. A developer can open the Epic of a finding
they are assigned to.

## With OpenCTEM connected

OpenCTEM can create an Epic for a remediation campaign, in the issue type
chosen for **Campaigns (epic)**, with the labels `openctem` and
`remediation-campaign`. It moves that Epic to Done when the campaign
completes.

Closing such an Epic in Jira **as fixed** (resolution Done or Fixed, or with
no resolution a status named Done, Fixed, Resolved, Complete or Completed)
tells OpenCTEM that every task of the campaign is fixed. OpenCTEM records the
fix claims and verifies each finding; it never closes findings or completes
the campaign because of the Epic. **Cancel**, Won't Do or a bare Closed claims
nothing: OpenCTEM leaves the tasks as they are and says so in a comment on the
Epic. See [Connect OpenCTEM](connect-openctem.md#8-campaign-epics).

## Boards and filters

The **Program** board, quick filter "Running campaigns". See
[Boards, filters and dashboards](boards-and-filters.md).
