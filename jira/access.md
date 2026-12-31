---
title: Roles, permissions and security levels
parent: Run CTEM in Jira
nav_order: 4
description: Project roles, groups, the permission scheme and the three issue security levels that separate work inside the one CTEM space.
---

# Roles, permissions and security levels
{: .no_toc }

Three layers decide who can do what in the CTEM space:

- **Project roles** say who belongs to the space and in which capacity.
- **Workflow conditions** decide which transition buttons a person sees.
  Everyone may transition issues, but each person only sees their own buttons.
- **Issue security levels** decide who can open an issue at all. A person not
  in the level never sees the issue, in search or on a board.

1. TOC
{:toc}

## Roles and groups (Essentials)

| Project role | Members | Used for |
|---|---|---|
| **Security verdicts** | the security team group, the "Automation for Jira" user, the OpenCTEM account if connected | Condition on the verdict transitions: Triage, Retest passed, Retest failed, Approve, Reject, Mark false positive, Close, Re-open, Expire, Revoke |
| **Members** | developers, operators, system owners, the security lead, risk approvers, business unit contacts | Browse, create, comment and the remediator transitions |
| **Administrators** | Jira administrators | Schemes, field options, delete and move |
| Automation only | the "Automation for Jira" user | Condition on the hidden Revert transitions |

Create the roles once in **Settings > System > Project roles**, then add
members in the space's **People** page.

Three **groups** carry notifications and security-level access: security
leads, the CISO group (risk approvers for Critical), and business unit
security contacts. They are groups, not roles, because rules address them by
name and security levels grant them access.

The Automation user and the OpenCTEM account must be in Security verdicts,
otherwise rules and OpenCTEM cannot press the verdict transitions or see
Confidential issues.

## Roles (Full)

Full splits people by their real responsibility, so transition conditions and
approvers match it. Each organization role maps to one project role; the
OpenCTEM account stays in Security verdicts.

| Organization role | Project role | Main rights |
|---|---|---|
| Security analysts and testers | Security verdicts | Create, Triage, retest, close, mark false positive, re-open, edit everything, set the security level |
| The OpenCTEM account, the Automation user | Security verdicts | Create, comment, fill fields, press verdict transitions. No administration |
| Security lead | Security lead | As Security, plus approve exceptions up to High, lower Priority, change due dates, bulk change |
| CISO | CISO | Approve Critical exceptions, see Confidential issues |
| Business unit security contact | Business unit contact | See and report on their business unit; take work that has no owner |
| System owner | System owner | Approve Medium and Low exceptions for their systems, own the risk, Re-open |
| Remediator (developer, operator) | Members | Start fix, Ask security, Claim false positive, Wrong owner, Mitigation applied, Request retest, Request risk acceptance |
| Delivery lead | Delivery lead | Reassign within the team, Wrong owner, Cancel a Remediation Task, receive escalations |
| Scope owner | Scope owner | Approve new system codes, the quarterly system-table review |
| Jira administrator | Administrators | Schemes, field options, imports, delete and move |

## Permission scheme

Copy the space's current scheme as **CTEM permissions** and assign it in the
space's **Permissions** page. Never edit a scheme that other spaces share.

| Permission | Essentials | Full |
|---|---|---|
| Browse Projects | Members, Security verdicts. Never "any logged-in user" | every CTEM role |
| Create Issues, Add Comments, Create Attachments, Link Issues | Members, Security verdicts | every CTEM role |
| Edit Issues | Members, Security verdicts | Security verdicts, Security lead, the Assignee, Participants |
| Transition Issues | Members, Security verdicts (the workflow conditions limit the buttons) | every CTEM role |
| Resolve Issues | Security verdicts | Security verdicts, Security lead |
| Set Issue Security | Security verdicts | Security verdicts, Security lead |
| Assign Issues | Members, Security verdicts | Members, Security verdicts |
| Assignable User | Members, Security verdicts | Members, Security verdicts |
| Schedule Issues (Due date) | Members, Security verdicts (a rule reverts edits by others) | the same |
| Delete Issues, Move Issues, Delete All Comments, Delete All Attachments | Administrators | Administrators |
| Make bulk changes (a global permission) | the security team group | the security team group, security leads |

With these grants and the Security verdicts condition on the verdict
transitions, a developer cannot close a finding, mark it a false positive,
accept its risk, verify their own fix, delete it or change its security level.

## Security levels

Create an issue security scheme for the space (copy it if it is shared) with
three levels. **Restricted** is the default.

| Level | Used for | Who can see the issue |
|---|---|---|
| Restricted (default) | Finding, Sub-task, Epic, Task, Remediation Task | Security verdicts, the notification groups, the reporter, the Assignee, Participants. Full: plus Security lead, CISO and Business unit contact roles |
| Confidential | Critical findings in Production until closed, red team work until the debrief, findings with personal data, flaws in the security tooling itself | Security verdicts, the Assignee, the security leads and CISO groups. Full: plus the Risk owner |
| Exception | every Risk Exception, set by a rule at create | Security verdicts, the security leads and CISO groups, the Assignee (approver), the reporter, Participants (risk owner). Full: plus the Second approver |

Notes:

- A Sub-task always has its parent's level. To let a Sub-task assignee read
  the parent finding, add them to the finding's Participants.
- The "System table and security level" rule sets Confidential on Critical
  findings in Production and Exception on every Risk Exception. In Full it
  also covers red team work, leaked secrets and personal data, and moves a
  finding back to Restricted when it closes (Security can keep it
  Confidential).
- Only people with **Set Issue Security** see the Security level field.

## Notifications

Use a notification scheme that tells people about their own work only:

| Event | Who gets it |
|---|---|
| Issue created | the security team group (not every member) |
| Issue assigned | the Assignee |
| Issue commented, Generic event (transitions) | the Assignee, the reporter, watchers |
| Issue resolved | the Assignee, the reporter |

Reminders and escalations come from the daily rule. Rules that only tidy
fields (the title prefix, counters) turn off "Send notifications". Turn off
e-mail in the OpenCTEM account's own profile.
