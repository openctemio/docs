---
title: Set up Jira for OpenCTEM
parent: User guide
nav_order: 10.35
description: How to prepare a Jira project for security findings, from a simple start to a full setup, and how to connect and map it in OpenCTEM so both sides work together.
---

# Set up Jira for OpenCTEM
{: .no_toc }

This guide is for the Jira administrator and the security lead who set up
Jira for security work. It covers the Jira project first (issue types,
workflow, fields, screens, roles, automation, board), then the OpenCTEM side.
The click steps for the OpenCTEM side are in [Connect Jira](connect-jira.md).

1. TOC
{:toc}

## How the work is split

The security team works in OpenCTEM. Developers and system owners work in
Jira. Each side owns its own decisions:

| Decision | Made by | Where |
|---|---|---|
| Is it real, how severe, who owns it | Security | OpenCTEM |
| Start the fix, ask a question, say it is fixed, ask to accept the risk | Developer or system owner | Jira |
| Is it really fixed (retest), is it a false positive, is the risk accepted | Security | OpenCTEM |

Two rules keep this safe:

- **A Jira status can only claim a fix.** Moving an issue to a done status
  tells OpenCTEM "fixed, please check". OpenCTEM then retests or waits for a
  scan or a reviewer. It never closes a finding because of a Jira status.
- **Developers cannot close their own findings in Jira.** Closing, false
  positive and accepted risk are transitions only Security (and the OpenCTEM
  account) can press.

