---
title: Fields and screens
parent: Run CTEM in Jira
nav_order: 2
description: Every custom field of the CTEM space with its type and values, the CTEM Tag list, the system table, and the create, edit, view and transition screens.
---

# Fields and screens
{: .no_toc }

Fields carry what people and rules need to decide and report. This page lists
every field to create, its type and its values, then the screens that show
them. Who fills each field and when it is required is on each
[issue type](issue-types.md) page.

1. TOC
{:toc}

## Rules for every custom field

- **Check first.** Your site may already have a field with the same meaning
  (Severity is common). Reuse it if its values fit; give it a context for the
  CTEM space before you change its options, so other spaces are not affected.
- **Context.** Give each new field a context limited to the CTEM space and the
  issue types that use it. Other spaces then never see it.
- **Disable, never delete, an option.** Old issues keep showing their value,
  and filters keep working.
- **New fields start optional.** Make a field required only after people have
  used it for a while (see [Upgrade to Full](upgrade-to-full.md)).
- Create fields in **Settings > Issues > Custom fields > Create custom field**.

## Finding fields (Essentials)

| Field | Jira field type | Values | Context (issue types) |
|---|---|---|---|
| Severity | Select list (single choice) | Critical, High, Medium, Low, Informational | Finding, Risk Exception |
| Affected system | Select list (single choice) | One option per system code, plus "New system". The codes are the keys of the [system table](#the-system-table) | Finding, Risk Exception |
| Environment | Select list (single choice) | Production, Staging, UAT, Dev | Finding (Full: also Remediation Task) |
| Finding Source | Select list (single choice) | Pentest, Red team, VA scan, CI scan, Attack surface review, Configuration review, Detection validation, Threat intel, Bug bounty or external report, Vendor advisory, Audit, Incident follow-up, Other | Finding |
| Affected assets | Paragraph | One host, URL or repository per line | Finding |
| Location | Paragraph | Path, parameter, file and line | Finding |
| Business unit | Select list (single choice) | Your business units | Finding |
| Participants | User picker (multiple users) | | Finding, Risk Exception |
| CTEM Tag | Select list (multiple choices) | See [CTEM Tag](#ctem-tag) | Finding, Epic, Sub-task (Full: also Remediation Task) |
| Vulnerability ID | Short text | CVE, CWE or scanner rule ids, comma separated | Finding |
| CVSS score | Number | 0 to 10 | Finding |
| Managed by | Select list (single choice) | Jira (default), OpenCTEM | Finding |
| OpenCTEM link | URL | | Finding |

Built-in fields used as they are: Summary, Description, Priority, Assignee,
Due date, Parent, Attachment, Security level, Resolution, Start date (Epic).

**Affected system** is single choice on purpose: one finding, one system.
When the same weakness is on two systems, create two findings; each system's
owner fixes and is measured on their own.

**Vulnerability ID** is short text, not labels, so one search finds every
finding for a CVE when it suddenly becomes urgent:
`"Vulnerability ID" ~ "CVE-2026-1234"`.

## CTEM Tag

CTEM Tag is a multi-select field with a closed list, limited to the CTEM
space. It holds the yes/no flags that people and rules set.

Why not Jira's Labels: Labels are shared by the whole site and anyone can
type a new one. Misspelled labels and other teams' labels keep showing in the
suggestions, and filters drift. CTEM Tag has a fixed list that only the
security lead extends (the Jira administrator adds the option on request), so
reports and filters stay clean. Do not make tags for the system, the source or
the environment: they have their own fields.

| Value | Meaning | Set by | Level |
|---|---|---|---|
| `kev` | Known exploited | Security, a rule | Essentials |
| `emergency` | Handle now | Security, the Emergency rule | Essentials |
| `eol` | Software out of support | Security | Essentials |
| `secret` | A leaked key or password | Security | Essentials |
| `misconfig` | A configuration problem | Security | Essentials |
| `sla-breached` | Passed its due date; stays after closing | daily rule | Essentials |
| `reopened` | Came back after closing | transition rule | Essentials |
| `retest-failed`, `retest-failed-2` | The fix failed once, twice | transition rule | Essentials |
| `possible-secret` | Text looks like a key or personal data | secret check rule | Essentials |
| `scanner-import` | Came from a bulk scanner import (the import date is the Created date) | the person importing | Essentials |
| `openctem` | Created by OpenCTEM | the OpenCTEM mapping | Essentials |
| `regressed` | Seen again by a scan after it was closed | Regression rule | Full |
| `openctem-campaign` | An Epic OpenCTEM created for a remediation campaign | a rule | Full |

Labels still matter in one place: OpenCTEM marks the issues it creates with a
label, and Jira refuses a label on a create screen without the Labels field.
Keep **Labels** on the create screens of Finding, Epic and Remediation Task,
put it in the collapsed "More fields" part of the layout, and tell people to
use CTEM Tag. See [Connect OpenCTEM](connect-openctem.md#3-keep-the-labels-field).

## Finding fields (Full)

Full adds these Finding fields. Most sit in the collapsed **Security** tab, so
developers do not have to read them. "Transition screen" means the field shows
only when someone presses that transition.

| Field | Jira field type | Values | Required on | Filled by | Where |
|---|---|---|---|---|---|
| CVSS vector | Short text | | | Security, OpenCTEM | Security tab |
| EPSS | Number | 0 to 1 | | Security, OpenCTEM | Security tab |
| Known exploited | Select list | Yes, No | | Security, OpenCTEM | Security tab |
| Exploited in the wild | Select list | Yes, No | | Security, the SOC | Security tab |
| Finding class | Select list | Vulnerability, Misconfiguration, Exposed service or asset, Leaked secret or credential, Unsupported software, Control gap, Other | Triage | Security | Security tab |
| Internet-facing | Select list | Yes, No, Partly, Unknown | Triage | system-table rule, Security | Security tab |
| Crown jewel | Select list | Yes, No | | system-table rule | Security tab |
| Detected on | Date | Created by default; the scan date for imports. Due dates count from it | | rule, the importer | Security tab |
| Triaged on | Date | First Triage | | rule | Security tab |
| Dedup key | Short text | system code, Vulnerability ID and normalized location | | rule | Security tab |
| External reference | Short text | Bug bounty report id, vendor case, scanner plugin, partner id | | Security, OpenCTEM | Security tab |
| Automated check result | Select list | Not checked, Still detected, Not detected, Error | | an import, an integration | Security tab |
| Control verified | Select list | Yes, No | | Security | Security tab |
| SLA met | Select list | Yes, No | | closing rule | Security tab |
| Days to close | Number | | | closing rule | Security tab |
| Reopen count | Number | | | re-open rule | Security tab |
| Retest fail count | Number | | | retest rule | Security tab |
| Review by | Date | The exception's end date while Risk Accepted | | exception rule | Security tab |
| Waiting on | Select list | Reporter, Security, Fixer, System owner, Vendor | Ask security | the person asking | transition screen |
| Fix reference | Short text | Version, commit, change id | Request retest, unless an "is resolved by" link exists | the fixer | transition screen |
| Fixed in environment | Select list (multiple choices) | Dev, UAT, Staging, Production | Request retest | the fixer | transition screen |
| Retest result | Select list | Passed, Failed, Partially fixed, Not testable | Retest passed, Retest failed | Security | transition screen |
| Retest date | Date | | Retest passed, Retest failed | Security | transition screen |
| Root cause | Select list | Coding flaw, Missing patch, Misconfiguration, Design, Third party or vendor, Process or human, Unknown | Retest passed | Security | transition screen |
| Compensating control | Paragraph | | Mitigation applied | the fixer, Security | transition screen |
| Risk owner | User picker (single user) | Defaults to the system owner | Request risk acceptance | the requester, a rule | transition screen |

Full also adds fields to other types:

| Field | Type | Issue type |
|---|---|---|
| Exception type | Select list: Accept, Defer, Awaiting vendor fix, Freeze window | Risk Exception |
| Residual risk | Select list: Critical, High, Medium, Low | Risk Exception |
| Systems in scope | Select list (multiple choices), same options as Affected system | Risk Exception, Epic |
| Requested expiry | Date | Risk Exception |
| Second approver | User picker (single user) | Risk Exception |
| Approved expiry | Date | Risk Exception |
| Engagement type | Select list: Pentest, Red team, VA cycle, Config review, Audit, Threat response, Validation exercise | Epic |
| Tester | Short text | Epic |
| Report link | URL | Epic |
| Fix owner team | Select list: your teams | Remediation Task |

Reused fields (Compensating control, Risk owner, Fix reference, Environment,
CTEM Tag) only need the new issue type added to their context.

## The system table

Each finding needs facts about its system: business unit, owner, delivery
lead, whether it is a crown jewel, whether it faces the internet. These facts
belong to the system, not to the finding, so they live in one table instead of
being typed again at every triage (where findings of the same system would
soon disagree).

The table is an Automation **Create lookup table** action inside the "System
table and security level" rule, keyed by the system code (the option of
**Affected system**). When a finding is created or its system changes, the
rule copies the facts onto the finding's fields; every other rule and filter
then reads plain fields.

| Column | Copied into | Used for | Level |
|---|---|---|---|
| System code | (the key) | Must equal the option name in Affected system | Essentials |
| Business unit | Business unit | Reports and filters per business unit | Essentials |
| System owner (Atlassian account id) | Participants (Full: also Risk owner) | Risk owner, approver for Medium and Low exceptions, overdue notices | Essentials |
| Delivery lead (account id) | Assignee, when empty | Default fixer | Full |
| Crown jewel (Yes, No) | Crown jewel | Raises Priority | Full |
| Internet-facing (Yes, No, Partly) | Internet-facing (Security can change it at triage) | Raises Priority | Full |
| Delivery space (key) | not copied | Suggested space for the "Create fix ticket" button | Full |

Example rows (made up):

| System code | Business unit | System owner | Delivery lead | Crown jewel | Internet-facing | Delivery space |
|---|---|---|---|---|---|---|
| `payments-api` | Retail | (account id) | (account id) | Yes | Yes | `PAY` |
| `hr-portal` | Corporate | (account id) | (account id) | No | Partly | `HR` |

How to keep it:

| Topic | What to do |
|---|---|
| Who owns it | The security lead owns the content. The source of truth is a scope list page (for example in your wiki), one row per system with the columns above |
| Who edits the rule | The Jira administrator pastes changes into the lookup table on the security lead's request. A security lead with the Administrators role of the space can edit it directly. The Automation audit log keeps the history |
| A new system | A finding with "New system" cannot be triaged. A rule tells the security lead and the Jira administrator: the administrator adds the option, the security lead adds the row |
| Reviews | Quarterly, a Task asks the scope owner to compare the table with the scope list, find owners who left and codes no longer used. Disable unused options and remove their rows |
| Limits | Check the row limit of lookup tables on your plan. When the list is longer, split it into two tables in the same rule, for example by the first letter of the code |
| Account ids | Find a person's account id through people search; the table stores ids, not names |
| Jira Assets | If your site has Assets, you can keep the systems there, make Affected system an Assets field, and read the attributes from Assets in the rule |

## Screens

Create one screen scheme per issue type and assign it in the space's issue
type screen scheme.

### Finding

| Screen | Fields |
|---|---|
| CTEM Finding Create | Required: Summary, Description, Severity, Affected system, Environment, Finding Source. Optional: Affected assets, Location, CTEM Tag, Attachment, Parent, Security level, Vulnerability ID, CVSS score, Labels (for OpenCTEM). Full adds CVSS vector, Detected on, External reference |
| CTEM Finding Edit (also used to view) | All of the above plus Assignee, Due date, Priority, Business unit, Participants, OpenCTEM link. A **Security** tab, last, with Managed by (read-only for people), Vulnerability ID, CVSS score, and in Full the Security tab fields above |

In **Space settings > Issue layout** for Finding: main column Description,
Location, Affected assets; details panel Status, Assignee, Priority, Due date,
Severity, Affected system, Environment; everything else under "More fields";
the Security tab collapsed at the end.

### Transition screens

| Screen | Fields | Used by | Level |
|---|---|---|---|
| CTEM Comment | the comment box only (make it required with a validator) | Ask security, Info provided, Request retest, Retest passed, Retest failed, Request risk acceptance, Reject, Mark false positive, Re-open, and the Risk Exception transitions with a comment | Essentials |
| CTEM Triage | Assignee, Priority, Affected assets, Location, Vulnerability ID, CVSS score. Full adds Finding class, Internet-facing | Triage | Essentials |
| CTEM Close | Resolution | Close | Essentials |
| CTEM Ask | Waiting on, comment | Ask security | Full |
| CTEM Mitigation | Compensating control, comment | Mitigation applied | Full |
| CTEM Request retest | Fix reference, Fixed in environment, comment | Request retest | Full |
| CTEM Retest passed | Retest result, Retest date, Root cause, comment | Retest passed | Full |
| CTEM Retest failed | Retest result, Retest date, comment | Retest failed | Full |
| CTEM Request risk | Risk owner, comment | Request risk acceptance | Full |
| CTEM Exception Submit | Exception type, Compensating control, Residual risk, Systems in scope, Risk owner, Requested expiry | Submit | Full |
| CTEM Exception Approve | Approved expiry, Second approver, comment | Approve | Full |

### Other types

| Type | Create and edit screen |
|---|---|
| Risk Exception | Summary, Description, Assignee, Due date, Participants, Severity, Affected system, Linked issues, Security level. Full adds the Risk Exception fields above |
| Epic | Summary, Description, Start date, Due date, Attachment, Security level, Labels. Full adds Engagement type, Systems in scope, Tester, Report link, CTEM Tag |
| Sub-task, Task | Summary, Description, Assignee, Due date |
| Remediation Task (Full) | Summary, Description, Fix owner team, Assignee, Due date, Linked issues, CTEM Tag, Labels |
