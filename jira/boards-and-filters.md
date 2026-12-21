---
title: Boards, filters and dashboards
parent: Run CTEM in Jira
nav_order: 6
description: The boards, shared saved filters and dashboards of the CTEM space, per audience, at the Essentials and Full levels.
---

# Boards, filters and dashboards
{: .no_toc }

Each audience needs one place to see its own work. Boards are where people
work, saved filters give everyone the same definition of "overdue" or
"waiting for retest", and dashboards answer leaders' questions.

1. TOC
{:toc}

## Boards (Essentials)

All boards are Kanban boards built from a saved filter.

| Board | Filter | Columns, swimlanes, quick filters | For |
|---|---|---|---|
| Findings | `project = CTEM AND issuetype = Finding ORDER BY Rank` | Columns New, Needs info, Triaged, In fixing, Ready for Retest, Risk review, and Done (Closed, False Positive, Risk Accepted). Swimlanes by Priority. Quick filters: Mine, Critical and High, Overdue (`due < startOfDay()`), Pentest, VA scan, each business unit | Security, developers, delivery leads |
| Program | `project = CTEM AND issuetype in (Epic, "Risk Exception", Task) ORDER BY Rank` | Columns To Do (To Do, Pending approval), In Progress, Done (Done, Approved, Rejected, Expired). Quick filters: Exceptions pending, Exceptions ending soon, Running campaigns | The program owner, leaders, approvers |
| Scanner (optional) | `project = CTEM AND issuetype = Finding AND "Finding Source" in ("VA scan", "CI scan") ORDER BY priority DESC` | Columns as Findings. Quick filters: each business unit, `scanner-import` by created date, Low grouped by system | Security, when triaging many scanner results |

Quick filter JQL examples:

| Quick filter | JQL |
|---|---|
| Mine | `assignee = currentUser()` |
| Critical and High | `Severity in (Critical, High)` |
| Overdue | `statusCategory != Done AND due < startOfDay()` |
| Exceptions pending | `issuetype = "Risk Exception" AND status = "Pending approval"` |
| Exceptions ending soon | `issuetype = "Risk Exception" AND status = Approved AND due <= 30d` |
| Running campaigns | `issuetype = Epic AND status = "In Progress"` |

Check each board's **Columns** page: no status may be left under "Unmapped
statuses", or its issues disappear from the board.

## Boards (Full)

| Board | Filter | Columns, swimlanes, quick filters | For |
|---|---|---|---|
| Triage | `project = CTEM AND issuetype = Finding AND (status = New OR (status = "Needs info" AND "Waiting on" = Security))` | New, Needs info. Quick filters: Emergency, by source | Security |
| Fix work (the Findings board, renamed) | `project = CTEM AND issuetype = Finding AND status in (Triaged, "In fixing", Mitigated, "Ready for Retest", "Risk review")` | One column per status. Swimlanes by business unit. Quick filters: Mine, Overdue, Critical and High | Developers, delivery leads, Security |
| Retest queue | `project = CTEM AND issuetype = Finding AND status = "Ready for Retest" ORDER BY due ASC` | One column | Security |
| Scanner | `project = CTEM AND issuetype = Finding AND "Finding Source" in ("VA scan", "CI scan", "Threat intel") ORDER BY priority DESC` | As Fix work. Quick filters: `scanner-import` by created date, business unit, Automated check result | Security |
| Exceptions | `project = CTEM AND issuetype = "Risk Exception"` | Draft, Pending approval, Approved, Ended (Rejected, Expired, Revoked). Quick filter: ending in 30 days | Approvers, security lead, CISO |
| Program | `project = CTEM AND issuetype in (Epic, Task)` | Not started (To Do), Running (In Progress, Retesting), Done | The program owner |

## Saved filters

Share every filter with the space. Where the JQL below starts without a
space, put `project = CTEM AND issuetype = Finding AND` in front.

