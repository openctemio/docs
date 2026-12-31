---
title: Sub-task and Task
parent: Issue types
grand_parent: Run CTEM in Jira
nav_order: 4
description: The Sub-task and Task issue types of the CTEM space, their shared three-status workflow, fields and visibility.
---

# Sub-task and Task
{: .no_toc }

Both types use the shared **CTEM Basic** workflow (To Do, In Progress, Done)
described on the [Epic](epic.md#workflow-essentials) page. Full does not
change them.

1. TOC
{:toc}

## Sub-task

### What it is for

A Sub-task is one part of a finding handed to someone else. Example: an
application flaw also needs the database team to limit the application's
database account, so the finding's assignee creates the Sub-task "Limit the
application's database account" under `[FIND-123]`.

A finding that one person fixes needs no Sub-task. **A Sub-task that is done
does not close the finding**; only Retest passed on the finding does.

### Statuses and workflow

| Status | Category | Meaning |
|---|---|---|
| To Do | To Do | Not started |
| In Progress | In Progress | Being worked on |
| Done | Done | Finished or cancelled. The resolution says which |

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

### Fields

| Field | Required | Who fills it | Notes |
|---|---|---|---|
| Summary | Create | the creator | No prefix |
| Description | no | the creator | What to do |
| Assignee | no | the creator | The person in the other team |
| Due date | no | the creator | Not later than the finding's due date |
| Security level | automatic | Jira | A Sub-task always has its parent's level |

### Resolutions, automation, access, boards

- Resolutions: Done when finished, Won't Do when cancelled.
- Automation: none in Essentials. In Full, the Emergency rule creates a
  "rotate the secret" Sub-task with a 24 hour due date when a secret leaks.
- Create: Members and Security verdicts, from inside the finding.
- See: a Sub-task follows its parent's security level, so a person assigned
  only to the Sub-task sees the Sub-task but not the finding. Add them to the
  finding's **Participants** if they need to read it.
- Boards: none of its own. Sub-tasks show on the parent finding and in the
  "My work" filter.

## Task

### What it is for

A Task is the security team's own program work, not tied to a finding.
Example: "Review the scope list for the first quarter", or preparing a
pentest. Security creates Tasks by hand; in Full a rule creates the quarterly
system-table review Task. The assignee presses Done when finished.

Add Task to the space's issue type scheme (Jira's own Task type is fine).

### Statuses and workflow

The same as Sub-task above: To Do, In Progress, Done, with Start, Done and
Cancel.

### Fields

| Field | Required | Who fills it | Notes |
|---|---|---|---|
| Summary | Create | Security, a rule | No prefix |
| Description | no | Security | What to do |
| Assignee | no | Security | Who does it |
| Due date | no | Security, a rule | |

### Resolutions, automation, access, boards

- Resolutions: Done when finished, Won't Do when cancelled.
- Automation: none in Essentials. In Full, the system-table review rule
  creates one Task each quarter.
- Create: Members and Security verdicts; in practice Security.
- See: default level Restricted.
- Boards: the **Program** board and the "My work" filter.
