---
title: Issue types
parent: Run CTEM in Jira
nav_order: 1
has_children: true
description: The issue types of the CTEM space, what each one is for, how they link, and why there is no issue type for systems.
---

# Issue types
{: .no_toc }

The CTEM space uses five issue types at the Essentials level and six at the
Full level. This page says what each one is for and how they connect. Each
type then has its own page with the same parts: purpose, statuses, workflow,
fields, resolutions, automation, who can see and create it, and where it
shows up.

1. TOC
{:toc}

## The types

| Type | What it is for | Level | Example summary |
|---|---|---|---|
| [Finding](finding.md) | One weakness on one system in one environment. Security, a scanner or OpenCTEM creates it, the owner's team fixes it, Security checks the fix | Essentials | [FIND-123] SQL injection on the login page |
| [Epic](epic.md) | A campaign: one pentest, red team exercise, scan wave or audit, or the response to a new CVE. Groups its findings | Essentials | [CAMP-140] Mobile app pentest, first quarter |
| [Risk Exception](risk-exception.md) | A decision not to fix one or more findings for now, with an approver and an end date | Essentials | [EXC-151] Keep TLS 1.0 on the legacy payment gateway until 30 June |
| [Sub-task](task-and-subtask.md#sub-task) | One part of a finding handed to another team, for example the database team's part of an application flaw | Essentials | Limit the application's database account (under [FIND-123]) |
| [Task](task-and-subtask.md#task) | The security team's own program work, not tied to a finding | Essentials | Review the scope list for the first quarter |
| [Remediation Task](remediation-task.md) | One fix that closes many findings at once, when the fixing team has no Jira space of its own or the fix spans teams | Full | [FIX-160] Upgrade the logging library on twelve servers |

Remove every other type (Story, Bug, the default Task if you renamed it) from
the space's issue type scheme so nobody files a finding as the wrong type.
Remove types from the scheme only; never delete an issue type from the site,
because other spaces may use it.

### Sub-task or Remediation Task

- **Sub-task**: one finding needs work from more than one team. The finding
  stays the unit that Security retests.
- **Remediation Task**: one change fixes many findings, for example one
  library upgrade. Prefer a fix ticket in the fixing team's own space when it
  has one; use a Remediation Task when it does not, or when the change spans
  teams.

Neither one closes a finding. Only **Retest passed** on the finding does.

## How they link

| From | Relation | Built with |
|---|---|---|
| Finding | belongs to one Epic | the **Parent** field of the Finding |
| Sub-task | belongs to one Finding | created from inside the Finding |
| Risk Exception | covers one or more Findings | issue link "excepts / is excepted by" |
| Fix ticket in another space | fixes one or more Findings | issue link "resolves / is resolved by" |
| Remediation Task (Full) | fixes one or more Findings | issue link "resolves / is resolved by" |
| Finding | duplicates another Finding | issue link "duplicates / is duplicated by" |

Create the two link types **Exception** (outward "excepts", inward "is
excepted by") and **Resolve** (outward "resolves", inward "is resolved by") in
**Settings > Issues > Issue linking** if your site does not have them.
**Duplicate** exists on every site.

## No issue type for systems

There is no "System" issue type. Facts about a system (business unit, owner,
delivery lead, crown jewel, internet-facing) live in one place: a lookup table
inside an Automation rule, keyed by the system's code, kept by the security
lead. When a finding is created, the rule copies the facts onto the finding,
so every other rule and filter reads plain fields. See
[The system table](fields-and-screens.md#the-system-table).

Why not an issue type: a system is not work, it never finishes, and keeping
hundreds of system issues current in a work space is its own job. If your site
has Jira Assets, you can keep the system list there instead and read the
attributes from Assets; the rest of this guide stays the same.

## Title prefixes

Every type except Task and Sub-task gets a prefix in its summary, added by
one Automation rule, so lists, boards, e-mails and search results read at a
glance:

| Type | Prefix | Issue `CTEM-123` reads |
|---|---|---|
| Finding | `FIND` | [FIND-123] SQL injection on the login page |
| Epic | `CAMP` | [CAMP-123] Mobile app pentest |
| Risk Exception | `EXC` | [EXC-123] Keep TLS 1.0 until 30 June |
| Remediation Task (Full) | `FIX` | [FIX-123] Upgrade the logging library |
| Task, Sub-task | none | Review the scope list |

The number is the number of the issue's own key. Issue `CTEM-123` is always
`[FIND-123]`, `[CAMP-123]` or `[EXC-123]`, never another number. So:

- the number is unique, and typing `CTEM-123` in search opens the issue;
- when someone changes the issue type, only the letters change;
- numbers per type have gaps (FIND-123, then FIND-130), because all types
  share one key counter.

Why not a separate counter per type: a counter kept by Automation (in a field
or a property) can hand out the same number twice when many issues are created
at once, for example in a scanner import, because rules run in parallel. The
key number is assigned by Jira and cannot collide.

Nobody types the prefix: the rule adds it, and filters still use
`issuetype = Finding`. The rule is in
[Automation rules](automation.md#title-prefix).

## Statuses at a glance

| Type | Essentials statuses | Full adds |
|---|---|---|
| Finding | New, Needs info, Triaged, In fixing, Ready for Retest, Risk review, Closed, False Positive, Risk Accepted | Mitigated |
| Risk Exception | Pending approval, Approved, Rejected, Expired | Draft, Revoked |
| Epic | To Do, In Progress, Done | Retesting |
| Sub-task, Task | To Do, In Progress, Done | nothing |
| Remediation Task | (Full only) | Open, In progress, Ready for verification, Done, Cancelled |

Keep these names exactly. Boards, filters, rules and the OpenCTEM status
mapping refer to them.
