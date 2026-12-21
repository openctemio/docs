---
title: Risk Exception
parent: Issue types
grand_parent: Run CTEM in Jira
nav_order: 2
description: The Risk Exception issue type, its approval workflow, fields, approval limits, resolutions and rules, at the Essentials and Full levels.
---

# Risk Exception
{: .no_toc }

1. TOC
{:toc}

## What it is for

A Risk Exception records a decision not to fix one or more findings for now.
Auditors ask three questions about every such decision: who approved it, why,
and until when. The Risk Exception answers all three, so it has its own
workflow instead of the shared one.

Example: `[EXC-151] Keep TLS 1.0 on the legacy payment gateway until 30 June`,
linked to the two findings it covers.

Anyone in the space may ask for an exception; usually a rule creates it when a
finding moves to **Risk review**. The approver decides. The exception ends when
it is rejected, expires or is revoked, and then the findings go back to the
fix queue.

An exception is never extended in place. When more time is needed, create a
new Risk Exception (in Full, **Renew** an expired one), so each approval stays
on record.

## Who approves, and for how long

The approver and the longest allowed end date follow the highest severity
among the linked findings. The values below are an example policy; agree your
own before you build the rules (see [Before you start](setup.md#before-you-start)).
The approver must not be the person who asked.

| Highest severity of the linked findings | Approver (the Assignee) | Longest end date |
|---|---|---|
| Critical | someone in the CISO group (Full: plus the system owner as second approver) | 30 days, renewable once |
| High | the security lead | 90 days |
| Medium | the system owner | 180 days |
| Low, Informational | the system owner | 365 days |
| Known exploited, or exploited in the wild | as Critical | 14 days |

## Statuses

| Status | Category | Meaning | Level |
|---|---|---|---|
| Draft | To Do | Being prepared, not sent for approval yet | Full |
| Pending approval | To Do | Waiting for the approver | Essentials |
| Approved | Done | In force until its end date | Essentials |
| Rejected | Done | Refused; the findings go back to fixing | Essentials |
| Expired | Done | The end date passed (Essentials: also revoked); the findings go back to fixing | Essentials |
| Revoked | Done | Withdrawn before its end date; the findings go back to fixing | Full |

## Workflow (Essentials)

Workflow name: **CTEM Exception**.

```mermaid
stateDiagram-v2
    state "Pending approval" as Pending
    state "Approved" as Approved
    state "Rejected" as Rejected
    state "Expired" as Expired
    [*] --> Pending: Create
    Pending --> Approved: Approve
    Pending --> Rejected: Reject
    Approved --> Expired: Expire (S)
    Approved --> Expired: Revoke (S)
    Approved --> Pending: H Revert (Automation only)
```

| Transition | From → To | Who can press it | Screen and required input | Resolution |
|---|---|---|---|---|
| Create | → Pending approval | anyone in the space, the "Create exception from Finding" rule | Create screen; validators make Assignee and Due date required | |
| Approve | Pending approval → Approved | the Assignee; Security verdicts (for rules and the OpenCTEM account). If the person who asked approves, a rule reverts it | CTEM Comment | Done |
| Reject | Pending approval → Rejected | the Assignee, Security verdicts | CTEM Comment | Declined |
| Expire | Approved → Expired | Security verdicts; the daily rule presses it on the end date | none | Expired |
| Revoke | Approved → Expired | Security verdicts, for example after a major change to the system | CTEM Comment: why | Cancelled |
| Revert (hidden) | Approved → Pending approval | the Automation user only | none | cleared |

Condition for Approve: **User is the Assignee** OR **User is in project role:
Security verdicts**. Validators on Create: **Field required** for Assignee and
Due date. Put the description template in the field configuration as the
default value of Description, for this issue type only.

## Workflow (Full)

Workflow name: **CTEM Exception Full**, a copy that adds Draft and Revoked.
Old exceptions keep their statuses: a revoked exception from the Essentials
time stays in Expired with resolution Cancelled, which still says what
happened.

```mermaid
stateDiagram-v2
    state "Draft" as Draft
    state "Pending approval" as Pending
    state "Approved" as Approved
    state "Rejected" as Rejected
    state "Expired" as Expired
    state "Revoked" as Revoked
    [*] --> Draft: Create
    Draft --> Pending: Submit
    Pending --> Draft: Send back
    Pending --> Approved: Approve
    Pending --> Rejected: Reject
    Approved --> Expired: Expire (Automation only)
    Approved --> Revoked: Revoke
    Expired --> Pending: Renew
    Approved --> Pending: H Revert (Automation only)
```

| Transition | From → To | Who can press it | Screen and required input | Resolution |
|---|---|---|---|---|
| Create | → Draft | anyone in the space, the draft rule | Create screen | |
| Submit | Draft → Pending approval | the reporter, Members | Exception type, Compensating control, Residual risk, Systems in scope, Risk owner, Requested expiry, at least one "excepts" link | |
| Send back | Pending approval → Draft | the Assignee, Security verdicts | Comment | |
| Approve | Pending approval → Approved | the Assignee, the Second approver, Security verdicts | Approved expiry (not later than the limit), comment. Critical needs Second approver filled | Done |
| Reject | Pending approval → Rejected | the Assignee, Security verdicts | Comment | Declined |
| Expire | Approved → Expired | the Automation user only | none | Expired |
| Revoke | Approved → Revoked | the Assignee, Security verdicts | Comment | Cancelled |
| Renew | Expired → Pending approval | the reporter, the Risk owner | new Requested expiry, comment | cleared |
| Revert (hidden) | Approved → Pending approval | the Automation user only | none | cleared |

## Fields

Essentials creates no new fields for the Risk Exception: it reuses existing
fields with a meaning of their own. Add the Risk Exception type to the context
of Severity, Affected system and Participants.

| Field | Meaning on a Risk Exception | Required | Level |
|---|---|---|---|
| Summary | Short name; the rule adds `[EXC-n]` | Create | Essentials |
| Description | Template: first line the exception type (Accept, Defer, Awaiting vendor fix, Freeze window), then the reason, the compensating control and the scope | Create | Essentials |
| Assignee | The approver, from the table above | Create (validator) | Essentials |
| Due date | The end date, not later than the limit | Create (validator) | Essentials |
| Participants | The risk owner, usually the system owner | no | Essentials |
| Severity | The remaining risk; the highest severity of the linked findings | no | Essentials |
| Affected system | The scope | no | Essentials |
| Links "excepts" | The findings it covers | at least one | Essentials |
| Security level | Always Exception, set by a rule | no | Essentials |
| Exception type | Accept, Defer, Awaiting vendor fix, Freeze window | Submit | Full |
| Compensating control | reused from Finding | Submit | Full |
| Residual risk | Critical, High, Medium, Low | Submit | Full |
| Systems in scope | multi-select, same list as Affected system | Submit | Full |
| Risk owner | reused from Finding | Submit | Full |
| Requested expiry | date | Submit | Full |
| Second approver | user, not the Assignee and not the reporter | Approve, when the highest severity is Critical | Full |
| Approved expiry | date; a rule copies it to Due date so old filters keep working | Approve | Full |

## Resolutions

Done when approved, Declined when rejected, Expired when the end date passes,
Cancelled when revoked. See [Resolutions](resolutions.md).

## Automation

| Rule | What it does | Level |
|---|---|---|
| Title prefix | Adds `[EXC-n]` | Essentials |
| System table and security level | Sets the Exception level on every new Risk Exception | Essentials |
| Create exception from Finding | Creates the exception when a finding enters Risk review (Managed by = Jira) | Essentials |
| Move findings with the exception | Approved: Approve the linked findings. Rejected: Reject them. Expired: Re-open them. Self-approval: Revert | Essentials |
| Daily reminders | 14 days before the end date: remind the approver and the risk owner. On the end date: Expire | Essentials |
| Draft exception, Exception link, Cross-checks | Full versions of the above (draft first, 30 and 7 day reminders, Exception ended on the findings) | Full |

Details: [Automation rules](automation.md).

## Who can see and create it

- **Create**: anyone in the space.
- **See**: only the people in the **Exception** security level: Security
  verdicts, the security lead and CISO groups, the Assignee (approver), the
  reporter and Participants (risk owner). Full adds the Second approver.
- Developers cannot open a Risk Exception, but they still know their finding
  is covered: on the finding they see the status Risk Accepted, the "is
  excepted by" link and the rule's comment with the end date.

## With OpenCTEM connected

When OpenCTEM manages a finding, the risk decision is made in OpenCTEM: a
**Risk review** in Jira opens an approval request there, and an approval in
OpenCTEM moves the Jira finding to Risk Accepted. The Jira rules that create
and follow Risk Exceptions run only on findings with **Managed by = Jira**,
so they do not compete with OpenCTEM. OpenCTEM does not create Risk Exception
issues. If your auditors want the record in Jira as well, Security creates the
Risk Exception by hand and links it. See
[Connect OpenCTEM](connect-openctem.md#9-risk-acceptance).

## Boards and filters

Essentials: the **Program** board, quick filters "Exceptions pending" and
"Exceptions ending soon", and the approver filters. Full: the **Exceptions**
board. See [Boards, filters and dashboards](boards-and-filters.md).
