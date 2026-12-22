---
title: Mobilization
parent: User guide
nav_order: 8
---

# Mobilization

See how it works: [Remediation groups, campaigns and tasks](../how-it-works/remediation/remediation-work.md), [SLA deadlines and escalation](../how-it-works/remediation/sla-escalation.md), [Creating tickets](../how-it-works/remediation/tickets.md), [Ticket two-way sync](../how-it-works/remediation/ticket-sync.md), [Automation rules](../how-it-works/remediation/automations.md).

**CTEM stage 5.** Mobilization turns what you found and prioritized into
**remediation that is tracked until it is closed**, and **automates** the
repetitive steps. It is where risk actually goes down, not just where you learn
about it.

The pages are under **Mobilization** in the sidebar:

- **Remediation**: the **Fix plan**, **Suggestions** of findings that one fix
  closes, and **Tasks** that give each fix an owner and a deadline. Fix
  campaigns, which track many fixes toward one goal, are on
  [Campaigns](campaigns.md) at the top of the sidebar.
- **SLA compliance**: how open findings stand against their deadlines.
- **Exceptions**: suppression rules for false positives and accepted risks, with
  an approval step.
- **Automations**: "when something happens, do something": notify, assign, open
  a ticket or run a saved scan.

Around them sit the capabilities that carry remediation to the finish:
engineering-grade tickets in Jira, SLA policies, program health and a scope
refinement loop back to Scoping. Repeating scans with a multi-step **scan
workflow** is part of [Discovery](04-discovery.md#scan-workflows).

Creating and editing tasks needs the remediation write permission. Editing
automations, previewing them and running them by hand needs
`automations:write`; making one live, approving another person's version,
pausing and deleting need `automations:publish`.

## Remediation tasks

A **remediation task** is one fix with one owner and one deadline: "upgrade
django to 4.2.30 on the payment services", "rotate the leaked AWS key". It holds
the findings that this fix closes. The platform suggests tasks; a person
accepts them. Nothing is created or changed until someone accepts.

**A finding belongs to at most one active task.** Adding a finding that another
task already holds is refused until you move it: the platform lists the
findings in the way, you skip them or move them, a move is recorded on both
timelines and both owners are told. This holds wherever a task is created from
(suggestions, the findings list, a vulnerability or an emerging-threat alert).

The Remediation pages have three tabs: **Fix plan**, **Suggestions** and
**Tasks**. Findings that one fix closes are listed under Suggestions;
the API list `GET /api/v1/findings/remediation-groups` and the MCP tool
`list_remediation_groups` return them for API and MCP clients.

### The fix plan

![The Remediation page on the Fix plan tab: open tasks, overdue and your tasks, then the tasks ordered by risk removed, each with its state and due date]({{ site.baseurl }}/assets/images/user-guide/remediation.png)
*Figure: Remediation, Fix plan.*

**Mobilization › Remediation › Fix plan** (`/remediation`) lists the fixes that
remove the most risk, whether they are already tasks or still suggestions, with
counts of open tasks, overdue tasks, suggestions to review and your own tasks.

### Suggestions

**Suggestions** (`/remediation/suggestions`) groups open findings that one fix
closes: the same package upgraded to the same version, the same leaked secret,
or the same specific solution from the scanner. Each card shows the fix, how
many findings and assets it covers, the risk it removes (by priority class) and
who it would go to: the asset's primary owner, or the default queue when the
asset has none.

A package with many advisories gets one suggestion per installed version: all
open findings of that package version share one upgrade target, the highest
version any of them needs, so one `Upgrade <package> to <version>` group
closes them all. When a
scanner gives the fixed versions only as advice text ("Upgrade Django to
1.11.28, 2.2.10, 3.0.3"), the versions are read from that text. Findings
already in a remediation task stay in it.

- **Why?** explains the grouping and shows the fix steps, for example the
  upgrade command to copy.
- **Accept** creates the fix and one task per owner. When the fix is already a
  task for that owner, accepting adds the findings to it.
- **Edit** lets you change the task title and owners, leave findings out (they
  are not suggested for this fix again), set a deadline (it can only make the
  deadline earlier) and turn on **Add new findings of this fix automatically**: new findings with the same exact
  fix then join the owner's open task by themselves, at most 200 a day. Auto-join
  never changes a finding's status.
- **Dismiss** asks for a reason. A dismissed suggestion comes back only when it
  changes a lot: many more findings, twice the risk, or a P0 or KEV finding.
- **Snooze** hides a suggestion for seven days. Dismiss and snooze can be undone
  from the message that confirms them.
- Select several suggestions and **Accept N selected** to accept them in one
  go (up to 50).
- Review with the keyboard: **j**/**k** move, **a** accepts, **e** edits, **d**
  dismisses (then **1**–**7** pick the reason), **s** snoozes, **x** selects and
  **?** shows why.

At most 50 new suggestions appear per day; the rest wait for the next day.
Reviewers get one daily notification when new suggestions arrive. **Refresh
now** looks for new suggestions right away.

### Tasks

**Tasks** (`/remediation/tasks`) has views for **All open**, **My tasks** (yours
and your groups'), **Verifying**, **On hold**, **Closed** and **All**, a search,
a sort (deadline, risk, recently changed, newest), and a table or a board.

A task's **state** follows its findings:

- **Open**: nobody has started;
- **In progress**: some findings are being fixed or claimed fixed;
- **Verifying**: every open finding is claimed fixed and waits for its own check;
- **Done**: every finding is closed **and at least one was verified fixed** (by a
  scan, a retest or a reviewer);
- **Closed, not verified**: every finding is closed, but none was verified
  fixed;
- **On hold** and **Canceled** are set by a person; **Archived** means the task
  lost its last finding to a move.

The **deadline** is the earliest SLA deadline of the task's open findings. A
deadline set on the task, or a campaign's due date, can only make it earlier. On
the board only **On hold** can be set by dragging a card.

### A task

Click a task to open it.

- **Fix** shows what to do, with the command to copy for an upgrade.
- **Progress** counts verified, closed, claimed and open findings.
- **Findings** are grouped by asset. Select findings to **Move to…** another
  task (the platform warns you before it hands findings to another owner or
  another fix, or empties this task), to take them out of any task, or to
  **Split** them into a new task of the same fix. You can also drag findings
  onto a task of the same fix. Every move can be undone from its message.
- Each finding row has a **status menu**. It lists only the moves you may make
  on that finding; a move you cannot make is greyed out with the reason. Claiming
  a fix or resolving asks for a note or evidence, and marking a finding a false
  positive or accepting its risk sends an approval request. If someone else
  changed the finding in the meantime, it reloads and nothing is overwritten.
- Click a finding to read it in a side panel without leaving the task. The link
  in the address bar can be shared, **Back** closes the panel, and the panel
  shows "Finding 4 of 13" with **Previous** and **Next**. Press `j` and `k` to
  move through the list (with or without the panel open) and `Enter` to open the
  highlighted finding. After you start a finding or claim its fix, the panel
  moves to the next finding that still needs work; untick **Go to the next open
  finding after an action** to stay. **Open full details** shows the finding
  page, with a link back to the task above it.
- **Mark fixed** claims the fix for every open finding of the task (a note is
  required; you can claim the findings you own or are assigned, and, as the
  task's owner, every finding of the task). Each finding is
  then checked again on its own; nothing closes until its own check passes.
- **Put on hold**, **Resume** and **Cancel task** (with a reason; a canceled
  task releases its findings) are in the menu.
- The **Timeline** records every change, and each finding's own timeline names
  the tasks it joined and left.

If a finding of a done task comes back, the task is not reopened: the finding
moves to a new task, "Regression: …", linked to the done one.

Managing tasks needs the remediation write permission; **Mark fixed** also needs
the permission to mark findings fixed. Members who see only part of the
organization see a task through their own findings and cannot change a task
that has findings outside their access.

### People on a task

A task's detail page has the same **People** section as a finding: its owner, its
**watchers** and a **bell**. Watchers hear about the task's status changes and
assignments; adding or removing another person needs the permission to write
remediation tasks, and watching grants no access to the task's findings. See
[People on a finding](05-exposures-and-findings.md#a-single-finding) for who is
told, how you start watching and how to turn the automatic start off.

When a member is offboarded, their open remediation tasks and campaigns go to the
person chosen for their findings, or become unowned when the findings are returned
to the queue. Finished tasks and campaigns, and tasks owned by a team, stay as
they are; each reassigned task records the change in its timeline.

### Choosing a task owner who cannot see the findings

When you pick an owner for a task (today in the **Split** dialog), the picker
marks each person or team that cannot see some of the findings: "Needs access to
3 findings on 2 assets", or for a team "4 of 9 members need access to 3
findings". It shows counts only, never finding titles. People who can see all of
them are listed first.

- With the permission to assign findings you can still pick such an owner. A
  consent line says who will be able to see which findings, and you tick it
  before saving. The choice is written to the audit log with the counts.
- Without that permission those candidates cannot be picked. **Request access**
  leaves an internal comment on one of the findings for someone who may assign
  them; it grants nothing.
- The same rule applies when you create a task, change its owner or add findings
  through the API: the request is refused with `422` unless the caller holds the
  assign permission and sends `confirm_owner_access: true`.

#### If you own a task

The owner of a task, or a member of the team that owns it, can open the task's
findings even when the findings' assets are outside their access, and see a short
card of each asset. They see only the findings of that task, never the asset's
other findings. They can comment, start work, go back to confirmed, **Mark fixed**,
add an evidence note and request a re-check, each with its usual permission.
Marking a finding a false positive, accepting its risk, resolving it, changing its
severity, reassigning it and deleting it need access to the finding's asset; those
moves show greyed out in the status menu, with the reason.

The access lasts only while you own the task: it ends when the owner changes, when
a finding leaves the task, when the task is closed or canceled, and when your team
membership ends or expires. Each move made this way is recorded in the audit log as
"task owner moved finding".

### Campaigns

Fix campaigns track many fixes toward one goal and deadline. They are listed
with test campaigns on [Campaigns](campaigns.md) (`/campaigns`); the old
address `/remediation/campaigns` opens it filtered to fix campaigns. A
campaign's status is one of **Draft**,
**Active**, **Completed** or **Canceled**; open one
(`/remediation/campaigns/{id}`) to see its progress, dates, owner, validator and
findings, and to **Create Jira epic**.

![A campaign page: its state, priority, owner and due date, Add tasks and Complete, its progress and its tasks]({{ site.baseurl }}/assets/images/user-guide/remediation-campaign.png)
*Figure: A campaign.*

### Jira issue types for findings, tasks and campaigns

Each kind of issue the platform creates in Jira can use its own issue type, custom
types included: for example findings as **Security Finding**, remediation tasks as
**Remediation task** and campaigns as **Initiative**.

1. Open **Organization settings → Integrations → Ticketing**, choose the Jira connection and
   **Configure** (needs `integrations:manage`).
2. Choose the **Default project**. Under **Issue types**, pick a type for
   **Findings**, **Remediation tasks** and **Campaigns (epic)** from the project's
   list. **Use …** applies the suggested type; **Default** keeps Bug, Task or Epic.
3. If the type has required custom fields (team, CVSS, due date…), follow
   **Map fields and statuses** to create the field mapping for that type, map the
   fields and its workflow statuses, preview it and publish it.
4. **Save.** The platform checks the choice with Jira first: the type must exist in
   the project, must not be a sub-task type, and every required field must be
   filled. A choice that would make tickets fail is refused with the fields to map.

Each type keeps its own workflow: a status change in Jira is read with the mapping
of the issue's own type. If Jira later refuses a ticket (a field became required,
a type was removed), the mapping shows **Jira changed** or the issue type row shows
the refused fields until the next ticket succeeds.

### Which findings become Jira issues automatically

Automations can open a Jira issue for every finding they see. To keep Jira for the
work that matters, each Jira connection has a create policy.

1. Open **Organization settings → Integrations → Ticketing**, open the connection's menu and
   choose **When to create issues**.
2. Set what is enough for an issue. Any one of these is enough:
   - **Severity at least** (default Medium). Info lets everything through.
   - **Or priority class at least** (default P2), from your priority rules. Choose
     **Not used** to look at severity only.
   - **Always for known exploited (KEV)** (on by default): a finding in the KEV
     catalog always gets an issue.
3. **Create the issue** sets the finding status at which the issue is filed:
   **As soon as found (New)** (default), **After triage (Confirmed)** or **When a
   fix is under way (In progress)**. A finding that passes waits for that status
   and gets its issue right after it is moved there.
4. **Daily limit** (default 200) is the most issues automations may create per day
   (UTC). 0 means no limit. Findings over the limit wait for the next day, most
   severe first.
5. **Preview** counts how many findings first seen in the last 30 days would get an
   issue, and how many findings held now would be created after saving.
6. **Save.** The change applies to the next automatic issue and is recorded in the
   audit log.

A finding an automation held back shows **Not sent to Jira: below the create
policy** (or **today's limit is reached**, or **Sent when the finding is
Confirmed**) next to its tickets. It is created later
by itself when it rises above the policy (its severity or priority goes up, or it
is added to KEV) or when you loosen the policy, within the daily limit. People who
may create tickets can still choose **Create anyway**; the platform asks for a
confirmation and records it in the audit log.

The policy only reduces noise. Sharing limits (TLP) still apply to every issue, and
tightening the policy never closes issues that already exist. Campaign tickets and
remediation task issues are always created when someone asks for them.

### The engineering ticket brief

A ticket is only useful if an engineer can fix the issue without coming back with
questions. On a finding's **Remediation** tab, the **Definition of done &
acceptable fixes** card records:

- **Definition of done (success criteria)**;
- **How we verify the fix**;
- **Preferred fix**;
- **Alternative acceptable fixes** (**Add alternative**).

Click **Edit**, fill in the fields and **Save** (needs `findings:write`). When a
ticket is created for the finding (Jira, or GitHub Issues through the API and
automations when a GitHub source-control connection exists), the platform adds a
Markdown block with **Definition of done**, **Verification** and **Acceptable
fixes** (preferred and alternatives) to the ticket body. The block is added only
when you have filled in at least one field, and it only ever contains your
guidance, never a secret from the finding.

## SLA policies

**Organization settings › Findings and assets › SLA policies** (`/settings/sla-policies`) is where you
**define** remediation deadlines.

- The **default policy** applies to every finding:
  - a finding with a priority class (P0 to P3) gets its deadline from the
    **priority-class window**;
  - a finding without a class yet uses its **severity window**;
  - the finding turns **warning** once the policy's **Warning threshold (%)** of
    its window has passed, and **overdue** at the deadline;
  - **Deadline notifications** (on by default) decide whether the warning and the
    breach are sent to your notification channels. The status changes either
    way. Each warning and each breach is sent **once per SLA clock** and is
    recorded on the finding's timeline, whatever made the finding overdue (for
    example reopening it after its deadline). Notifications name the finding by
    its title; a pentest finding, which only its campaign members can see, is
    named by its id.
  - the warning is measured from the start of the **current clock**: a finding
    whose clock starts again (a regression, the end of a risk acceptance, a
    withdrawn false positive) is not warned at once.
- Without a policy the platform defaults apply: **P0 2 days, P1 5, P2 15,
  P3 30**. Create the default policy to set your own windows.
- Click **New policy**. **New SLA policy** asks for a **Name** and
  **Description**, the **Priority-class windows (days)**, the **Severity
  windows (days)** (used only for findings without a priority class; Info 0
  means informational findings get no SLA, the default), the **Known exploited
  (KEV) deadline cap (days)** (a finding in CISA KEV is due at most this many
  days after it is first seen as known exploited, whatever its priority; 14 by
  default), the **Warning threshold (%)** and **Deadline notifications**. Click
  **Create policy**.
- **New SLA policy** opens with a **Suggested** list on top, marked
  **Tighten: ...**: a 14 day cap for known exploited vulnerabilities (first when
  such findings are open), shorter windows for critical findings when they are
  open, and a common compliance baseline. **Use** fills the form; nothing is
  saved until you save it. A policy an existing policy already covers is left
  out.
- A new policy applies to no finding until you choose **Make default** from its
  menu in the policy list; only the default applies to findings, and the
  default policy cannot be deleted. A policy set through the API for one asset
  applies to that asset's findings instead.
- Saving a policy changes deadlines computed from then on, not deadlines already
  set.

## SLA compliance

**Mobilization › SLA compliance** (`/sla`) is where you **monitor** deadlines:
open findings tracked against their remediation SLA.

- Four tiles: **Past due** (past the SLA deadline), **Due soon** (close to the
  deadline), **On track** (within the SLA) and **Open findings** (everything
  open in your scope). The **Past due** tile and the list below count the same
  findings.
- **Past due by severity** and **How long past due** (up to 7 days, 8-30 days,
  31-90 days and over 90 days after the deadline).
- **Past due findings** lists the findings past their deadline, oldest deadline
  first, with the severity, the asset, **Past due by** and when each was
  detected. **Open in Findings** opens the same filter in the findings list.

This page reports status; SLAs are configured under SLA policies. SLA compliance
also appears on the Executive summary and Program health dashboards.

## Exceptions

See [Exceptions](exceptions.md) for the full how-to, troubleshooting and security notes.

**Mobilization › Exceptions** (`/exceptions`) holds suppression rules: an
organization's decision that a class of findings is a false positive or an
accepted risk, with an approval step.

1. Click **New exception**. The dialog asks for a **Name** (for
   example "Ignore test-fixture secrets"), the **Type** (**False positive**,
   **Accepted risk** or **Won't fix**), a **Description** (why the findings are
   suppressed), and what it matches: a **Rule ID** (exact, or a prefix ending
   in `*`) and/or a **Path pattern** (`*` and `**` globs, for example
   `tests/**`), optionally narrowed by **Tool name**. At least a rule ID or a
   path pattern is required. **Ends**: every rule ends, 90 days ahead by
   default and at most 365 days; to keep suppressing after that, submit a new
   rule. Click **Create rule**.
2. A rule follows your organization's approval levels (**Organization settings > Approvals**). When the level asks for a second person, the rule is **Pending** (**Waiting for approval**) until someone **other than the requester**
   approves it. When it does not (the default), one person with the approve permission decides, and the rule may apply at once. When the owner is the only person who can
   approve, the owner may approve their own rule after confirming it is them; that self-approval is
   recorded as a critical audit event.
3. Before approving, the dialog says how many open findings the rule matches
   now. **Approve** closes them in the same step: false positive for a
   false-positive rule, accepted for an accepted-risk or won't-fix rule. Each
   closed finding gets an activity naming the approver and the rule. Or
   **Reject** with a reason.
4. Rules can be edited or deleted. If a rule changes after you opened it,
   approving fails; reload and review the current version.

What an approval closes:

- Only open work. A false-positive rule closes new, confirmed, in-progress
  and fix-applied findings. An accepted-risk rule leaves work in
  progress alone, because someone decided to fix it.
- Never findings already decided or resolved, and never findings a person
  reported (pentest, manual, bug bounty, red team, audit, incident).
- At most 10,000 findings per approval. Beyond that the dialog says so; the
  rest stay open, and the rule still applies to them in the CI gate and on
  new findings.

After approval the rule also applies to new findings as they arrive. A new
finding a rule closes at ingest raises no alert: no notification, no ticket
and no SLA deadline. The CI gate does not count a finding an active rule
covers.

Some requests come from repositories, not from people: an exception in a
repository's `.openctem.yml`, an inline ignore comment in the code, or a
scanner ignore file. A CI run on the default branch turns each of these into
a pending accepted-risk rule for that repository, expiring in 90 days, and the
rule names the CI identity as its requester. See
[Known false positives](known-false-positives.md#claims-in-the-repository).

The list can show all rules or only those **Pending**, **Approved**,
**Rejected** or **Expired**. A rule that had no end date was given one; it
shows **Review this exception** until someone chooses **Mark as reviewed**. When a rule expires or is deleted, the findings it closed reopen
as New (unless another active rule covers them). A finding someone changed
since is left alone.

## Automations

**Mobilization › Automations** (`/automations`) runs actions when something
happens, for example "when a critical finding is created on a production asset,
assign it to a senior engineer, alert Slack and open a Jira ticket".

1. Three tabs:
   - **Workflows**: each automation with its status, trigger, steps, run count,
     success rate, last run and mode (**Simulate** or **Live**). A switch turns
     it on or off; the menu has **View details** (with **Total runs** and
     **Success rate**), **Run now**, **Edit in builder**, **Duplicate** and
     **Delete**.
   - **Recent executions**: each run with its status, time and how many steps
     completed.
   - **Visual builder**: the canvas.
2. **New workflow** opens **Create workflow**, which asks for a **Name** and an
   optional description. The new automation starts with a manual trigger; then
   open the builder.

An automation's **Create ticket** step follows the Jira connection's create policy
(see [Which findings become Jira issues automatically](#which-findings-become-jira-issues-automatically)):
a finding below it is held instead of filed, and the run shows the step as held.
To decide by severity, prefer the connection's policy to a severity filter on the
trigger: a held finding is created later if it becomes more severe, while a finding
the trigger skipped is not looked at again.

### The visual builder

- Add steps from the palette: **Trigger**, **Condition**, **Action** and
  **Notification**, then connect them. A condition has **Yes** and **No**
  branches. The palette offers only the step types the platform runs; a type
  you lack the permission for is shown disabled with the permission it needs.
- Triggers: **Manual**, **Finding created**, **Finding status changed**,
  **Asset discovered**, **Scan completed**, **AI triage completed** and **AI
  triage failed**.
- Actions: **Assign user**, **Update status** (to *Confirmed* or *In progress*
  only), **Add tags**, **Remove tags**, **Create ticket**, **Update ticket**,
  **Trigger scan**, **Run AI triage**, **Request false positive** and
  **Request risk acceptance**. The two request actions only create a request:
  a person always decides it, even when your organization lets one person
  decide their own false positives. An automation never marks a finding a
  false positive, accepted, resolved or duplicate itself.
- Notifications go through a notification integration (Slack, Teams, webhook)
  or by email. **Send by** picks the kind; from v0.32.0 a Slack, Teams or webhook
  step has **Send to**, which lists the organization's configured channels of that
  kind by name (with **Add channel** when there is none), so no channel id has to
  be typed into the settings box.
- From v0.32.0 saving an automation writes the automation, its steps and its
  connections in one transaction: a save that fails part way leaves the previous
  graph as it was.
- For a person who may not change automations, **Edit in builder**, **Run now**
  and **Duplicate** are offered disabled with the permission they need.
- An automation that holds a step type the platform removed (for example the
  old HTTP request action) is switched off and shows **Removed type**; replace
  the step to switch it on again.

### Simulate first, then go live

Every new automation starts in **Simulate**: it runs on real events, works out
what each step would do (the tags it would add, the status it would set, the
ticket or message it would send) and changes nothing. Messages and tickets it
would send are listed as **Would send** and are never sent.

- **Preview** runs the current draft against your latest findings (or assets)
  that you can see, 20 to 100 of them, and shows per step how many would be
  acted on and why the others were left alone. Nothing is stored.
- **Validate** lists what blocks going live (a missing setting, an integration
  that does not exist, a permission you lack) and warnings (not simulated since
  the last change). Click a problem to select its step.
- **Go live** publishes the draft as a new version. What it needs depends on
  what the automation can do:

  | The automation | Going live needs |
  |---|---|
  | only tags findings | the publish permission |
  | changes status, assigns, opens tickets, sends notifications or requests AI triage | the publish permission and a fresh sign-in |
  | starts scans, requests false positives or risk acceptances, lets other automations trigger it, or allows more than 250 changes per run | a fresh sign-in; a second person with the publish permission also approves that exact version when the owner turns on **High-risk automations and AI knowledge need a second person** (off by default) |

- A live automation keeps running its published version while you edit the
  draft; **Unpublished changes** shows until you publish again. **Versions**
  lists every version and lets you roll back (the same rules apply).
  Switching back to **Simulate** or pausing takes one click.
- Automations that were switched on before versions existed were published as
  version 1 and keep running live.

### Runs

Open a run from **Recent executions** to see each step: how many subjects
reached it, how many it acted on, why the rest were left alone, and the
messages and tickets it sent (live) or would have sent (simulate). Simulate
runs are kept 30 days, live runs 180 days; each run shows its date. You see
only runs about findings and assets in your data scope.

A live run stops after 250 changes (the limit can be set from 1 to 1,000 per
automation) and waits as **Paused**; someone with the publish permission can
**Continue** it or cancel it.

## Measure results and close the loop

Mobilization only matters if **risk actually goes down** and the lessons **feed
back into Scoping**.

- **Program health** (`/insights/program-health`) is the outcome scorecard:
  remediation completion and time for urgent findings, asset owner coverage,
  re-open rate, SLA compliance, the exposure trend and the validation downgrade
  rate. A metric without enough data shows **Not measured** rather than a made-up
  number. See [Insights and reports](09-insights-and-reports.md#program-health).
- **SLA compliance**: every finding has a deadline from its priority class (your
  SLA policy); overdue findings raise escalations. On the **Fix plan**, watch
  the **Overdue** count, and the due dates on **Tasks**.
- **Scope refinement**: when you review and close a CTEM cycle, record **Scope
  refinement** notes: what this round taught you about next round's scope. The
  notes of the last closed cycle are shown when you plan the next one. This is a
  deliberate manual loop, written by people, not generated from remediation data.
  See [Scoping](03-scoping.md#ctem-cycles-start-here).
