---
title: Remediation Task (Full)
parent: Issue types
grand_parent: Run CTEM in Jira
nav_order: 5
description: The Remediation Task issue type of the Full level, one fix that closes many findings, with its workflow, fields and rules.
---

# Remediation Task (Full)
{: .no_toc }

1. TOC
{:toc}

## What it is for

A Remediation Task is one fix that closes many findings at once. Example:
`[FIX-160] Upgrade the logging library on twelve servers`, linked with
"resolves" to the twelve findings it fixes.

Use it when the fixing team has no Jira space of its own, or when the fix
spans several teams or shared infrastructure. When the fixing team has its
own space, prefer a normal ticket there, linked to the findings with
"resolves". Security or a delivery lead creates the Remediation Task; the
fixing team does the work.

- One fix for many findings: Remediation Task.
- One finding split across teams: [Sub-task](task-and-subtask.md#sub-task).

A done Remediation Task does not close its findings. It moves them to Ready
for Retest, and Security retests each one.

## Statuses

| Status | Category | Meaning |
|---|---|---|
| Open | To Do | Created, not started |
| In progress | In Progress | The fixing team is working on it |
| Ready for verification | In Progress | Fixed; the linked findings wait for Security's retest |
| Done | Done | Security confirmed, or every linked finding is Closed |
| Cancelled | Done | Dropped |

## Workflow

Workflow name: **CTEM Remediation**.

```mermaid
stateDiagram-v2
    state "Open" as Open
    state "In progress" as InProgress
    state "Ready for verification" as Ready
    state "Done" as Done
    state "Cancelled" as Cancelled
    [*] --> Open
    Open --> InProgress: Start
    InProgress --> Ready: Ready for verification
    Ready --> InProgress: Back to work (S)
    Ready --> Done: Done (S)
    Open --> Cancelled: Cancel
    InProgress --> Cancelled: Cancel
```

| Transition | From → To | Who can press it | Screen and required input | Resolution, after it |
|---|---|---|---|---|
| Start | Open → In progress | Members, Delivery lead | Assignee required | |
| Ready for verification | In progress → Ready for verification | Members | Fix reference, Environment | A rule moves the linked findings from In fixing to Ready for Retest |
| Back to work | Ready for verification → In progress | Security verdicts | Comment | |
| Done | Ready for verification → Done | Security verdicts; a rule presses it when every linked finding is Closed | none | Fixed |
| Cancel | Open, In progress → Cancelled | Delivery lead, Security verdicts | Comment | Won't Do |

## Fields

| Field | Required | Who fills it | Notes |
|---|---|---|---|
| Summary | Create | the creator | What changes. The rule adds `[FIX-n]` |
| Description | Create | the creator | |
| Fix owner team | Create | the creator | The fixing team. The "Open remediation tasks" filter groups by it |
| Assignee | Start | Delivery lead | |
| Due date | automatic | a rule | The earliest due date of the linked findings, recomputed when a link is added |
| Fix reference, Environment | Ready for verification | the fixing team | reused from Finding |
| Links "resolves" | Create, at least one | the creator | |
| CTEM Tag | no | OpenCTEM mapping | `openctem` when OpenCTEM created it |
| Labels | no | OpenCTEM | Keep Labels on the create screen if OpenCTEM creates these issues |

## Resolutions

Fixed when done, Won't Do when cancelled.

## Automation

| Rule | What it does |
|---|---|
| Fix ticket done | On Ready for verification, moves the linked findings to Ready for Retest and comments. Presses Done when every linked finding is Closed |
| Priority and due date | Due date = the earliest due date of the linked findings |
| Title prefix | Adds `[FIX-n]` |

## Who can see and create it

Members, Delivery lead and Security verdicts can create it. Default level
Restricted.

## With OpenCTEM connected

OpenCTEM can file one issue per remediation task, in the issue type chosen
for **Remediation tasks**; choose Remediation Task. OpenCTEM then moves the
issue with the task's state, comments each move with the progress, and treats
Done on the issue as a fix claim for the task's open findings, which it then
verifies. Map the task states on the mapping's Status tab; see
[Connect OpenCTEM](connect-openctem.md#7-remediation-task-issues).

## Boards and filters

No board of its own (there are few). The "Open remediation tasks" filter and
the weekly dashboard show them. See
[Boards, filters and dashboards](boards-and-filters.md).