The same Jira project also works on its own, with no OpenCTEM, or while
OpenCTEM is away. Security then makes the same decisions in Jira. One field,
**Managed by**, tells Jira automation which side computes priority and due
dates for each issue (see [Two ways to run](#two-ways-to-run)).

## Choose your level

Start with the simple setup. The full setup only adds to it: nothing in the
simple setup is renamed or removed later, so you can grow without moving data.

| | Simple setup (recommended start) | Full setup |
|---|---|---|
| Issue types | Finding, Risk Exception, Epic, Sub-task | + System, Remediation Task |
| Finding statuses | 9 | + Mitigated (10) |
| Finding transitions | 13 | + 4 (17) |
| New custom fields | 3 security fields, plus the basics your site lacks | + about 11 for metrics and audit |
| Roles | Security verdicts, Fixers, Viewers | same |
| Automation rules | 3 to start, about 10 in all | + fix ticket button, system reminders, one-off backfill |
| Board | 1 board with quick filters | + Mitigated column and more dashboard gadgets |

Plan about one day for the simple setup on a fresh project.

## Simple setup (recommended start)

### 1. Project type

Create a **company-managed** project (for example key `SEC`, name
"Security findings"). Use a **Kanban** board.

Why company-managed:

- Workflow conditions by project role, so only Security sees the closing
  buttons.
- Permission schemes and issue security levels, so confidential findings
  stay hidden.
- A resolution per transition (Fixed, False positive, Duplicate and so on).
- Custom fields shared across projects, with stable field ids. OpenCTEM maps
  fields by id, so one mapping keeps working.

Team-managed projects have only part of this, and their fields belong to one
project. Use one security project per organization. Do not move findings to
other projects: link a fix ticket instead (see
[Fix tickets in delivery projects](#fix-tickets-in-delivery-projects)).

### 2. Issue types

Use an issue type scheme with exactly these four types:

| Issue type | Used for | Notes |
|---|---|---|
| **Finding** | One security problem on one system | The main type. OpenCTEM creates its finding issues with it |
| **Risk Exception** | A request to accept a risk for a while | Assignee = approver, Due date = expiry, Participants = risk owner. One exception can cover many findings (link them) |
| **Epic** | A pentest, a scan cycle, a campaign | OpenCTEM creates campaign epics with it |
| **Sub-task** | Small steps under a finding, such as "rotate the leaked key" | OpenCTEM never uses a sub-task type for its own issues |

Remove the types you do not use (Story, Bug, Task) from the scheme, so people
cannot file findings with the wrong type.

### 3. Resolutions

Resolutions are site-wide (**Settings > Issues > Resolutions**). Make sure
these exist, and add only the missing ones:

Fixed, Duplicate, False positive, Risk accepted, Out of scope, Obsolete,
No response, Done, Approved, Rejected, Expired.

### 4. Finding workflow

Nine statuses. Keep the names: boards, filters and the OpenCTEM mapping refer
to them.

| Status | Status category | Meaning |
|---|---|---|
| New | To Do | Reported, not checked yet |
| Triaged | To Do | Real, has an owner and a due date, waiting for work |
| Needs info | In Progress | Someone asked a question |
| In fixing | In Progress | The owner is working on it |
| Ready for Retest | In Progress | The owner says it is fixed |
| Risk review | In Progress | The owner asked to accept the risk |
| Closed | Done | Fixed and checked, or closed as duplicate, out of scope, obsolete, no response |
| False Positive | Done | Not a real problem |
| Risk Accepted | Done | Risk accepted until the exception ends |

```mermaid
stateDiagram-v2
    state "New" as New
    state "Triaged" as Triaged
    state "Needs info" as NeedsInfo
    state "In fixing" as InFixing
    state "Ready for Retest" as Retest
    state "Risk review" as RiskReview
    state "Closed" as Closed
    state "False Positive" as FP
    state "Risk Accepted" as Accepted
    [*] --> New
    New --> Triaged: Triage (S)
    New --> NeedsInfo: Ask security
    Triaged --> NeedsInfo: Ask security
    InFixing --> NeedsInfo: Ask security
    NeedsInfo --> Triaged: Info provided
    Triaged --> InFixing: Start fix
    Triaged --> Retest: Request retest
    InFixing --> Retest: Request retest
    Retest --> Closed: Retest passed (S)
    Retest --> InFixing: Retest failed (S)
    Triaged --> RiskReview: Request risk acceptance
    InFixing --> RiskReview: Request risk acceptance
    RiskReview --> Accepted: Approve (S)
    RiskReview --> InFixing: Reject (S)
    New --> FP: Mark false positive (S)
    InFixing --> FP: Mark false positive (S)
    New --> Closed: Close (S)
    InFixing --> Closed: Close (S)
    Closed --> Triaged: Re-open (S)
    FP --> Triaged: Re-open (S)
    Accepted --> Triaged: Re-open (S)
```

(S) = only the **Security verdicts** role can press it. The verdict
transitions (Retest passed, Approve, Mark false positive, Close) also start
from other open statuses, as the table below says; the diagram leaves those
lines out to stay readable.

The 13 transitions:

| # | Button | From → To | Who can press it | Screen | Sets |
|---|---|---|---|---|---|
| 1 | Triage | New → Triaged | Security verdicts | Triage screen: Assignee, Priority, System, Environment (required) | |
| 2 | Ask security | New, Triaged, In fixing → Needs info | anyone in the project | Comment (required) | |
| 3 | Info provided | Needs info → Triaged | anyone in the project | Comment (required) | |
| 4 | Start fix | Triaged → In fixing | anyone in the project | none | |
| 5 | Request retest | Triaged, In fixing → Ready for Retest | anyone in the project | Comment (required): what changed, which version, where it is deployed | |
| 6 | Retest passed | Triaged, In fixing, Ready for Retest → Closed | Security verdicts | Comment (required): the evidence | Resolution Fixed |
| 7 | Retest failed | Ready for Retest → In fixing | Security verdicts | Comment (required): what is left | |
| 8 | Request risk acceptance | Triaged, In fixing → Risk review | anyone in the project | Comment (required): why, what control, until when | |
| 9 | Approve | Triaged, In fixing, Risk review → Risk Accepted | Security verdicts | none | Resolution Risk accepted |
| 10 | Reject | Risk review → In fixing | Security verdicts | Comment (required) | |
| 11 | Mark false positive | New, Needs info, Triaged, In fixing, Ready for Retest, Risk review → False Positive | Security verdicts | Comment (required): why | Resolution False positive |
| 12 | Close | New, Needs info, Triaged, In fixing, Ready for Retest, Risk review → Closed | Security verdicts | Close screen: Resolution + comment | Resolution from the screen |
| 13 | Re-open | Closed, False Positive, Risk Accepted → Triaged | Security verdicts | Comment (required): the new evidence | Clears the resolution |

Why the verdict transitions start from several statuses: OpenCTEM moves an
issue by a transition that goes straight to the target status. A scan can
confirm a fix while the issue is still In fixing, and a risk can be accepted
in OpenCTEM while the issue is Triaged. With these direct transitions the
OpenCTEM account needs no administrator rights (see
[Create the OpenCTEM account](#1-create-the-openctem-account-in-jira)).

How to build it:

1. Copy the project's workflow, for example as "SEC Finding v1".
2. Add the statuses and transitions above. On each Security transition add the
   condition **User is in project role: Security verdicts**.
3. Add the post functions: set the resolution on 6, 9 and 11, take it from
   the screen on 12, and **clear the resolution** on 13.
4. On transition 12, add the property `jira.field.resolution.include` with the
   ids of Duplicate, Out of scope, Obsolete and No response, so the Close
   screen offers only those.
5. Publish it through the project's workflow scheme for the Finding type.

What a developer sees is small, because Jira shows only the buttons a person
may press:

| Status | Buttons a developer sees |
|---|---|
| Triaged | Start fix, Request retest, Ask security, Request risk acceptance |
| In fixing | Request retest, Ask security, Request risk acceptance |
| Needs info | Info provided |
| New, Ready for Retest, Risk review, Closed, False Positive, Risk Accepted | none (waiting for Security) |

### 5. Other workflows

- **Risk Exception**: Pending approval → Approved or Rejected; Approved →
  Expired. Approve and Reject: the assignee (the approver) and the Security
  verdicts role. Expire: Security verdicts. Each sets its resolution
  (Approved, Rejected, Expired).
- **Epic and Sub-task**: keep the simple To Do, In Progress, Done workflow.
  Add "set resolution Done" on the move to Done and "clear resolution" on the
  others, so a done issue always has a resolution.

### 6. Fields

Create the fields your site does not have yet. Give each custom field a
context limited to the security project and the Finding type, so other
projects are not affected.

**Fields developers read** (put them at the top of the issue layout):

| Field | Type | Filled by | Notes |
|---|---|---|---|
| Summary, Description | built-in | OpenCTEM or the reporter | Description holds the steps, the impact and the fix guidance |
| Severity | select: Critical, High, Medium, Low, Info | Security, or OpenCTEM at create | The technical rating. Do not merge it with Priority |
| Priority | built-in | automation from Severity, or OpenCTEM at create | How urgent, with business and threat context. Drives the due date |
| Due date | built-in | automation from Priority, or OpenCTEM (its SLA) at create | The fix deadline |
| System | select list of your systems, or Jira Components | Security at triage, or OpenCTEM at create | Who owns it. Disable old values, never delete them |
| Environment | select: Production, Staging, UAT, Dev | Security at triage, or OpenCTEM at create | |
| Location | short text | OpenCTEM or the reporter | Host, URL or file and line |
| Assignee | built-in | Security at triage | The person who fixes it |

**Fields for Security** (in a collapsed Security group, see
[Screens](#7-screens)):

| Field | Type | Filled by | Why |
|---|---|---|---|
| Finding Source | select: Pentest, VA scan, CI scan, Bug bounty or external report, Vendor advisory, Audit, Incident follow-up, Other | Security, or OpenCTEM at create | Reports by source |
| Vulnerability ID | short text: CVE, CWE or scanner rule ids, comma separated | Security, or OpenCTEM at create | Find every issue for one CVE when it becomes urgent: `"Vulnerability ID" ~ "CVE-2026-1234"`. Better than CVE labels, which fill the site-wide label list |
| CVSS score | number 0 to 10 | Security, or OpenCTEM at create | Evidence for the severity, sorting |
| Managed by | select: OpenCTEM, Jira (default Jira) | OpenCTEM at create, or a bulk edit | Which side computes priority and due dates (see [Two ways to run](#two-ways-to-run)). Read-only for people |
| OpenCTEM link | URL | OpenCTEM at create | Opens the finding in OpenCTEM |

Required on the create screen: Summary, Description, Severity, System,
Environment, Finding Source. Everything else stays optional; Triage asks for
Assignee and Priority. Jira refuses an OpenCTEM issue that leaves a required
field empty, so if OpenCTEM will not fill System or Environment (see
[Map the fields](#4-map-the-fields)), make them optional on create; the
Triage screen still asks for them.

**Priority from Severity** (the same grid OpenCTEM uses by default):

| Severity | Priority |
|---|---|
| Critical | Highest |
| High | High |
| Medium | Medium |
| Low | Low |
| Info | Lowest |

Security raises the priority at triage when the finding is known exploited,
exploited in the wild, internet-facing or on a critical system.

**Due date from Priority**, an example SLA (use your own policy):

| Priority | Days to fix |
|---|---|
| Highest | 7 |
| High | 30 |
| Medium | 90 |
| Low | 180 |
| Lowest | no due date |

### 7. Screens

Jira issue layouts are per issue type, not per person. To keep the view small
for developers:

1. Main column: Description, Location.
2. Details panel: Status, Assignee, Priority, **Due date**, Severity, System,
   Environment.
3. A screen tab named **Security**, placed last: Finding Source, Vulnerability
   ID, CVSS score, Managed by, OpenCTEM link. It stays collapsed unless
   someone opens it. Empty fields are hidden.
4. Keep **Labels** on the create and edit screens. OpenCTEM adds its own
   labels at create (see [Duplicate protection](#duplicate-protection)), and
   Jira refuses a label on a screen that has no Labels field.

Transition screens, only three:

| Screen | Fields | Used by |
|---|---|---|
| SEC Comment | comment box only | Ask security, Info provided, Request retest, Retest passed, Retest failed, Request risk acceptance, Reject, Mark false positive, Re-open |
| SEC Triage | Assignee, Priority, System, Environment | Triage |
| SEC Close | Resolution | Close |

### 8. Roles and permissions

Three project roles do all the work:

| Role | Members | What they can do |
|---|---|---|
| **Security verdicts** | the Security group, the OpenCTEM account, the "Automation for Jira" user | Everything, including the guarded transitions: Triage, Retest passed, Retest failed, Approve, Reject, Mark false positive, Close, Re-open |
| **Fixers** (Jira's Member role) | developers and system owners | Browse, create, edit, comment, attach, link, and the developer transitions |
| **Viewers** (Jira's Viewer role) | managers, auditors | Browse only |

Create the Security verdicts role once in **Settings > System > Project
roles**, then add its members in the project's **People** page. Put security
leads and company security officers in groups too: rules use the groups for
reminders and escalation.

Permission scheme for the project:

| Permission | Granted to |
|---|---|
| Browse Projects | all three roles |
| Create Issues, Edit Issues, Add Comments, Create Attachments, Link Issues | Security verdicts, Fixers |
| Transition Issues | Security verdicts, Fixers (the workflow conditions limit who sees which button) |
| Resolve Issues, Schedule Issues, Assign Issues | Security verdicts |
| Assignable User | Security verdicts, Fixers |
| Set Issue Security | Security verdicts |
| Delete Issues, Move Issues | project administrators only |

With the Security verdicts condition on the closing transitions, a developer
cannot close, mark a false positive, accept a risk, or verify their own fix.

### 9. Labels as flags

Yes/no markers are labels, not fields. Use a short, fixed list:

| Label | Meaning | Set by |
|---|---|---|
| `kev` | known exploited | Security, or a rule |
| `emergency` | handle now | Security |
| `secret` | a leaked key or password | Security |
| `eol` | software out of support | Security |
| `misconfig` | a configuration problem | Security |
| `sla-breached` | passed its due date (stays after close) | daily rule |
| `reopened` | came back after closing | rule on Re-open |
| `retest-failed`, `retest-failed-2` | the fix failed once, twice | rule on Retest failed |
| `possible-secret` | text looks like a key or personal data | rule |
| `import-2026-12-01` | came from one bulk import | the person importing |

Do not remove the labels OpenCTEM adds: `openctem-ref-...` on every issue it
creates, and `openctem`, `security` and the severity on issues created
without a mapping.

### 10. Automation rules

Create the rules in **Project settings > Automation**, scoped to the project,
acting as "Automation for Jira". Turn each one on after a test. Start with
the first three; add the rest when you need them.

| # | When | What it does |
|---|---|---|
| 1 | Issue created, or Priority or Severity changed, and **Managed by = Jira** | On create: Priority from Severity. Then Due date = created + the SLA days of the Priority, only when the due date is empty or later. Highest: notify the security lead group |
| 2 | Every day at 08:00 | Due in 3 days: remind the assignee. Overdue: add `sla-breached` and notify the assignee. High or Highest overdue 7 days or more (Managed by = Jira): notify the security lead group. Risk Exceptions ending in 14 days: remind the approver and the risk owner |
| 3 | Finding transitioned | Guards and counters: Retest passed pressed by the assignee is re-opened with a comment (the fixer does not verify their own fix). Retest failed adds `retest-failed`, the second time `retest-failed-2` and notifies the security lead group. Re-open adds `reopened` |
| 4 | Finding moved to Risk review, Managed by = Jira | Create a Risk Exception (summary, system, severity, description template), link it to the finding, assign the approver by severity, set the due date to the longest expiry allowed |
| 5 | Risk Exception moved, Managed by = Jira | Approved: Approve the linked findings. Rejected: Reject them. Expired: Re-open them with a comment. Approved by the person who asked: move it back and comment |
| 6 | Finding created or edited | Severity Critical and Environment Production: set the security level to Confidential |
| 7 | An issue in any project moved to done, with an "is resolved by" link to a Finding | Comment on each linked finding "fix released, please request a retest" and notify its assignee |
| 8 | Finding created, comment added, Description edited | Text that looks like a key or personal data: add `possible-secret` and notify Security |
| 9 | Finding created | An open Finding with the same System and the same Vulnerability ID exists: comment with a link to it |
| 10 | Severity or Due date edited | Edited by someone outside Security verdicts: restore the old value and comment. The OpenCTEM account and the automation user count as Security |

A due date in rule 1 is a smart value, for example (High, 30 days):

{% raw %}
```text
{{issue.created.plusDays(30)}}
```
{% endraw %}

Rules 1, 4, 5 and the escalation part of 2 run only where **Managed by =
Jira**. On issues OpenCTEM manages, OpenCTEM sets priority and due date at
create and decides risk acceptance; the other rules run on every issue.

### 11. Board, filters and dashboard

**One Kanban board** with the filter
`project = SEC AND issuetype = Finding ORDER BY Rank`:

| Column | Statuses |
|---|---|
| New | New |
| Needs info | Needs info |
| Triaged | Triaged |
| In fixing | In fixing |
| Ready for Retest | Ready for Retest |
| Risk review | Risk review |
| Done | Closed, False Positive, Risk Accepted |

Swimlanes by Priority. Quick filters: My items, Critical and High, Overdue
(`due < startOfDay()`), each Finding Source, each System group.

Saved filters, shared with the project: open findings, overdue, due in 7 days,
waiting for retest, needs info older than 5 days, triaged without assignee,
exceptions pending approval, exceptions ending in 30 days, and a data check
`statusCategory = Done AND resolution is EMPTY` that should always be empty.

A dashboard with: open findings by Priority and System, the overdue list,
created vs resolved, resolution time, and the share of closed findings with
`sla-breached` this quarter.

### 12. Notifications

Use a notification scheme that tells people about their own work only:

| Event | Who gets it |
|---|---|
| Issue created | the Security group (not every member) |
| Issue assigned | the assignee |
| Issue commented, Generic event (transitions) | the assignee, the reporter, watchers |
| Issue resolved | the assignee, the reporter |

Reminders and escalation come from rule 2. The OpenCTEM account is a service
account: turn off its own e-mail in its personal settings.

### 13. Security levels for confidential findings

Create an issue security scheme with two levels and set **Restricted** as the
default:

| Level | Who can see the issue |
|---|---|
| Restricted (default) | Security verdicts, Viewers, the reporter, the assignee, Participants, the security lead group |
| Confidential | Security verdicts, the assignee, the security lead group |

Developers see the findings they report, are assigned or are added to as
Participants. Use Confidential for critical findings on production systems (rule 6), red
team work and anything with personal data. The OpenCTEM account is in
Security verdicts, so it can still see and move every issue. Without that it
cannot read the issues it created.

### Fix tickets in delivery projects

Do not move a Finding into a team's own project. The team opens its normal
ticket in its own project and links it to the Finding with **is resolved
by**. One fix ticket can resolve many findings. Rule 7 tells each finding
when the fix ticket is done; the developer then presses **Request retest**.

## Full setup

The full setup keeps everything above and adds:

| Add | What you get |
|---|---|
| **System** issue type: one record per system (owner, deputy, criticality, internet-facing, data class, hosting, delivery project, last assessed; Due date = next review) | Owners and criticality in Jira, review reminders, coverage reports |
| **Remediation Task** issue type: one fix that covers many findings, with a small workflow (Open, In progress, Ready for verification, Done or Cancelled) | Teams without their own project get one task for many findings. OpenCTEM can file its remediation tasks with this type |
| **Mitigated** status (In Progress category) with 4 transitions: Mitigation applied (In fixing → Mitigated, comment and Compensating control), Resume fix (Mitigated → In fixing), Request retest and Request risk acceptance also from Mitigated | A temporary control is visible on the board and in reports |
| Fields: CVSS vector, EPSS, Detected on, Triaged on (rule), Days to fix (rule), Fixed in environment, Retest result (Passed, Failed, Partially fixed, Not testable), Compensating control, Root cause (Coding flaw, Missing patch, Misconfiguration, Design, Third party, Process, Unknown), External reference, Dedup key (rule) | Time to triage, time to fix from first seen, retest quality, root-cause trends, exact duplicate checks |
| Risk Exception fields: Exception type (Accept, Defer, Awaiting vendor, Freeze window), Second approver (required for Critical) | Reports by exception type, two approvers for critical risks |
| Epic field: Engagement type (Pentest, Red team, VA cycle, Config review, Audit, Threat response) | Findings and coverage per kind of assessment |
| Rules: "Create fix ticket" button (an issue in the system's delivery project, linked, due date copied), System reminders (next review due, owner missing), a one-off backfill of Triaged on, Days to fix and Dedup key | One click for Security, nothing forgotten, reports that cover the past |

How to grow without breaking anything:

1. Add new fields as **optional**. Make a field required on its transition
   (Fixed in environment on Request retest, Retest result and Root cause on
   Retest passed) only after one full cycle, about a month.
2. Add Mitigated as a new workflow version that keeps every status and
   transition; the scheme switch needs no status mapping.
3. Keep labels as the flags. Do not replace `kev` or `emergency` with fields,
   so filters and rules written for the simple setup keep working.

## Two ways to run

| | With OpenCTEM | Jira only |
|---|---|---|
| Who works where | Security in OpenCTEM; developers and owners in Jira | Everyone in Jira |
| Severity, priority, due date | OpenCTEM, at create | Jira rules 1 and 2 |
| Verify, false positive, accept risk | OpenCTEM, then pushed to Jira as a transition | Security presses the buttons in Jira |
| **Managed by** on the issues | OpenCTEM | Jira |

Nothing else changes: the same workflow, screens and roles serve both,
because the guarded transitions allow both the Security group and the
OpenCTEM account.

To switch to Jira only (OpenCTEM retired, or away for a long time), bulk edit
the open issues found by
`project = SEC AND "Managed by" = OpenCTEM AND statusCategory != Done` and
set **Managed by** to Jira. Rules 1, 2, 4 and 5 then take over. To switch
back, set it to OpenCTEM again on the issues OpenCTEM links to.

## Connect OpenCTEM

Do these steps in order. Each one links to the detailed steps in
[Connect Jira](connect-jira.md).

### 1. Create the OpenCTEM account in Jira

Use a dedicated Atlassian account (for example "OpenCTEM integration"), not a
person's account.

1. Add it to the security project's **Security verdicts** role, so it can
   press the guarded transitions. Do not make it a Jira or site administrator.
2. Sign in as that account and create an API token: **Account settings >
   Security > API tokens > Create API token**. OpenCTEM signs in to your site
   address with the account's e-mail and this token, so use a token without
   scopes.

The Jira permissions it needs in the security project (through the Security
verdicts role):

| Jira permission | Why OpenCTEM needs it | Needed |
|---|---|---|
| Browse Projects | read projects, issue types, fields, statuses and issues; search for its own marker before creating | always |
| Create Issues | create finding, task and epic issues | always |
| Transition Issues | move issues when a finding's state changes | always |
| Add Comments | post the note with each move, and notes when a fix is confirmed, did not hold, or the finding comes back | always |
| Resolve Issues | set a resolution when it moves an issue to a done status | always |
| Schedule Issues | set the Due date | only if you map the due date |
| Assign Issues (and the person is an Assignable User) | set the assignee | only if you map the assignee |

It does not need Edit Issues (OpenCTEM writes fields when it creates the
issue and does not edit them later), Delete Issues, Move Issues, or any
administrator permission.

With these rights OpenCTEM usually cannot read the whole workflow at once.
It then moves an issue only by a transition that goes straight from the
issue's status to the target, and the Status tab says the path is found on
the issue when it moves. The workflow above has such a direct transition for
every move OpenCTEM makes, so no more rights are needed.

### 2. Connect the site

In OpenCTEM, **Organization settings > Integrations > Ticketing > Connect
Jira**: the connection name, your Jira address, the account's e-mail, the
default project key (`SEC`) and the API token. Details:
[Connect the site](connect-jira.md#1-connect-the-site).

You need the `integrations:manage` permission, a recent sign-in, and
two-factor authentication on your own OpenCTEM account.

### 3. Choose the project and issue types

In the connection's **Configure** dialog
([details](connect-jira.md#2-configure-the-connection)):

| Setting | Simple setup | Full setup |
|---|---|---|
| Default project | `SEC` | `SEC` |
| Issue type for **Findings** | Finding | Finding |
| Issue type for **Remediation tasks** | Finding (or keep Jira's Task type in the scheme and pick it) | Remediation Task |
| Issue type for **Campaigns (epic)** | Epic | Epic |

Saving checks each choice with Jira: the type must exist in the project, must
not be a sub-task type, and every field Jira requires must be filled. If you
made System, Environment or Finding Source required on create, the check
fails until a field mapping fills them (next step).

**Routing rules** can send some findings to other projects, for example by
severity or asset. With one security project you do not need any.

### 4. Map the fields

Without a mapping, OpenCTEM creates a plain issue: summary, description,
priority from severity, and the labels `openctem`, `security` and the
severity. To fill your fields, open **Organization settings > Integrations >
Ticket field mapping** and create one mapping for the site, project `SEC`,
issue type Finding, and **Findings**
([details](connect-jira.md#3-map-fields-optional)). **Start from** "Security
bug" gives a good base.

Suggested rows for the simple setup:

| Jira field | From OpenCTEM | How |
|---|---|---|
| Summary | the finding title | keep the preset's row (it cuts the title to fit Jira) |
| Description | the finding details | keep the preset's row |
| Severity | `finding.severity` | value table: critical → Critical, high → High, and so on |
| Priority | `finding.severity` | value table, as the grid above |
| Due date | `finding.sla_deadline` | attribute (the OpenCTEM SLA) |
| Location | `finding.location` | attribute |
| System | `finding.asset_name` | value table from asset names to your System values; or no row, if System is optional on create and Security sets it at triage |
| Environment | a fixed value | constant, for example Production; or no row, if Environment is optional on create |
| Finding Source | `finding.source` | value table: pentest → Pentest, dast → VA scan, sast → CI scan, bug_bounty → Bug bounty or external report, and so on |
| Vulnerability ID | `finding.cve_ids` | join with ", " |
| CVSS score | `finding.cvss_score` | number |
| OpenCTEM link | `finding.url` | attribute |
| Managed by | a fixed value | constant: OpenCTEM |
| Labels | a fixed value | constant: `openctem`. The marker label is added only when the issue gets labels, so this row must always have a value |

Full setup extras: EPSS from `finding.epss_score`, Detected on from
`finding.first_seen_at`.

For every row, choose the direction **OpenCTEM to Jira** and **On create
only**. Today OpenCTEM writes fields when it creates the issue and does not
update them later, and field edits made in Jira do not come back.

**Data sent** limits how much of a finding leaves OpenCTEM: **Title only**,
**Summary** or **Full**. Choose the smallest level your developers can work
with. Every issue also passes the outbound check: secrets are never sent, and
pentest findings follow their campaign's TLP. See
[What a ticket may contain](10-settings-and-integrations.md#what-a-ticket-may-contain).

### 5. Map the statuses

In the same mapping, open the **Status** tab. It has two sides.

**OpenCTEM → Jira**: where each OpenCTEM state moves the issue, with the
resolution to set. Tick **Comment** on each row: OpenCTEM then sends a short
note with the move, which also satisfies transitions that ask for a comment.

| OpenCTEM state | Jira status | Resolution | Transition it uses |
|---|---|---|---|
| Confirmed | Triaged | | Triage, Info provided, or Re-open from a done status |
| In progress | In fixing | | Start fix, Retest failed, or Reject |
| Fix applied | Ready for Retest | | Request retest |
| Verified (resolved) | Closed | Fixed | Retest passed |
| False positive | False Positive | False positive | Mark false positive |
| Accepted | Risk Accepted | Risk accepted | Approve |
| Duplicate | Closed | Duplicate | Close |

A failed retest puts the finding back in progress, so the issue goes back to
In fixing. A finding that comes back after it was fixed is reopened, so the
issue goes back to Triaged.

**Jira → OpenCTEM**: what each Jira status means. Write one rule per status,
by status, not by category: in this workflow, Done holds Closed, False
Positive and Risk Accepted, which mean different things.

| Jira status | Meaning in OpenCTEM |
|---|---|
| New | Nothing |
| Triaged | Nothing |
| Needs info | Nothing |
| In fixing | Work started |
| Ready for Retest | Fix claimed, then verified |
| Risk review | Risk-acceptance request |
| Closed | Nothing |
| False Positive | Nothing |
| Risk Accepted | Nothing |

Why the done statuses mean Nothing: in this setup only Security and OpenCTEM
can press those transitions, and Security decides in OpenCTEM. If you also
want Security's Jira clicks to reach OpenCTEM, use **Rules by resolution
(checked first)**: Closed with Duplicate as a **Duplicate suggestion**, False
Positive as a **False-positive request**. These never close the finding:

- **Fix claimed, then verified** sets the finding to fix applied. A retest, a
  covered scan or a reviewer verifies it.
- **Risk-acceptance request** and **False-positive request** open a request
  in OpenCTEM. A person with the approve permission decides, and the finding
  stays open until then. See
  [Approval requests](05-exposures-and-findings.md#approval-requests).
  When the request is approved, OpenCTEM moves the issue to Risk Accepted.
  When it is rejected, the finding's state does not change, so the issue
  stays in Risk review: Security presses **Reject** in Jira.
- **Duplicate suggestion** changes nothing. A person marks duplicates in
  OpenCTEM.

The **Simulator** on the Status tab shows what one move would do, either
way, before anything is real.

Without a published mapping, the built-in rules use status names: To Do,
Open and Backlog mean confirmed; In Progress and In Review mean in progress;
Done, Resolved, Closed, Fixed and Verified claim a fix. Statuses with other
names change nothing. With the workflow above, publish a mapping.

### 6. Check, preview, publish

In the mapping editor:

1. **Check** lists every problem against the Jira project, such as a
   required field with no row, with **Map this field** to fix it. Go on when
   it says "No problems found against the Jira project."
2. The **Preview** tab shows the issue a finding would create, field by
   field, and the fields not sent.
3. **Dry run (log only)** lets you try the mapping on real work: issues are
   still created, with the built-in fields only, and the mapping's fields and
   moves go to the server log.
4. **Publish**. Publishing asks for a recent sign-in.
5. Later, **Check for Jira changes** tells you whether a Jira administrator
   changed a field, an option or the workflow under the mapping. When Jira
   refuses an issue because a field changed, the mapping is marked changed
   too. Fix the rows, then publish again.

### 7. Turn on status moves and comments

In **Configure**, turn on **Bidirectional status sync**. With it on, OpenCTEM
also comments on the issue when a fix is confirmed, when a fix did not hold,
and when a finding comes back. A published mapping moves issues even with it
off, but those comments need it on.

When no transition reaches the target status from where the issue is, the
issue stays where it is and a person moves it.

Leave **Outbound status names** and **Inbound status mapping** in Configure
empty: the published mapping decides.

### 8. Set up the webhook

Jira tells OpenCTEM about status changes through a webhook
([details](connect-jira.md#5-bring-jira-status-changes-back)):

1. In OpenCTEM, the connection's **Inbound webhook**: copy the **Webhook
   URL** and click **Generate a secret** (shown once).
2. In Jira (a Jira administrator), **System > WebHooks > Create a WebHook**:
   paste the URL and the secret, select the **Issue updated** event, and limit
   it with the JQL `project = SEC`.

Each connection has its own URL and secret. Deliveries without a valid
signature, replays and deliveries more than an hour old are refused. Your
OpenCTEM address must be reachable from Jira.

### 9. Decide when issues are created

**When to create issues** limits what automations file: a minimum severity or
priority class, always for known exploited findings, and a daily limit.
People can still create an issue for any finding. Details:
[Decide when automations file issues](connect-jira.md#4-decide-when-automations-file-issues).

Issues OpenCTEM creates start in the workflow's first status, New. They move
when the finding's state next changes in OpenCTEM, or when Security presses
Triage. If you create issues only for findings you already confirmed, add a
Jira rule: issue created and Managed by = OpenCTEM, then Triage.

## What crosses each way

| From OpenCTEM to Jira | From Jira to OpenCTEM |
|---|---|
| A new issue for a finding, a remediation task or a campaign (epic), with the mapped fields | Status changes, through the webhook, as the rules of the Status tab say |
| Status moves, as the Status tab or the built-in names say | The Jira person who moved the issue, recorded on each finding it moves |
| Comments: the note with each move, fix confirmed, fix did not hold, finding came back, finding closed as out of scope | |

Not synced today:

- Field changes after create, either way. A new severity or due date in
  OpenCTEM is not copied to the issue; change it in Jira if it matters. Rule
  10 keeps people other than Security from changing them in Jira.
- Jira comments and attachments. They stay in Jira; the finding links to the
  issue.
- A risk acceptance decided in OpenCTEM does not create a Risk Exception
  issue in Jira. The finding's issue moves to Risk Accepted.

Only issues in projects configured for ticketing (the default project, a
routing rule's project, or a project with a mapping) move findings.

## Duplicate protection

Every issue OpenCTEM creates carries a marker: a hidden issue property, and
the label `openctem-ref-` followed by the OpenCTEM id. Before it creates an
issue, OpenCTEM looks for its marker and reuses the issue it finds. So a retry
after a timeout, or a create that was not recorded, does not open a second
issue. Creating a ticket for a finding that already has an issue in that
project returns the existing issue.

The label is added only when OpenCTEM sends labels: built-in issues always
do; with a mapping, the Labels row must have a value (the constant
`openctem` above). Keep Labels on the create screen, and do not remove the
label from the issue.

## Disconnect

The connection's **Delete** (type the name to confirm) removes its settings
and its links to issues. Issues already in Jira stay as they are, and each
finding keeps the issue's address. Findings no longer sync with it, and this
cannot be undone.

Before you delete:

1. Bulk edit the open issues to **Managed by = Jira**, so Jira rules take
   over (see [Two ways to run](#two-ways-to-run)).
2. Delete the webhook in Jira.
3. Delete the connection in OpenCTEM.
4. Remove the OpenCTEM account from Security verdicts and revoke its API
   token.

## Running without Jira

Nothing in OpenCTEM needs Jira. Triage, owners, SLA, risk acceptance with
approval, retests and closing all happen in OpenCTEM. Give developers an
OpenCTEM role that lets them see and update their findings (see
[Team and access](02-team-and-access.md)), and use
[Mobilization](08-mobilization.md) for remediation work. You can connect
Jira later; issues are created from then on.

## Ready to go

- [ ] Company-managed project with the four issue types (six for the full
      setup).
- [ ] Resolutions exist; every done transition sets one, Re-open clears it.
- [ ] Finding workflow with 9 statuses and 13 transitions; the guarded ones
      have the Security verdicts condition.
- [ ] A developer test account sees only Start fix, Ask security, Request
      retest, Request risk acceptance and Info provided.
- [ ] Fields created with a project-only context; the Security tab is last.
- [ ] Labels on the create and edit screens.
- [ ] Security verdicts has the Security group, the OpenCTEM account and the
      automation user.
- [ ] Restricted is the default security level, and the OpenCTEM account can
      see Confidential issues.
- [ ] Rules 1 to 3 tested on a test issue; the Managed by = Jira condition is
      on rules 1, 2 (escalation), 4 and 5.
- [ ] The board shows every status in a column.
- [ ] OpenCTEM connection saved and connected; issue types saved without
      errors.
- [ ] Mapping: **Check** shows no problems, **Preview** looks right,
      published.
- [ ] Status tab: one rule per Jira status; the done statuses do not claim
      a fix.
- [ ] Webhook created in Jira with the secret, Issue updated event,
      `project = SEC`.
- [ ] A test finding: create the ticket, move it to In fixing in Jira (the
      finding goes in progress), move it to Ready for Retest (the finding
      becomes fix applied), then confirm the fix in OpenCTEM (the issue
      closes with Fixed).

## Troubleshooting

| What you see | Cause and fix |
|---|---|
| Saving issue types fails: Jira refused the issue type because of required fields | A field required on create has no row in the mapping. Map it, or make it optional in Jira |
| "No problems found" in Check, but creating fails | Jira changed since the check. Use **Check for Jira changes**, fix the rows, publish again |
| Issues are created without your fields | The mapping is not published, is in dry run, or is for another project or issue type |
| No `openctem-ref-` label on new issues | Labels is not on the create screen, or the mapping's Labels row is missing or empty |
| A finding's state changes but the issue does not move | No published mapping and **Bidirectional status sync** is off; or the state has no row on the Status tab; or no transition goes straight from the issue's status to the target. Add the direct transition (see the workflow table), and check that the OpenCTEM account is in Security verdicts |
| The OpenCTEM account cannot press Retest passed or Close | It is not in the Security verdicts role, or the issue's security level does not include it |
| Moving an issue in Jira does not move the finding | The webhook has no secret, an old secret, or another connection's secret; the Issue updated event is not selected; the JQL leaves the project out; the project is not configured for ticketing; or the status has no rule |
| A Jira status closed the finding | It cannot: a Jira status only claims a fix. Look at the finding's history to see who closed it |
| A Jira "Risk Accepted" or "False Positive" does not accept or dismiss the finding | By design. It can only open a request, and only if the Status tab says so. A person approves it in OpenCTEM |
| The issue's severity or due date is out of date | Fields are written at create only. Update them in Jira |
| Developers see too many fields | Move security fields to the Security tab and turn on hiding of empty fields |
| Priority or due date is overwritten in Jira on issues OpenCTEM created | Rule 1 or 2 lacks the Managed by = Jira condition |

More fixes for the connection itself are in
[Connect Jira: Troubleshooting](connect-jira.md#troubleshooting).
