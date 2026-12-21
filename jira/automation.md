---
title: Automation rules
parent: Run CTEM in Jira
nav_order: 5
description: Every Jira Automation rule of the CTEM space with its trigger, conditions, actions and smart values, for the Essentials and Full levels.
---

{% raw %}

# Automation rules
{: .no_toc }

Rules do what people forget or get wrong: compute due dates, remind and
escalate, stop people from verifying their own work, and copy system facts
onto findings. This page gives each rule's trigger, conditions and actions.

1. TOC
{:toc}

## Before you build

- **Where**: **Space settings > Automation**, scoped to the CTEM space.
  "Fix ticket done" reads issues in other spaces, so it needs a multi-space
  scope, which a site administrator sets in **Settings > System > Automation**.
- **Actor**: "Automation for Jira". It must be in the Security verdicts role
  (and the Automation only role, for Revert).
- **Notifications**: in every **Edit issue** action that only tidies data
  (prefix, tags, counters), open **More options** and turn off **Send
  notifications**.
- **Loops**: leave **Allow rule trigger** off (the default), so one rule's
  edit does not start another rule.
- **Field ids**: smart values below write custom fields by name, for example
  `issue."Affected system"`. If a name is ambiguous on your site, use the id
  instead (`issue.customfield_10061`); find it in the field's edit address.
- **Test**: build each rule disabled, run it on a test issue, read the rule's
  **Audit log**, then enable it. Smart value syntax is Jira Cloud's; check each
  one on your site before you rely on it.
- **Limits**: daily rules with broad JQL use your plan's monthly rule runs.
  Keep JQL narrow (always `project = CTEM` and an issue type).

Rules that decide priority, due dates and exceptions run only on findings with
**Managed by = Jira**. On findings OpenCTEM manages, OpenCTEM does that work
(see [Connect OpenCTEM](connect-openctem.md)). All other rules run on every
issue.

## Essentials rules

