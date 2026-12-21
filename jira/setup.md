---
title: Setup checklist
parent: Run CTEM in Jira
nav_order: 7
description: The decisions to agree first, then every step to build the Essentials level in order, each with a check and a way back, and the path to Full.
---

# Setup checklist
{: .no_toc }

This page takes you from an empty Jira site (or an empty space) to a working
Essentials setup. Each step says how to check it and how to undo it. Finish
and check one step before you start the next.

1. TOC
{:toc}

## Before you start

Agree on these decisions first: the rules and screens depend on them. The
values are suggestions.

| Decision | Suggested value |
|---|---|
| Space key and name | `CTEM`, "CTEM" (any key works; this guide uses `CTEM`) |
| SLA days by Priority | Highest 7, High 30, Medium 90, Low 180, Lowest none. Calendar days from creation. Business units may only shorten them |
| Exception approvers and longest end dates | The [approval table](risk-exception.md#who-approves-and-for-how-long) |
| Which scanner results become issues | Critical, High, Medium: one finding each. Low: one finding per system per scan wave. Informational: none |
| Who keeps the system table | The security lead, from a scope list page |
| When a finding is Confidential | Critical in Production, until closed |
| Retention | Keep findings 5 years; remove proof files 12 months after closing, keep the text |
| Can a rule close a finding | No. Full allows one exception if you want it: Low and Medium scanner findings after two clean checks at least 7 days apart |
| Cross-checks (approver is not the requester and so on) | Rules that send the issue back. Buy a workflow app only if people work around them |
| A weakness that comes back | Closed less than 90 days ago: Re-open. Older: a new finding linked "relates to" the old one |
| Where fix tickets live | In the fixing team's own space; Sub-tasks when the team has no space (Full: Remediation Task) |

You also need:

- Jira Cloud with **site administrator** rights for site-wide items
  (resolutions, custom fields, link types, project roles, multi-space
  Automation) and **space administrator** rights for the rest.
- The list of your systems with their business unit and owner, for the
  system table.
- Groups for the security team, security leads, the CISO group and business
  unit contacts.

Before you change any shared scheme, look at its **Projects** (or
**Spaces**) column. If another space uses it, copy it and assign the copy to
CTEM. Never edit a shared scheme.

## Essentials, step by step

| # | Do | Check | Undo |
|---|---|---|---|
| 1 | Create a **company-managed** space with the key `CTEM` and a Kanban board. If the space already has issues, export them first (**Filters > Advanced**, `project = CTEM`, **Export > CSV (all fields)**) and note the names of its current schemes | The space exists; you have the CSV if there was data | Delete the new space |
| 2 | **Settings > Issues > Resolutions**: add only the missing ones from [Resolutions](resolutions.md) (usually Risk accepted, Out of scope, Expired, and False positive if absent) | The list is complete; no near-duplicates | Delete what you added, while no issue uses it |
| 3 | **Settings > Issues > Issue linking**: add Exception (excepts, is excepted by) and Resolve (resolves, is resolved by) if missing | Both link types exist | Delete them while unused |
| 4 | **Settings > Issues > Issue types**: create Finding and Risk Exception (standard types) if missing. Build an issue type scheme for CTEM with Finding, Epic, Risk Exception, Task, Sub-task; Finding as default | The Create dialog in CTEM offers exactly these types; Sub-task only from inside an issue | Assign the old scheme |
| 5 | **Settings > System > Project roles**: create Security verdicts and Automation only. In the space's **People**: the security group, "Automation for Jira" and (later) the OpenCTEM account in Security verdicts; developers and owners in Members; "Automation for Jira" alone in Automation only | People shows the roles and members | Remove the members |
| 6 | **Settings > Issues > Custom fields**: create the Essentials fields from [Fields and screens](fields-and-screens.md#finding-fields-essentials) with contexts limited to CTEM and the listed types. CTEM Tag with its initial values | A test Finding shows the fields; Managed by defaults to Jira; `"Vulnerability ID" ~ "CVE-2026"` runs | Delete the fields (no data yet) |
| 7 | **Settings > Issues > Screens**: create CTEM Finding Create, CTEM Finding Edit (with the Security tab last), CTEM Comment, CTEM Triage, CTEM Close, and the screens of the other types. Screen schemes per type, then the issue type screen scheme for CTEM. In the CTEM field configuration make Summary, Description, Severity, Affected system, Environment, Finding Source required for Finding | The Create dialog for Finding has six required fields and shows CTEM Tag and Labels | Assign the old screen scheme |
| 8 | **Settings > Issues > Workflows**: build CTEM Finding, CTEM Exception and CTEM Basic as on the [Finding](finding.md#workflow-essentials), [Risk Exception](risk-exception.md#workflow-essentials) and [Epic](epic.md#workflow-essentials) pages: conditions, screens, validators, resolution post functions, the Close property, the hidden Revert transitions. Assign them in a CTEM workflow scheme (Finding: CTEM Finding; Risk Exception: CTEM Exception; Epic, Task, Sub-task: CTEM Basic) and publish | A test Finding goes New, Triage, Start fix, Request retest, Retest passed (resolution Fixed), Re-open (resolution empty), Close as Duplicate. A developer test account sees only the developer buttons | Assign the old workflow scheme |
| 9 | Fix any ended issue without a resolution: re-open it and end it again | `statusCategory = Done AND resolution is EMPTY` returns nothing | |
| 10 | **Space settings > Automation**: create rules 1 to 4 (Title prefix, Priority and due date, Daily reminders, Transition checks) from [Automation rules](automation.md). Run the prefix rule once for existing issues | A test Finding `CTEM-200` reads `[FIND-200] ...`, changed to Epic it reads `[CAMP-200] ...`. Priority follows Severity and a due date is set. An issue due yesterday gets `sla-breached`. A self-verified Retest passed is sent back | Disable the rules |
| 11 | Create the issue security scheme with Restricted (default), Confidential and Exception, with the members from [Access](access.md#security-levels). Put Security level on the create screens | A developer test account that is not assigned cannot open a Confidential test finding or a test Risk Exception | Restore the old members; remove the Exception level while unused |
| 12 | Copy the permission scheme as **CTEM permissions** with the grants in [Access](access.md#permission-scheme) and assign it | A developer test account cannot delete an issue or set a security level | Assign the old scheme |
| 13 | Create the boards and saved filters from [Boards, filters and dashboards](boards-and-filters.md). Share the filters with the space | No board shows "Unmapped statuses"; developers see their filters | Delete the boards |
| 14 | Fill the system table: build rule 5 (System table and security level) with the lookup tables from your system list | A test finding gets its Business unit and its owner in Participants; a Critical Production finding becomes Confidential | Disable the rule |
| 15 | Create rules 6 to 11 (exceptions, fix ticket done, secret check, duplicate warning, keep severity and due date). Rule 8 needs a multi-space scope from a site administrator | An exception is created with the Exception level and linked; approving it moves the finding; a fix ticket done comments on the finding; a secret pattern adds `possible-secret`; a duplicate is reported; a developer's severity change is reverted | Disable the rules |
| 16 | Create the CTEM dashboard and share it. Publish a short guide for developers (which buttons they have, what each status means) | Gadgets show numbers | Delete the dashboard |
| 17 | Optional: rule 12 (Weekly summary); [Connect OpenCTEM](connect-openctem.md) | | |

## Try it before everyone uses it

Run a pilot with one business unit for two weeks while the number of issues
is small. Walk every path: create, triage, fix, retest passed and failed, Ask
security, exception approved, rejected and expired, duplicate, overdue, an
emergency. Sign in with a developer test account to confirm that a developer
cannot open a Risk Exception. Brief delivery leads for fifteen minutes.

## Building Full

Two ways, with the same result:

- **Essentials first, then upgrade** (recommended): run Essentials for at
  least one cycle, then follow [Upgrade from Essentials to Full](upgrade-to-full.md).
  People learn the process before the extra fields arrive.
- **Full directly**: follow the steps above, but in step 4 add Remediation
  Task, in step 5 create the Full roles, in step 6 create every field in
  [Fields and screens](fields-and-screens.md), in step 8 build the Full
  workflows (CTEM Finding Full, CTEM Exception Full, CTEM Epic, CTEM
  Remediation, CTEM Basic for Sub-task and Task), and in steps 10, 14 and 15
  build the [Full rules](automation.md#full-rules) instead. Keep the new
  transition fields optional for the first month anyway.

## Ready to go

- [ ] Company-managed CTEM space with the five issue types (six in Full).
- [ ] Resolutions exist; every ending transition sets one; Re-open clears it.
- [ ] CTEM Finding has 9 statuses and 13 transitions plus Revert; verdict
      transitions have the Security verdicts condition.
- [ ] A developer test account sees only Start fix, Ask security, Request
      retest, Request risk acceptance and Info provided.
- [ ] Custom fields have CTEM-only contexts; the Security tab is last.
- [ ] Labels stay on the create screens (for OpenCTEM); people use CTEM Tag.
- [ ] Security verdicts holds the security group and the Automation user.
- [ ] Restricted is the default level; every Risk Exception gets Exception.
- [ ] Rules 1 to 4 tested; rules that decide priority, due dates and
      exceptions have the Managed by = Jira condition.
- [ ] Every board shows every status in a column.
- [ ] The "ended without resolution" filter returns nothing.
