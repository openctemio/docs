---
title: Troubleshooting
parent: Run CTEM in Jira
nav_order: 10
description: Common problems with the CTEM space and the OpenCTEM connection, with their causes and fixes.
---

# Troubleshooting
{: .no_toc }

1. TOC
{:toc}

## The Jira space

| What you see | Cause and fix |
|---|---|
| A developer sees Retest passed, Close or Mark false positive | The transition lacks the condition **User is in project role: Security verdicts**, or the developer is in that role |
| Nobody can press Retest passed or Close, not even Security | Security is not in the Security verdicts role, or the Close screen's Resolution needs the **Resolve Issues** permission |
| Close offers every resolution | The `jira.field.resolution.include` property is missing on Close, or lists the wrong ids |
| "Unresolved" filters show closed issues, or resolved issues show as open | A transition ends an issue without setting a resolution, or Re-open does not clear it. Fix the post functions, then run the "ended without resolution" filter and repair the issues |
| A board misses issues | A status is under "Unmapped statuses" in the board's Columns |
| Developers see too many fields | Move the security fields into the Security tab; put the rest under "More fields" in the issue layout |
| Someone outside the space sees findings | Browse Projects is granted to "any logged-in user", or the issue has no security level. Check the permission scheme and that Restricted is the default level |
| A developer cannot open the finding of their Sub-task | By design: add them to the finding's Participants |
| Developers can open a Risk Exception | The issue lacks the Exception level: check the system table and security level rule and the level's members |
| Labels from other teams appear in suggestions | Labels are site-wide. Use CTEM Tag for flags; keep Labels only for OpenCTEM's marker |
| Option values were deleted and old issues lost them | Disable options instead of deleting them. Restore from the CSV export |

## Automation rules

| What you see | Cause and fix |
|---|---|
| The title prefix is missing | The rule is off, the issue type has no branch (Task and Sub-task get none on purpose), or the rule failed: read its audit log |
| A cloned issue shows another issue's number | The rule compares with the issue's own key number and corrects it on the next update. Edit the summary once, or check the condition uses `issue.key.substringAfter("-")` |
| The prefix appears twice | The Edit issue action does not strip the old prefix: check the `replaceAll` part |
| Everyone gets an e-mail when a rule edits an issue | Turn off **Send notifications** in the rule's Edit issue action |
| Priority or due date is overwritten on issues OpenCTEM created | The rule lacks the **Managed by = Jira** condition |
| Due dates get longer | The due date action lacks the JQL condition that only allows a shorter date |
| A rule cannot press a transition | "Automation for Jira" is not in Security verdicts (or Automation only, for Revert), or the transition's condition excludes it |
| Rules stop running at the end of the month | The plan's monthly rule runs are used up. Narrow the JQL of scheduled rules |
| The system table rule leaves Business unit empty | The system code is not a key of the lookup table, or the code in the table differs from the option name (case, spaces) |
| Fix ticket done never fires | The rule is scoped to CTEM only; it needs a multi-space scope including the delivery spaces |

## The OpenCTEM connection

| What you see | Cause and fix |
|---|---|
| Saving the issue types fails because of required fields | A field required on create has no row in the published mapping. Map it, or make it optional in Jira |
| Check says "No problems found", but creating fails | Jira changed after the check. Run **Check for Jira changes**, fix the rows, publish again |
| Issues are created without your fields | The mapping is not published, is in dry run, or is for another project or issue type |
| OpenCTEM cannot create a campaign Epic | The Epic create screen requires a custom field without a default, or lacks Labels |
| No `openctem-ref-` label on new issues | Labels is not on the create screen, or the mapping's Labels row is missing or empty. From v0.35.0 such an issue has a reference line at the end of its description instead |
| The connection cannot be deleted | It has issue links. Use **Disconnect and keep history** in its menu |
| A finding's state changes but the issue does not move | **Finding moves, ticket follows** is off under **Changes to Jira** (v0.35.x: no published mapping and Bidirectional status sync is off); the state has no row on the Status tab; no transition goes straight from the issue's status to the target (add the [direct transitions](connect-openctem.md#2-add-direct-transitions)); or a transition asks for a value OpenCTEM does not fill |
| Confirmed findings stay in New in Jira | Triage asks for Assignee, Affected assets and Location. OpenCTEM does not set Jira assignees, so Security triages in Jira |
| The OpenCTEM account cannot press Retest passed or Close | It is not in Security verdicts, or the issue's level does not include that role |
| Moving an issue in Jira does not move the finding | **Changes from Jira** is off, or the line under it names a problem; or, with a webhook only, it has no secret, an old one or another connection's; the Issue updated event is not selected; the JQL leaves CTEM out; the project is not configured for ticketing; or the status has no rule on the Status tab |
| A Jira status closed a finding | It cannot. Look at the finding's history to see who closed it |
| Risk Accepted or False Positive in Jira does not accept or dismiss the finding | By design. It can only open a request, and only if the Status tab says so; a person approves it in OpenCTEM |
| Severity or due date in Jira is out of date | OpenCTEM writes fields only at create. Update them in Jira |
| Closing a campaign Epic marked many findings as fixed | By design: an OpenCTEM campaign Epic closed as fixed (resolution Done or Fixed) is a fix claim for every task of the campaign. OpenCTEM still verifies each finding. Close the Epic with Cancel or Won't Do when the work did not happen: that claims nothing |
| A campaign Epic was closed but nothing changed in OpenCTEM | It was not closed as fixed (Cancel, Won't Do, Declined, Duplicate, Closed). OpenCTEM comments on the Epic and records **Campaign epic marked done** in the audit log. Close it as Done or Fixed if the work is finished |

More fixes for the connection itself: [Connect Jira: Troubleshooting](../user-guide/connect-jira.md#troubleshooting).