| # | Rule | Issue types | Start with it |
|---|---|---|---|
| 1 | [Title prefix](#title-prefix) | Finding, Epic, Risk Exception | yes |
| 2 | [Priority and due date](#priority-and-due-date) | Finding | yes |
| 3 | [Daily reminders](#daily-reminders) | Finding, Risk Exception | yes |
| 4 | [Transition checks](#transition-checks) | Finding | yes |
| 5 | [System table and security level](#system-table-and-security-level) | Finding, Risk Exception | |
| 6 | [Create exception from Finding](#create-exception-from-finding) | Finding, Risk Exception | |
| 7 | [Move findings with the exception](#move-findings-with-the-exception) | Risk Exception, Finding | |
| 8 | [Fix ticket done](#fix-ticket-done) | any space | |
| 9 | [Secret check](#secret-check) | Finding | |
| 10 | [Duplicate warning](#duplicate-warning) | Finding | |
| 11 | [Keep severity and due date](#keep-severity-and-due-date) | Finding | |
| 12 | [Weekly summary](#weekly-summary) (optional) | Finding, Risk Exception | |

### Title prefix

Adds `[FIND-n]`, `[CAMP-n]`, `[EXC-n]` (Full: `[FIX-n]`) to the summary, with
`n` the number of the issue's own key. Why the key number and not a counter:
see [Issue types](issue-types.md#title-prefixes).

| Part | Setting |
|---|---|
| Trigger | **Multiple issue events**: Issue created, Issue updated, Issue moved. Issue updated catches summary edits and type changes; Issue moved catches a move from another space |
| Condition | Issue type is one of Finding, Epic, Risk Exception (Full: Remediation Task) |
| If / else if | One branch per type. Branch condition, for Finding: **Advanced compare**, first value `{{issue.summary}}`, **does not start with**, second value `[FIND-{{issue.key.substringAfter("-")}}]` |
| Action in each branch | **Edit issue**, Summary = the value below (use CAMP, EXC or FIX in the other branches). Send notifications off |

Summary value for the Finding branch:

```text
[FIND-{{issue.key.substringAfter("-")}}] {{issue.summary.replaceAll("^\[(FIND|CAMP|EXC|FIX)-\d+\]\s*", "")}}
```

The condition compares with the issue's own number, so a cloned summary that
carries another issue's prefix is corrected too. The `replaceAll` strips any
old prefix first, so a type change swaps the letters and keeps the number.
Task and Sub-task get no branch, so they get no prefix.

**Existing issues**: copy the rule, change the trigger to **Scheduled** with
the JQL `project = CTEM AND issuetype in (Finding, Epic, "Risk Exception")`,
press **Run rule** once, then delete the copy.

### Priority and due date

Sets Priority from Severity when a finding is created, then the due date from
Priority. Build it as two small rules that share the same actions.

**2a, on create**

| Part | Setting |
|---|---|
| Trigger | **Issue created** |
| Conditions | Issue type = Finding; Managed by = Jira |
| If / else if on Severity | Critical: Edit Priority = Highest. High: High. Medium: Medium. Low: Low. Informational: Lowest |
| Then | **Re-fetch issue data**, then the due date actions below |

**2b, when Priority changes later**

| Part | Setting |
|---|---|
| Trigger | **Field value changed**: Priority, for Edit issue |
| Conditions | Issue type = Finding; Managed by = Jira; status category is not Done |
| Actions | the due date actions below |

**Due date actions** (example SLA: Highest 7 days, High 30, Medium 90, Low
180, Lowest none; use your own policy):

| If Priority is | Condition (JQL condition on the issue) | Action |
|---|---|---|
| Highest | `duedate is EMPTY OR duedate > "{{issue.created.plusDays(7).jqlDate}}"` | Edit Due date = `{{issue.created.plusDays(7)}}`; send e-mail to the security leads group |
| High | the same with 30 | Due date = `{{issue.created.plusDays(30)}}` |
| Medium | the same with 90 | Due date = `{{issue.created.plusDays(90)}}` |
| Low | the same with 180 | Due date = `{{issue.created.plusDays(180)}}` |
| Lowest | none | no due date |

The condition makes the rule only ever **shorten** a due date. Making a
deadline longer needs a Risk Exception.

Security raises Priority at triage for known exploited, internet-facing or
crown-jewel systems; 2b then recomputes the due date.

### Daily reminders

| Part | Setting |
|---|---|
| Trigger | **Scheduled**, every day at 08:00, no JQL |
| Branches | one **Branch rule / related issues**, type "Issues fully matching JQL", per row below |

| Branch JQL | Actions |
|---|---|
| `project = CTEM AND issuetype = Finding AND statusCategory != Done AND due >= startOfDay(3d) AND due <= endOfDay(3d)` | Send e-mail to `{{issue.assignee.emailAddress}}`: "{{issue.key}} is due on {{issue.duedate.format("d MMMM yyyy")}}" |
| `project = CTEM AND issuetype = Finding AND statusCategory != Done AND due < startOfDay() AND ("CTEM Tag" is EMPTY OR "CTEM Tag" not in (sla-breached))` | Edit issue: add `sla-breached` to CTEM Tag (see below); e-mail the assignee and Participants |
| `project = CTEM AND issuetype = Finding AND statusCategory != Done AND priority in (Highest, High) AND due <= startOfDay(-7d) AND "Managed by" = Jira` | Use **Lookup issues** with this JQL outside a branch instead, then one e-mail to the security leads group listing `{{#lookupIssues}}{{key}} {{summary}}{{/}}` |
| `project = CTEM AND issuetype = "Risk Exception" AND status = Approved AND due >= startOfDay(14d) AND due <= endOfDay(14d)` | E-mail the assignee (approver) and Participants (risk owner) |
| `project = CTEM AND issuetype = "Risk Exception" AND status = Approved AND due < startOfDay()` | Transition issue: **Expire** (rule 7 then re-opens the findings) |

To add one value to a multi-select field without removing the others, use
**Edit issue > More options > Additional fields** with:

```json
{ "update": { "CTEM Tag": [ { "add": { "value": "sla-breached" } } ] } }
```

If your site does not accept the field name there, use its id
(`customfield_10050`).

### Transition checks

| Part | Setting |
|---|---|
| Trigger | **Issue transitioned** (any transition) |
| Condition | Issue type = Finding |
| If / else if | the branches below, in this order |

| Branch condition | Actions |
|---|---|
| `{{transition.transitionName}}` equals `Retest passed` AND `{{initiator.accountId}}` equals `{{issue.assignee.accountId}}` | Transition issue: **Revert**. Comment: "The person who fixed this cannot verify it. Security will retest." |
| `{{transition.transitionName}}` equals `Triage` AND Finding Source is one of VA scan, CI scan, Vendor advisory AND Vulnerability ID is empty | Transition issue: **Ask security**, with the comment "[~accountid:{{initiator.accountId}}] add the CVE or scanner rule id in Vulnerability ID, or write none." |
| `{{transition.transitionName}}` equals `Retest failed` AND CTEM Tag contains `retest-failed` | Add `retest-failed-2`; e-mail the security leads group |
| `{{transition.transitionName}}` equals `Retest failed` | Add `retest-failed` |
| `{{transition.transitionName}}` equals `Re-open` | Add `reopened` |

If your workflow editor cannot restrict Revert to the Automation user, use
Re-open in the first branch instead and say why in the comment.

### System table and security level

Copies system facts from the [system table](fields-and-screens.md#the-system-table)
onto findings and sets security levels.

| Part | Setting |
|---|---|
| Trigger | **Multiple issue events**: Issue created; Issue updated |
| Condition | Issue type is one of Finding, Risk Exception |
| Branch 1 | If issue type = Risk Exception AND Security level is not Exception: Edit Security level = Exception. Stop |
| Branch 2 (Finding) | the actions below, only when `{{#changelog.Affected system}}`, Severity or Environment changed, or on create |

Actions for a finding:

1. **Create lookup table** `unit`: one row per system, key = system code,
   value = business unit.
2. **Create lookup table** `owner`: key = system code, value = the system
   owner's account id.
3. If `{{unit.get(issue."Affected system".value)}}` is empty: e-mail the
   security leads group "Unknown system code on {{issue.key}}" and skip 4.
4. Edit issue: Business unit = `{{unit.get(issue."Affected system".value)}}`,
   and add the owner to Participants with Additional fields:
   `{ "update": { "Participants": [ { "add": { "accountId": "{{owner.get(issue."Affected system".value)}}" } } ] } }`
5. If Severity = Critical AND Environment = Production AND status category
   is not Done: Edit Security level = Confidential.

Full adds tables for delivery lead, crown jewel and internet-facing, and
copies them to Assignee (when empty), Crown jewel, Internet-facing and Risk
owner.

### Create exception from Finding

| Part | Setting |
|---|---|
| Trigger | **Issue transitioned** to Risk review |
| Conditions | Issue type = Finding; Managed by = Jira |
| Action 1 | **Create issue** in the same space: type Risk Exception; Summary `Risk acceptance for {{issue.key}}` followed by the finding's title without its prefix (the same `replaceAll` as in the title prefix rule); Severity, Affected system copied from the finding; Description from your template; Security level Exception |
| Action 2 | If / else on the finding's Severity (and the `kev` tag), on the created issue: Assignee = the approver from the [approval table](risk-exception.md#who-approves-and-for-how-long) (fixed account ids for the CISO group member and the security lead; the system owner from the `owner` lookup table); Due date = `{{now.plusDays(30)}}`, 90, 180 or 365, or 14 for `kev` |
| Action 3 | **Branch: most recently created issue** > **Link issues**: this issue **excepts** `{{triggerIssue.key}}` |
| Action 4 | Comment on the finding: "Exception requested in {{createdIssue.key}}" |

### Move findings with the exception

| Part | Setting |
|---|---|
| Trigger | **Issue transitioned** |
| Condition | Issue type = Risk Exception |
| Branch 1 | To status Approved AND `{{initiator.accountId}}` equals `{{issue.reporter.accountId}}`: Transition **Revert**, comment "The person who asked cannot approve." Stop |
| Branch 2 | To status Approved: **Branch: linked issues**, link type "excepts", condition status = Risk review and Managed by = Jira: Transition **Approve**, comment "Risk accepted until {{triggerIssue.duedate.format("d MMMM yyyy")}} under {{triggerIssue.key}}" |
| Branch 3 | To status Rejected: linked findings in Risk review: Transition **Reject** |
| Branch 4 | To status Expired: linked findings in Risk Accepted: Transition **Re-open**, comment "Exception {{triggerIssue.key}} ended. Back to fixing." |

### Fix ticket done

| Part | Setting |
|---|---|
| Scope | multi-space: CTEM and the delivery spaces |
| Trigger | **Issue transitioned** |
| Conditions | Status category = Done; issue type is not Finding |
| Branch | **Linked issues**, link type "resolves", condition issue type = Finding and status = In fixing |
| Actions | Comment on the finding: "Fix released in {{triggerIssue.key}}. Please press Request retest." E-mail the finding's assignee |

### Secret check

| Part | Setting |
|---|---|
| Trigger | **Multiple issue events**: Issue created, Issue commented, Issue updated |
| Condition | Issue type = Finding |
| Condition | **Advanced compare**: `{{issue.description}} {{comment.body}}` **matches regular expression** the pattern below (extend it with your own patterns) |
| Actions | Add `possible-secret`; e-mail the security team group |

```text
(?is).*(password\s*[:=]|secret\s*[:=]|api[_-]?key|BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}).*
```

### Duplicate warning

| Part | Setting |
|---|---|
| Trigger | **Issue created** |
| Conditions | Issue type = Finding; Vulnerability ID is not empty |
| Action 1 | **Lookup issues**: `project = CTEM AND issuetype = Finding AND statusCategory != Done AND key != {{issue.key}} AND "Affected system" = "{{issue."Affected system".value}}" AND "Vulnerability ID" ~ "{{issue."Vulnerability ID"}}"` |
| Action 2 | If `{{lookupIssues.size}}` is greater than 0: comment "Possible duplicate of {{#lookupIssues}}{{key}} {{/}}" and e-mail the reporter |

### Keep severity and due date

| Part | Setting |
|---|---|
| Trigger | **Field value changed**: Severity, Due date, for Edit issue |
| Conditions | Issue type = Finding; **User condition**: initiator is not in project role Security verdicts |
| Actions | Edit issue: Severity = `{{#changelog.Severity}}{{fromString}}{{/changelog.Severity}}`, Due date = `{{#changelog.duedate}}{{from}}{{/changelog.duedate}}` (only the field that changed); comment "Only Security changes the severity and the due date. Ask in a comment." |

### Weekly summary

| Part | Setting |
|---|---|
| Trigger | **Scheduled**, Mondays at 08:00 |
| Actions | **Lookup issues** for open findings, overdue findings and exceptions ending in 30 days; one e-mail to the business unit contacts group with three lists |

## Full rules

Full replaces the Essentials rules with these. Turn a new rule on, test it,
then turn the old one off: never let both run.

| Rule | Issue types | When | What it does | Managed by = Jira only |
|---|---|---|---|---|
| System table | Finding | create, system changes | Business unit, Crown jewel, Internet-facing, Assignee (delivery lead, when empty), Risk owner and Participants from the table. Detected on = Created when empty. Unknown code: tell the security lead | |
| Dedup | Finding | create | Builds Dedup key; finds an open finding with the same key. An exact duplicate from a scanner import (`scanner-import`) is closed as Duplicate with a link and the new sighting date on the original; a hand-made one only gets a comment | |
| Priority and due date | Finding, Remediation Task | Triage; changes to Severity, KEV, `kev`, Exploited, Internet-facing, Crown jewel, Environment or EPSS | Priority from the table below; due date from Detected on, only shortened; Triaged on. Remediation Task: the earliest due date of its linked findings | yes |
| Closing metrics | Finding | any ending transition | SLA met and Days to close (`{{now.diff(issue."Detected on").days}}`) | |
| Needs info and retest reminders | Finding | daily | Needs info: remind the person in Waiting on after 3 working days, Security after 7. Scanner findings in Needs info over 30 days: Close as Incomplete (not Pentest, Red team, Bug bounty). Ready for Retest over 5 days: remind Security. Mitigated over 30 days: remind | the auto-close part |
| Exception link | Risk Exception, Finding | exception transitions; daily | Approved: Approve the findings, set Review by and Due date to Approved expiry. Rejected: Reject. Reminders at 30 and 7 days. Expire on the date. Expired or Revoked: Exception ended on the findings | yes |
| Retest failed | Finding | Retest failed | Retest fail count + 1, `retest-failed`; the second time `retest-failed-2` and tell the delivery lead and security lead | |
| Draft exception | Finding, Risk Exception | Request risk acceptance | A Risk Exception in Draft, linked, prefilled, Exception level, approver and longest end date from the table | |
| Fix ticket done | any space | a fix ticket or Remediation Task is done or Ready for verification | Linked findings from In fixing to Ready for Retest, with a comment. Remediation Task to Done when every finding is Closed | |
| Due dates and escalation | Finding | daily | 3 days before: remind. Overdue: `sla-breached`, tell the assignee, delivery lead and system owner. High or Highest 7 days overdue: security lead and business unit contact. 30 days overdue: onto the CISO's monthly list | the escalation part |
| Create fix ticket | Finding | manual trigger, button "Create fix ticket" | Creates a ticket in the fixing team's space (suggested from the table's delivery space; the person can change it), links "resolves", copies the due date. Neutral wording for Confidential findings | |
| Security level | Finding, Epic, Risk Exception | create, edit | Confidential for Critical in Production, red team, leaked secrets, personal data; back to Restricted on Closed unless Security keeps it. Risk Exception: Exception | |
| Re-open | Finding | Re-open | `reopened`, Reopen count + 1; a passed due date is recomputed from today | |
| Fixed environment check | Finding | Retest passed | Fixed in environment does not include the finding's Environment: Revert with a comment | |
| Cross-checks | Finding, Risk Exception | transitions | Assignee pressed Retest passed: Revert. Approver is the requester: Revert. False positive on High or above, or Retest result Not testable: needs a security lead comment | |
| New system | Finding | Affected system = New system | Tell the security lead, scope owner and Jira administrator; the finding cannot be triaged until it has a real code | |
| Keep severity and due date | Finding | Severity or Due date edited | Edited by someone outside Security verdicts and Security lead: restore and comment | |
| Emergency | Finding | known exploited or exploited in the wild and internet-facing; a leaked secret | Highest, `emergency`, immediate e-mail and chat webhook. Leaked secret: a "rotate the secret" Sub-task due in 24 hours | |
| Regression (optional) | Finding | Automated check result = Still detected on a finding closed less than 90 days ago | Re-open and `regressed` | |
| Weekly summary | Finding, Risk Exception | Mondays | One summary per delivery lead and business unit contact | |
| Secret check | Finding | create, comment, Description edits | as in Essentials | |
| System list review | Task, Finding | quarterly and monthly | Quarterly: a Task for the scope owner to review the table against the scope list. Monthly: open findings with no Business unit, or with an assignee who left | |
| Title prefix | Finding, Epic, Risk Exception, Remediation Task | as in Essentials | adds `[FIX-n]` | |

Priority in Full starts from Severity and adjusts for real exposure:

| Start from Severity | Raise one level if any | Highest if any | Suggest one level lower (Security decides in a comment) |
|---|---|---|---|
| Critical → Highest, High → High, Medium → Medium, Low → Low, Informational → Lowest | Internet-facing = Yes; Crown jewel = Yes; Production with personal or payment data; EPSS at least 0.1 | Known exploited = Yes or `kev`; Exploited in the wild = Yes | Not Production and not internet-facing |

For Highest findings that are known exploited and internet-facing, the example
policy gives 72 hours to mitigate and 7 days to fix.

### Which Full rule replaces which

| Essentials rule | Full rules |
|---|---|
| Title prefix | Title prefix (adds FIX) |
| Priority and due date | Priority and due date, Emergency |
| Daily reminders | Needs info and retest reminders, Exception link, Due dates and escalation |
| Transition checks | Retest failed, Re-open, Cross-checks |
| System table and security level | System table, Security level, New system |
| Create exception from Finding | Draft exception |
| Move findings with the exception | Exception link, Cross-checks |
| Fix ticket done | Fix ticket done |
| Secret check | Secret check |
| Duplicate warning | Dedup |
| Keep severity and due date | Keep severity and due date |
| Weekly summary | Weekly summary |
| (new) | Closing metrics, Create fix ticket, Fixed environment check, Regression, System list review |

## Exporting and sharing rules

Jira Automation can export rules as JSON (**Automation > ... > Export
rules**) and import them on another site. This guide does not ship rule
exports: an export carries site-specific field ids, user ids and space ids,
and needs editing before it imports cleanly elsewhere. Once your rules work,
export them as your own backup and as the starting point for a second site.

{% endraw %}
