---
title: Upgrade from Essentials to Full
parent: Run CTEM in Jira
nav_order: 9
description: How to move a running Essentials setup to the Full level without renaming, removing or losing anything.
---

# Upgrade from Essentials to Full
{: .no_toc }

Upgrade when the manual steps of Essentials no longer keep up: you need
metrics (time to triage, SLA met, retest quality), per-system routing, or
audit evidence on every verdict. Full only adds to Essentials, so old issues,
filters, boards and habits keep working.

1. TOC
{:toc}

## Rules for the upgrade

- **Add only.** Do not rename, remove or change the meaning of anything from
  Essentials: no status, transition, field, option, tag or resolution.
- **Export first.** Export the whole space to CSV before each batch of
  changes.
- **New fields start optional** for one cycle (about a month). A one-off
  backfill rule fills old issues from what Essentials already recorded.
- **CTEM Tag stays the flag.** New rules read the tag and the new field (for
  example `kev` or Known exploited = Yes), so old filters stay right.
- **One rule at a time.** Turn the Full rule on, test it, then turn the
  Essentials rule it replaces off. Never let both run. The mapping is in
  [Which Full rule replaces which](automation.md#which-full-rule-replaces-which).

## Steps

| # | Do | Check | Undo |
|---|---|---|---|
| 1 | Export CSV. Create the Full fields from [Fields and screens](fields-and-screens.md#finding-fields-full), all optional. Add the Risk Exception, Epic and Remediation Task fields. Put them on the view, edit and transition screens | A test issue shows the new fields | Take them off the screens; empty fields do no harm |
| 2 | Create the Full project roles (Security lead, CISO, Business unit contact, System owner, Delivery lead, Scope owner). Move people from the notification groups into the roles; keep the groups for notifications. Update CTEM permissions and the security levels as in [Access](access.md) | An existing approver can still approve | Assign the old scheme |
| 3 | Copy CTEM Finding to **CTEM Finding Full**: add Mitigated and the six transitions, and Mitigated as a source of Request retest and Request risk acceptance, as on the [Finding](finding.md#workflow-full) page. Switch the workflow scheme; no status mapping is needed | Old issues keep their status. A test goes In fixing, Mitigation applied, Request retest | Switch back to CTEM Finding, after moving any test issue in Mitigated back to In fixing |
| 4 | Copy CTEM Exception to **CTEM Exception Full**: add Draft, Revoked, Submit, Send back, Renew; point Revoke at Revoked. Switch; no mapping needed | Old exceptions keep their status (revoked ones stay in Expired with Cancelled) | Switch back |
| 5 | Copy CTEM Basic to **CTEM Epic**: add Retesting, Start retest, Re-open. Assign it to Epic only; Sub-task and Task keep CTEM Basic. No mapping needed | Epics keep their status and resolution | Switch back |
| 6 | Add the **Remediation Task** type to the issue type scheme with the CTEM Remediation workflow and its screens. Extend the system table with delivery lead, crown jewel, internet-facing and delivery space | A test finding gets its Assignee, Crown jewel and Internet-facing from the table | Remove the type while unused; restore the table |
| 7 | Run the backfill rule once (below), then delete it | Spot-check five random issues | Bulk edit the backfilled fields back to empty |
| 8 | Replace the rules one by one | Test issues give the same results as before, plus the new fields | Re-enable the old rule, disable the new one |
| 9 | Create the Triage, Retest queue, Scanner and Exceptions boards; rename the Findings board to Fix work and add the Mitigated column; create the three dashboards from [Boards](boards-and-filters.md) | No "Unmapped statuses"; gadgets show numbers | Delete the new boards |
| 10 | After one cycle, make the transition fields required: Fixed in environment, Retest result, Retest date, Root cause, Compensating control, Risk owner; Second approver for Critical exceptions | A transition without the field is refused | Remove the validators |
| 11 | If OpenCTEM is connected: choose Remediation Task for **Remediation tasks**, add the Full fields to the mapping (EPSS, Detected on), add the Mitigated sources from [Connect OpenCTEM](connect-openctem.md#2-add-direct-transitions), run **Check for Jira changes** and publish | Check shows no problems | Publish the previous mapping version |

## Backfill

Some Full fields cannot be filled for the past and stay empty on old issues:
Retest result, Retest date, Root cause, Fixed in environment, Fix reference
(it is already in the Request retest comment), Waiting on, Compensating
control. The others come from what Essentials recorded:

| New field | Filled from |
|---|---|
| Detected on | Created |
| Triaged on | The first move to Triaged, from the issue history |
| Days to close, SLA met | Resolved minus Created; SLA met = No when the issue has `sla-breached` |
| Known exploited | `kev` in CTEM Tag |
| Finding class | `eol` to Unsupported software, `secret` to Leaked secret or credential, `misconfig` to Misconfiguration; others left for Security |
| Reopen count | 1 when the issue has `reopened` |
| Retest fail count | 1 for `retest-failed`, 2 for `retest-failed-2` |
| Dedup key | system code, Vulnerability ID and Location, for open issues only |
| Risk owner, Review by (findings in Risk Accepted) | Participants and Due date of the linked Risk Exception |
| Approved expiry (Risk Exception) | Due date |
| Residual risk, Risk owner (Risk Exception) | Severity, Participants |
| Exception type (Risk Exception) | The first line of Description; Security fills the rest from a filter |
| Engagement type, Tester, Report link (Epic) | The description template; filled by hand |

Build the backfill as a rule with a **Scheduled** trigger and JQL over the
old issues, run it once with **Run rule**, check the audit log, then delete
it.
