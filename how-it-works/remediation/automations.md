---
title: Automation rules
parent: Remediation flows
grand_parent: How it works
nav_order: 9
description: How an event starts an automation, how its conditions and steps run in simulate or live mode, what limits and loop guards stop a runaway rule, and who can publish one.
---

# Automation rules
{: .no_toc }

An automation is a rule: **when** something happens, **if** conditions hold,
**then** do something (assign, tag, open a ticket, start a scan, notify). A new
automation only simulates. Someone with the publish permission makes it live,
and from then on it acts as that person, within limits that stop a rule from
running away.

1. TOC
{:toc}

## The flow

### From an event to a run

```mermaid
sequenceDiagram
  autonumber
  participant E as Event source
  participant D as Platform: dispatcher
  participant R as Run
  E->>D: event: finding created, status changed,<br/>asset discovered, scan completed, AI triage, or Run now
  D->>D: automation switched on, module on?
  D->>D: asset only in a private program? start nothing
  D->>D: trigger filters: severity, tool, source
  D->>D: loop guard: caused by an automation?
  D->>D: limits: per hour and at once
  alt any check fails
    D-->>D: not started, logged
  else
    D->>R: one run per finding (one per batch of assets),<br/>pinned to the live version
  end
  R->>R: waits for a free slot, at most 30 minutes
  R->>R: steps in order: conditions, actions, notifications
```

1. **Triggers:** a finding is created, a finding's status changes, assets are
   discovered, a scan completes, AI triage completes or fails, or a person
   clicks run.
2. Events about an asset that only private programs list start nothing, so
   they cannot be forwarded outside the program.
3. **One run per finding.** 40 new critical findings start 40 runs of a
   "critical finding, open a ticket" rule; a batch of discovered assets
   starts one run. The same new finding never starts
   the same automation twice.
4. **Conditions** compare a value of the event (for example
   `trigger.finding.severity == critical`) and send the run down the yes or the no
   branch. A step whose branch is not taken is skipped.
5. **Steps act as the automation's owner**: the person who published it (or,
   for a manual run, the person who ran it). Each step needs that person's
   permission and the subject in their data scope; otherwise it is refused
   and recorded.

### Simulate, publish, live

```mermaid
flowchart TD
  NEW["New automation: Simulate"] --> ED["Edit the draft, Preview, Validate"]
  ED --> PUB{"Publish: highest risk of its steps"}
  PUB -->|"low: tags"| LIVE["Live: runs the published version"]
  PUB -->|"elevated: status, assignment,<br/>tickets, notifications, AI triage"| SU["Recent sign-in, when your<br/>organization asks for it"]
  SU --> LIVE
  PUB -->|"high: scans, requests,<br/>allow automation-caused events"| AP["The same, and a second publisher<br/>when your organization asks for one"]
  AP --> LIVE
  LIVE -->|"edit the draft"| ED
  LIVE -->|"switch to simulate"| NEW
```

1. A new automation is in **Simulate**: its steps record what they would do
   and never act, send or open anything.
   From v0.36.3 every step behind a condition's branch that is not taken is
   skipped, not only the first one, two conditions in a row must both hold, and
   preview, simulate and live runs follow one rule. A step that should always run
   belongs before the condition, or on its own line from the trigger.
2. **Preview** runs the draft against up to 100 recent subjects you may see;
   **Validate** lists what blocks publishing.
3. **Publish** stores the draft as a version and makes it **Live**. Publishing
   needs Publish Automations (`automations:publish`) and the permission of
   every step. The riskier the steps, the more your organization can ask for:
   a recent sign-in for elevated and high risk (re-verification of sensitive
   actions, off by default), and for high risk also a second person with the
   publish permission who approves that exact version (**High-risk automations and
   AI knowledge need a second person**, off by default). Every publish is audited
   with its risk class.
4. A live automation runs its published version. Editing the draft changes
   nothing until it is published again; a run in progress keeps the version
   it started with.

### What stops a rule

| Guard | Limit |
|---|---|
| Runs of one automation | 200 per hour, 100 waiting or running |
| Runs of one organization | 5,000 per hour, 500 waiting or running |
| Running at once | 10 per organization, 50 in total; others wait up to 30 minutes |
| Changes in one live run | 250 by default (at most 1,000); then the run pauses until a publisher clicks **Continue** |
| One step | 30 seconds; a whole run 5 minutes |
| Status changes | only to confirmed or in progress; false positive and accepted risk become requests a person decides |
| An event an automation caused | never starts the same automation; starts another only if it allows that; nothing beyond 3 levels; once per finding in 10 minutes |
| A rule that keeps failing | switched off after its last 20 finished runs all failed |

- No automation closes a finding. A request it makes for a false positive or
  accepted risk always needs a person to approve it, whatever your approval
  settings.
- Two automations that undo each other stop after at most four levels.
- From v0.36.4 a step about a pentest finding runs only when the automation's owner
  (for a manual run, the person who starts it) is a member of the campaign or an
  administrator. A notification step never sends a pentest finding to a channel, as
  ticket steps already do not: the step shows as refused, in the preview too.
- From v0.37.0 **Run AI triage** needs the owner of the automation to hold
  `ai_triage:trigger` and `findings:write`, with the finding in their data scope.
  Automations together ask the AI about one finding at most 3 times a day; a person
  can always ask. An automation that starts when an AI run ends cannot ask the AI again.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Too many runs in an hour | A failed run starting with "THROTTLED:" | Narrow the trigger filters |
| A step the owner may not run | Step refused: not authorized. From v0.37.0 the administrators get a notice at the first refused run, and the page of the automation names the missing permission | Give the owner the permission, or let a person who has it switch the automation off and on, or publish it again |
| A ticket step is below the create policy, or over the daily limit | The step shows **Held** with the reason and no issue is made. A held GitHub issue is not stored: the next run decides again | Change **When to create issues** on the connection, or create the ticket from the finding |
| A step times out | "step timed out"; the steps after it are skipped, other branches go on | Check the integration the step calls |
| A channel is not connected or refuses the message (from v0.37.0) | The message step fails and the run says why; the steps after it do not run. Nothing is sent twice | Repair the channel, then run it again |
| The channel does not want messages of that severity (from v0.37.0) | The message step shows **Held** with the reason | Change the severities of the channel if you want them |
| The run reaches its change cap | Run paused | **Continue** or **Cancel** after checking it |
| The platform restarts during a run | The run fails after an hour | Run it again if needed |
| The last 20 runs failed | The automation is switched off | Fix it and switch it on again |
| A step uses a removed type | The automation is off: "Removed type" | Replace the step |

## Security

- Automations, runs and their subjects belong to one organization. A run
  about a finding or asset outside your data scope, or a pentest finding of a
  campaign you are not in, is hidden from you.
- Simulate mode cannot act by construction: it only reads findings.
- Deliveries record the channel, target and status, never a message body,
  headers or a secret.
- View Automations (`automations:read`) shows rules and runs; Edit
  Automations (`automations:write`) edits drafts, previews, validates and runs
  by hand; Publish Automations (`automations:publish`) goes live, approves,
  rolls back, switches on or off, deletes and continues a paused run.
- Publishing, approvals, rollbacks and mode changes are in the audit log.

## Related

- [Automations](../../user-guide/08-mobilization.md#automations)
- [Simulate first, then go live](../../user-guide/08-mobilization.md#simulate-first-then-go-live)
- [Runs](../../user-guide/08-mobilization.md#runs)
- [Remediation groups, campaigns and tasks](remediation-work.md)
