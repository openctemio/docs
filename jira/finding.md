---
title: Finding
parent: Issue types
grand_parent: Run CTEM in Jira
nav_order: 1
description: The Finding issue type, its statuses, workflow, transitions, fields, resolutions, rules and boards, at the Essentials and Full levels.
---

# Finding
{: .no_toc }

1. TOC
{:toc}

## What it is for

A Finding is one weakness on one system in one environment. Security, a
scanner import or OpenCTEM creates it; the system owner's team fixes it;
Security checks the fix and closes it.

Example: `[FIND-123] SQL injection on the login page`, system
`payments-api`, environment Production, source Pentest.

The same weakness on several hosts of the same system in the same environment
is still **one** Finding: list the hosts in **Affected assets**. Keep to this
rule and your counts, due dates and trend reports stay right. The same
weakness in Production and in Staging is two Findings, because the fix and the
deadline differ.

A Finding closes only when Security presses **Retest passed**, or decides it
is a duplicate, out of scope, a false positive or an accepted risk.

## Statuses

| Status | Category | Meaning | Level |
|---|---|---|---|
| New | To Do | Reported, waiting for Security to triage | Essentials |
| Needs info | To Do | Waiting for someone's answer. That person is @-mentioned in the comment | Essentials |
| Triaged | To Do | Confirmed, assigned, has a due date | Essentials |
| In fixing | In Progress | The assignee is working on it | Essentials |
| Mitigated | In Progress | Not fixed yet, but a temporary control is in place. The due date does not move | Full |
| Ready for Retest | In Progress | The assignee says it is fixed. Security has to check | Essentials |
| Risk review | In Progress | Someone asked to accept the risk | Essentials |
| Closed | Done | Ended. The resolution says why (Fixed, Duplicate, Out of scope, Won't Do, Incomplete) | Essentials |
| False Positive | Done | Not a real weakness | Essentials |
| Risk Accepted | Done | Covered by an approved, time-limited Risk Exception | Essentials |

## Workflow (Essentials)

Workflow name: **CTEM Finding**. The security verdicts (Triage, Retest
passed, Close and the others marked (S)) can be pressed only by the
**Security verdicts** project role, because that is where the space decides
whether a weakness is gone. Every transition that ends the issue sets a
resolution; Re-open clears it. False positive, Close and Re-open ask for a
comment, so the reason is on record.

```mermaid
stateDiagram-v2
    state "New" as New
    state "Needs info" as NeedsInfo
    state "Triaged" as Triaged
    state "In fixing" as InFixing
    state "Ready for Retest" as Retest
    state "Risk review" as RiskReview
    state "Closed" as Closed
    state "False Positive" as FP
    state "Risk Accepted" as Accepted
    [*] --> New
    New --> Triaged: 1 Triage (S)
    New --> NeedsInfo: 2 Ask security
    Triaged --> NeedsInfo: 2 Ask security
    InFixing --> NeedsInfo: 2 Ask security
    NeedsInfo --> Triaged: 3 Info provided
    Triaged --> InFixing: 4 Start fix
    InFixing --> Retest: 5 Request retest
    Retest --> Closed: 6 Retest passed (S)
    Retest --> InFixing: 7 Retest failed (S)
    Triaged --> RiskReview: 8 Request risk acceptance
    InFixing --> RiskReview: 8 Request risk acceptance
    RiskReview --> Accepted: 9 Approve (S)
    RiskReview --> InFixing: 10 Reject (S)
    New --> FP: 11 Mark false positive (S)
    NeedsInfo --> FP: 11 Mark false positive (S)
    Triaged --> FP: 11 Mark false positive (S)
    InFixing --> FP: 11 Mark false positive (S)
    New --> Closed: 12 Close (S)
    NeedsInfo --> Closed: 12 Close (S)
    Triaged --> Closed: 12 Close (S)
    InFixing --> Closed: 12 Close (S)
    Closed --> Triaged: 13 Re-open (S)
    FP --> Triaged: 13 Re-open (S)
    Accepted --> Triaged: 13 Re-open (S)
    Closed --> Retest: H Revert (Automation only)
```

(S) = only the Security verdicts role. H = hidden transition that only the
Automation user can press.

| # | Transition | From → To | Who can press it | Screen and required input | Resolution |
|---|---|---|---|---|---|
| 1 | Triage | New → Triaged | Security verdicts | CTEM Triage: Assignee, Priority, Affected assets, Location required; Vulnerability ID, CVSS score optional | |
| 2 | Ask security | New, Triaged, In fixing → Needs info | anyone in the space | CTEM Comment: the question, @-mention who must answer | |
| 3 | Info provided | Needs info → Triaged | anyone in the space | CTEM Comment | |
| 4 | Start fix | Triaged → In fixing | anyone in the space | none | |
| 5 | Request retest | In fixing → Ready for Retest | anyone in the space | CTEM Comment: what changed, which version, where it is deployed | |
| 6 | Retest passed | Ready for Retest → Closed | Security verdicts | CTEM Comment with the evidence | Fixed |
| 7 | Retest failed | Ready for Retest → In fixing | Security verdicts | CTEM Comment: what is left | |
| 8 | Request risk acceptance | Triaged, In fixing → Risk review | anyone in the space | CTEM Comment: why, which temporary control, until when | |
| 9 | Approve | Risk review → Risk Accepted | Security verdicts (in practice a rule or the OpenCTEM account) | none | Risk accepted |
| 10 | Reject | Risk review → In fixing | Security verdicts | CTEM Comment | |
| 11 | Mark false positive | New, Needs info, Triaged, In fixing → False Positive | Security verdicts | CTEM Comment: why | False positive |
| 12 | Close | New, Needs info, Triaged, In fixing → Closed | Security verdicts | CTEM Close: Resolution (Duplicate, Out of scope, Won't Do or Incomplete) and a comment. Duplicate also needs a "duplicates" link | from the screen |
| 13 | Re-open | Closed, False Positive, Risk Accepted → Triaged | Security verdicts | CTEM Comment with the new evidence | cleared |
| H | Revert | Closed → Ready for Retest | the Automation user only | none | cleared |

Notes for building it:

- **Who can press it.** "Anyone in the space" means the Members and Security
  verdicts roles (see [Access](access.md)). On Security transitions add the
  condition **User is in project role: Security verdicts**.
- **Revert** exists so the transition-check rule can send an issue back when
  the assignee pressed Retest passed on their own fix. Restrict it to a role
  that holds only the "Automation for Jira" user. If your workflow editor
  cannot restrict it, the rule uses Re-open instead and comments why.
- **Close** offers only four resolutions: add the transition property
  `jira.field.resolution.include` with the ids of Duplicate, Out of scope,
  Won't Do and Incomplete.
- **Risk review works without Risk Exceptions** on day one: the approver
  writes the decision in a comment, Security presses Approve and writes the end
  date in the comment. Add Risk Exceptions and their rules when you are ready.
- **No "must have an assignee" condition** on Start fix, Ask security or
  Request risk acceptance: it blocks people more than it helps.
- **Connecting OpenCTEM** later adds a few source statuses to the verdict
  transitions; see [Connect OpenCTEM](connect-openctem.md#2-add-direct-transitions).

What a developer sees is short, because Jira only shows the buttons a person
may press:

| Status | Buttons a developer sees |
|---|---|
| Triaged | Start fix, Ask security, Request risk acceptance |
| In fixing | Request retest, Ask security, Request risk acceptance |
| Needs info | Info provided |
| New, Ready for Retest, Risk review, Closed, False Positive, Risk Accepted | none (waiting for Security) |

## Workflow (Full)

Workflow name: **CTEM Finding Full**, a copy of CTEM Finding with one new
status and six new transitions. Every Essentials status and transition stays,
so switching needs no status mapping.

```mermaid
stateDiagram-v2
    state "New" as New
    state "Needs info" as NeedsInfo
    state "Triaged" as Triaged
    state "In fixing" as InFixing
    state "Mitigated" as Mitigated
    state "Ready for Retest" as Retest
    state "Risk review" as RiskReview
    state "Risk Accepted" as Accepted
    Triaged --> NeedsInfo: F1 Claim false positive
    InFixing --> NeedsInfo: F1 Claim false positive
    Triaged --> NeedsInfo: F2 Wrong owner
    InFixing --> NeedsInfo: F2 Wrong owner
    Triaged --> New: F3 Send back (S)
    InFixing --> Mitigated: F4 Mitigation applied
    Mitigated --> InFixing: F5 Resume fix
    Mitigated --> Retest: 5 Request retest
    Mitigated --> RiskReview: 8 Request risk acceptance
    Accepted --> Triaged: F6 Exception ended (Automation only)
```

The diagram shows only what Full adds; every Essentials arrow above stays.

| # | Transition | From → To | Who can press it | Screen and required input | After it |
|---|---|---|---|---|---|
| F1 | Claim false positive | Triaged, In fixing → Needs info | anyone in the space | Comment with the evidence | Rule sets Waiting on = Security |
| F2 | Wrong owner | Triaged, In fixing → Needs info | anyone in the space, Delivery lead | Comment: who should own it | Rule clears Assignee, sets Waiting on = Security. Due date stays |
| F3 | Send back | Triaged → New | Security verdicts | Comment | |
| F4 | Mitigation applied | In fixing → Mitigated | anyone in the space | Compensating control and a comment | Due date stays |
| F5 | Resume fix | Mitigated → In fixing | anyone in the space | none | |
| 5 | Request retest (changed) | In fixing, **Mitigated** → Ready for Retest | anyone in the space | Fix reference (or an "is resolved by" link), Fixed in environment, comment | |
| 8 | Request risk acceptance (changed) | Triaged, In fixing, **Mitigated** → Risk review | anyone in the space, System owner | Risk owner, comment | Rule drafts a Risk Exception |
| 6 | Retest passed (changed) | Ready for Retest → Closed | Security verdicts, not the assignee | Retest result = Passed, Retest date, Root cause, evidence | Rules record SLA met and Days to close |
| 7 | Retest failed (changed) | Ready for Retest → In fixing | Security verdicts | Retest result = Failed or Partially fixed, comment | Retest fail count + 1 |
| F6 | Exception ended | Risk Accepted → Triaged | the Automation user and the OpenCTEM account only | none | Resolution cleared, comment, risk owner told |

In Full, Re-open can also be pressed by the System owner role.

Turn on the new required inputs (Fixed in environment, Retest result, Root
cause and so on) only after one full cycle, about a month, so nobody is
blocked while the team learns the fields. See
[Upgrade to Full](upgrade-to-full.md).

## Fields

"Create" in the Required column means required on the create screen; a
transition name means required on that transition's screen.

| Field | Required | Who fills it | Notes |
|---|---|---|---|
| Summary | Create | the reporter | Type the title only. The prefix rule adds `[FIND-123]` |
| Description | Create | the reporter | Template: what, where, impact, steps to reproduce, fix guidance, references. Mask secrets in proofs |
| Severity | Create | the reporter, Security | Critical, High, Medium, Low, Informational. The technical rating; rarely changes. Not the same as Priority |
| Priority | automatic | a rule, or OpenCTEM | Set from Severity at create. Security raises it for known exploited, internet-facing or crown-jewel systems |
| Affected system | Create | the reporter | One system code from the list. "New system" when the code does not exist yet |
| Environment | Create | the reporter | Production, Staging, UAT, Dev |
| Finding Source | Create | the reporter | Pentest, Red team, VA scan, CI scan, and the rest of the list in [Fields](fields-and-screens.md#finding-fields-essentials) |
| Affected assets | Triage | the reporter, Security | One host, URL or repository per line |
| Location | Triage | the reporter, Security | Path, parameter, file and line |
| Business unit | automatic | the system-table rule | From the system table |
| Assignee | Triage | Security | The person who fixes it |
| Due date | automatic | a rule, or OpenCTEM | From Priority. Only Security may change it; a rule reverts other edits |
| CTEM Tag | no | Security, rules, the OpenCTEM mapping | Flags such as `kev`, `emergency`, `sla-breached` |
| Vulnerability ID | Triage, when the source is VA scan, CI scan or Vendor advisory | Security, OpenCTEM | CVE, CWE or scanner rule ids, comma separated. A rule checks it |
| CVSS score | no | Security, OpenCTEM | 0 to 10 |
| Participants | no | Security, the system-table rule | System owner and watchers. People here can see the issue |
| Parent | no | Security | The campaign Epic |
| Security level | no | Security, rules | Restricted by default |
| Attachment | no | the reporter | Proofs. Mask secrets |
| OpenCTEM link | no | OpenCTEM | Opens the finding in OpenCTEM |
| Managed by | no (default Jira) | OpenCTEM at create, or a bulk edit | Jira or OpenCTEM. Read-only for people |
| Resolution | set by the workflow | | Set by ending transitions, cleared by Re-open |

Full adds the metric and audit fields (CVSS vector, EPSS, Known exploited,
Finding class, Internet-facing, Crown jewel, Detected on, Retest result, Root
cause and others). They are listed with their types in
[Fields and screens](fields-and-screens.md#finding-fields-full).

## Resolutions

| Resolution | Set by |
|---|---|
| Fixed | Retest passed |
| False positive | Mark false positive |
| Risk accepted | Approve |
| Duplicate | Close (with a "duplicates" link) |
| Out of scope | Close |
| Won't Do | Close, when the system was retired (with evidence) |
| Incomplete | Close, when nobody answered |

See [Resolutions](resolutions.md) for which ones to add to your site.

## Automation

| Rule | What it does on a Finding | Level |
|---|---|---|
| Title prefix | Adds `[FIND-n]` | Essentials |
| Priority and due date | Priority from Severity, due date from Priority, when Managed by = Jira | Essentials |
| Daily reminders | Due soon, overdue (`sla-breached`), escalation | Essentials |
| Transition checks | Sends back a self-verified fix, checks Vulnerability ID at triage, counts failed retests, tags re-opens | Essentials |
| System table and security level | Fills Business unit, Participants; Confidential for Critical in Production | Essentials |
| Create exception from Finding | A Risk Exception when the Finding enters Risk review, when Managed by = Jira | Essentials |
| Fix ticket done, Secret check, Duplicate warning, Keep severity and due date | | Essentials |
| Closing metrics, Needs info and retest reminders, Emergency, Regression and others | | Full |

All rules, with triggers, conditions and actions: [Automation rules](automation.md).

## Who can see and create it

- **Create**: Members, Security verdicts, the OpenCTEM account.
- **See**: the default security level is **Restricted**: Security verdicts,
  the notification groups, the reporter, the assignee and Participants.
  **Confidential** (Critical in Production, red team, personal data) narrows
  it to Security, the assignee and the security lead and CISO groups.
- A person assigned only to a Sub-task cannot open the parent Finding unless
  they are in its Participants.

## Boards and filters

- Essentials: the **Findings** board, the **Scanner** board if you import a
  lot of scanner results, and the developer and Security filters.
- Full: **Triage**, **Fix work**, **Retest queue** and **Scanner**.

See [Boards, filters and dashboards](boards-and-filters.md).