| For | Filter | JQL | Level |
|---|---|---|---|
| Everyone | My work (all types, Sub-tasks and Tasks too) | `project = CTEM AND assignee = currentUser() AND statusCategory != Done` | Essentials |
| Developers, delivery leads | Due in 7 days | `statusCategory != Done AND due >= startOfDay() AND due <= endOfDay(7d)` | Essentials |
| Developers, delivery leads | Overdue | `statusCategory != Done AND due < startOfDay()` | Essentials |
| Security | Open findings | `statusCategory != Done` | Essentials |
| Security | Waiting for retest over 5 days | `status = "Ready for Retest" AND status changed to "Ready for Retest" before -5d` | Essentials |
| Security | Needs info over 5 days | `status = "Needs info" AND status changed to "Needs info" before -5d` | Essentials |
| Security | Triaged without assignee | `status = Triaged AND assignee is EMPTY` | Essentials |
| Security | Open with "New system" | `statusCategory != Done AND "Affected system" = "New system"` | Essentials |
| Security | Ended without resolution (must stay empty) | `project = CTEM AND statusCategory = Done AND resolution is EMPTY` | Essentials |
| Approvers, leaders | Exceptions pending | `project = CTEM AND issuetype = "Risk Exception" AND status = "Pending approval"` | Essentials |
| Approvers, leaders | Exceptions ending in 30 days | `project = CTEM AND issuetype = "Risk Exception" AND status = Approved AND due <= 30d` | Essentials |
| Security, release owners | Go-live blockers | `project = CTEM AND issuetype = Finding AND statusCategory != Done AND Severity in (Critical, High) AND Environment in (Staging, UAT) ORDER BY due ASC`. See [What goes into the CTEM space](what-goes-in.md#go-live-blockers) | Essentials |
| Approvers, leaders | Overdue High and Highest | `statusCategory != Done AND priority in (Highest, High) AND due < startOfDay()` | Essentials |
| Security | Critical and High by age | `Severity in (Critical, High) AND statusCategory != Done ORDER BY "Detected on" ASC` | Full |
| Security | Older than 90 days | `statusCategory != Done AND "Detected on" <= -90d` | Full |
| Security | Open emergencies | `"CTEM Tag" = emergency AND statusCategory != Done` | Full |
| Security | Failed retest twice or more | `"Retest fail count" >= 2` | Full |
| Security | No business unit (code missing from the system table) | `statusCategory != Done AND "Business unit" is EMPTY` | Full |
| Security | Epics without engagement type | `project = CTEM AND issuetype = Epic AND "Engagement type" is EMPTY` | Full |
| Delivery leads | Open remediation tasks by team | `project = CTEM AND issuetype = "Remediation Task" AND statusCategory != Done ORDER BY "Fix owner team"` | Full |

## Dashboards

Every dashboard counts production exposure separately from pre-go-live and
CI findings (one gadget per number, filtered by Environment and Finding
Source), as [What goes into the CTEM space](what-goes-in.md#count-production-separately)
explains.

**Essentials**: one dashboard, **CTEM**, shared with leaders and the
notification groups. Gadgets: open findings by Priority and business unit
(two-dimensional filter statistics), the overdue list, Created vs Resolved,
Resolution Time, the share of closed findings with `sla-breached` this quarter,
exceptions ending soon. Add a business unit filter and it serves the monthly
meeting and the quarterly report.

**Full**: three dashboards.

| Dashboard | Gadgets | For |
|---|---|---|
| CTEM weekly | New and unassigned, overdue Critical and High, the retest queue, disputed findings (Claim false positive), Wrong owner returns, open Remediation Tasks | Security's weekly meeting with delivery leads |
| CTEM monthly (filter by business unit) | SLA met rate, overdue list, exceptions ending in 60 days, the ten systems with the most open risk | Business unit contacts |
| CTEM quarterly | Created vs Resolved, Days to close in bands (up to 7, 30, 90, 180, over 180), time to triage, first-time retest pass rate, Root cause, exceptions, systems tested this quarter (Systems in scope of Epics) | Leaders |
