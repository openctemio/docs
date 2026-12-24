---
title: Connect OpenCTEM
parent: Run CTEM in Jira
nav_order: 8
description: Connect OpenCTEM to the CTEM space, map fields and statuses, set up the webhook, and know what syncs each way and what never happens automatically.
---

# Connect OpenCTEM
{: .no_toc }

With OpenCTEM connected, the security team works in OpenCTEM and the fixers
keep working in Jira. OpenCTEM creates the Jira issues, moves them when its
verdicts change, and learns from Jira when a fixer starts work, claims a fix
or asks to accept a risk. The CTEM space stays the same: same issue types,
workflows, screens and roles.

This page covers what to prepare in Jira and how to map the space. The click
steps on the OpenCTEM side are in [Connect Jira](../user-guide/connect-jira.md).

1. TOC
{:toc}

## How the work is split

| Decision | Made by | Where |
|---|---|---|
| Is it real, how severe, who owns it | Security | OpenCTEM |
| Start the fix, ask a question, say it is fixed, ask to accept the risk | The fixer | Jira |
| Is it really fixed (retest or scan), is it a false positive, is the risk accepted | Security | OpenCTEM, then pushed to Jira as a transition |
| Assign the fixer in Jira | Security | Jira, at Triage |

Two rules keep this safe:

- **A Jira status never closes a finding in OpenCTEM.** Moving an issue to
  Ready for Retest tells OpenCTEM "fixed, please check". OpenCTEM then
  retests, waits for a scan or a reviewer. A Jira risk or false positive
  status can only open a request that a second person approves in OpenCTEM.
- **Fixers cannot close their own findings in Jira.** The verdict transitions
  belong to Security verdicts, which holds the security team and the OpenCTEM
  account.

## 1. Prepare the OpenCTEM account in Jira

Create the account and its token as in
[The Jira account for OpenCTEM](../user-guide/connect-jira.md#the-jira-account-for-openctem):
what it is, the rights with the reason for each, the traps, and a text for your
Jira administrator.

In the CTEM space, add it to the **Security verdicts** role. The role gives it
every right this guide needs, and the verdict transitions are limited to it:

- **Browse Projects** and **Create Issues**;
- **Transition Issues**, **Add Comments** and **Resolve Issues**, because the
  mapping on this page moves issues and sets a resolution;
- **Schedule Issues**, because the mapping fills Due date.

The role is shared with the security team, so it also holds rights OpenCTEM does
not use, such as Edit Issues and Assign Issues.

Because it is in Security verdicts, the account sees Restricted and
Confidential issues. It does not need the Exception level.

## 2. Add direct transitions

Without administrator rights OpenCTEM usually cannot read the whole workflow,
so it moves an issue only by a transition that goes **straight** from the
issue's current status to the target. In OpenCTEM a scan can confirm a fix
while the issue is still In fixing, or a risk can be accepted while the issue
is Triaged. Add these source statuses to the CTEM Finding workflow (they stay
behind the Security verdicts condition):

| Transition | Essentials sources | Add when connecting |
|---|---|---|
| Retest passed | Ready for Retest | Triaged, In fixing (Full: Mitigated) |
| Approve | Risk review | Triaged, In fixing (Full: Mitigated) |
| Mark false positive | New, Needs info, Triaged, In fixing | Ready for Retest, Risk review (Full: Mitigated) |
| Close | New, Needs info, Triaged, In fixing | Ready for Retest, Risk review (Full: Mitigated) |

Security people see these extra buttons too. Tell them to use the direct
moves only when OpenCTEM or a scan has already verified the fix.

When no direct transition reaches the target, or a transition asks for a
value OpenCTEM does not fill, the issue stays where it is and a person moves
it. Nothing is guessed.

## 3. Keep the Labels field

Every issue OpenCTEM creates for a finding or a remediation task carries a
marker: a hidden issue property and
the label `openctem-ref-` followed by its own reference (from v0.35.0, a short
reference line at the end of the description when the create screen has no
Labels field). Before creating an
issue, OpenCTEM looks for that marker and reuses the issue it finds, so a
retry after a timeout never opens a second issue. Campaign epics also carry
the labels `openctem` and `remediation-campaign`.

The label is the stronger marker, so keep
**Labels** on the create screens of Finding, Epic and Remediation Task (in
"More fields"), and never remove the `openctem-ref-` label from an issue.
People keep using CTEM Tag for flags.

## 4. Connect and choose the issue types

Connect the site as in [Connect the site](../user-guide/connect-jira.md#1-connect-the-site),
with `CTEM` as the default project. Then in **Configure**:

| Setting | Essentials | Full |
|---|---|---|
| Default project | `CTEM` | `CTEM` |
| Issue type for Findings | Finding | Finding |
| Issue type for Remediation tasks | Task (only if you will file remediation tasks from OpenCTEM) | Remediation Task |
| Issue type for Campaigns (epic) | Epic | Epic |

Saving checks each choice with Jira: the type must exist in the space, must
not be a sub-task type, and every required field must be filled. Finding
requires Severity, Affected system, Environment and Finding Source on create,
so the check fails until a published field mapping fills them (next step).
Epics are created with built-in fields only, so the Epic create screen must
not require a custom field without a default.

**Routing rules** can send findings to other projects. With one CTEM space
you need none.

## 5. Map the fields

Open **Organization settings > Integrations > Ticketing**, click the
connection's **Field mapping** button (v0.35.x: **Ticket field mapping** in the
settings menu) and
create one mapping for the site, project `CTEM`, issue type Finding, and
**Findings**. **Start from** "Security bug" gives a good base. Details:
[Map fields](../user-guide/connect-jira.md#3-map-fields-optional).

| Jira field | From OpenCTEM | How |
|---|---|---|
| Summary | the finding title | keep the preset's row. The title prefix rule then adds `[FIND-n]` in Jira |
| Description | the finding details | keep the preset's row |
| Severity | `finding.severity` | value table: critical to Critical, high to High, medium to Medium, low to Low, info to Informational |
| Priority | `finding.severity` | value table: critical to Highest, high to High, medium to Medium, low to Low, info to Lowest |
| Due date | `finding.sla_deadline` | the OpenCTEM SLA |
| Affected system | `finding.asset_systems` | value table from the asset's `system:<code>` and `app:<name>` tags to your system codes; default "New system". The codes arrive in lower case: a `system:` code without spaces, hyphens or underscores (`system:APP-012` arrives as `app012`), an `app:` name with punctuation turned into spaces. Write the left side of the value table that way. Without such tags, use `finding.asset_name` |
| Environment | `finding.environment` | value table: production to Production, staging to Staging, test to UAT. It comes from the asset's environment property or its `env:` tag, so set one on every asset, and choose a default for assets without it |
| Finding Source | `finding.source` | value table: pentest to Pentest, red_team to Red team, va (network and host scanners such as Nessus or Tenable; add this row by hand) and dast to VA scan, sast, sca, secret, iac and container to CI scan, easm to Attack surface review, cspm to Configuration review, bug_bounty to Bug bounty or external report, anything else to Other |
| Affected assets | `finding.asset_name` | attribute |
| Location | `finding.location` | attribute |
| Vulnerability ID | `finding.cve_ids` | join with ", " |
| CVSS score | `finding.cvss_score` | number |
| OpenCTEM link | `finding.url` | attribute |
| Managed by | a fixed value | constant: OpenCTEM |
| CTEM Tag | a fixed value | constant: `openctem` |
| Labels | a fixed value | constant: `openctem`, in place of the preset's CVE row. The marker label is added only when the issue gets labels, so this row must always have a value |

Full adds EPSS from `finding.epss_score` and Detected on from
`finding.first_seen_at`.

For every row choose the direction **OpenCTEM to Jira** and **On create
only**. OpenCTEM writes fields when it creates the issue and does not update
them later; field edits made in Jira do not come back. The other choices in
the editor do not update issues today.

Remove the preset's **Assignee** row. OpenCTEM cannot match its users to Jira
accounts today, so the row leaves the issue unassigned. Only its **Fallback
account id** has an effect: it gives every new issue to that one Jira account.
Security assigns the fixer in Jira at Triage (or, in Full, the system table rule
fills the delivery lead).

**Data sent** limits how much of a finding leaves OpenCTEM: **Title only**,
**Summary** or **Full**. Choose the smallest level your fixers can work with.
Every issue also passes the outbound check: secrets are never sent (only
their location), findings that expose personal data send no title,
description or fix guidance, and pentest findings follow their campaign's TLP. See
[What a ticket may contain](../user-guide/10-settings-and-integrations.md#what-a-ticket-may-contain).

## 6. Map the statuses

In the same mapping, open the **Status** tab.

### OpenCTEM to Jira

Where each OpenCTEM state moves the issue. Tick **Comment** on every row:
OpenCTEM sends a short note with the move, which also satisfies the
transitions that require a comment.

| OpenCTEM state | Jira status | Resolution | Transition it uses |
|---|---|---|---|
| New | leave empty | | issues start in New |
| Confirmed | Triaged | | Info provided from Needs info, Re-open from a done status. From New, Triage asks for Assignee, Affected assets and Location: the move works only when those are filled, otherwise the issue waits for Security's Triage in Jira |
| In progress | In fixing | | Start fix, Retest failed, Reject |
| Fix claimed | Ready for Retest | | Request retest |
| Verified fixed | Closed | Fixed | Retest passed |
| False positive | False Positive | False positive | Mark false positive |
| Accepted risk | Risk Accepted | Risk accepted | Approve |
| Duplicate | Closed | Duplicate | Close |
| Verification failed, Regressed, Acceptance expired | leave empty | | not used today: a failed retest puts the finding back in progress, and a finding that comes back is reopened, so the rows above move the issue |

In Full, Mitigated is never a target: OpenCTEM has no mitigated state.

The **Status** tab also has **Label while verifying** and **Label when the SLA
is breached**. They have no effect today: no label is added to the issue.

### Jira to OpenCTEM

What each Jira status means for OpenCTEM. Write one rule per status, by
status, not by category: Closed, False Positive and Risk Accepted are all in
the Done category but mean different things.

| Jira status | Meaning in OpenCTEM |
|---|---|
| New, Needs info, Triaged | Nothing |
| In fixing | Work started |
| Mitigated (Full) | Work started |
| Ready for Retest | Fix claimed, then verified |
| Risk review | Risk-acceptance request |
| Closed, False Positive, Risk Accepted | Nothing |

Why the done statuses mean Nothing: only Security and OpenCTEM can press
them, and Security decides in OpenCTEM. If you also want Security's clicks in
Jira to reach OpenCTEM, add **Rules by resolution (checked first)**: Closed
with Duplicate as a **Duplicate suggestion**, False Positive as a
**False-positive request**. None of these closes a finding:

- **Fix claimed, then verified** sets the finding to fix claimed; a retest, a
  covered scan or a reviewer verifies it.
- **Risk-acceptance request** and **False-positive request** open a request
  in OpenCTEM; a person with the approve permission decides, and the finding
  stays open until then.
- **Duplicate suggestion** changes nothing; a person marks duplicates in
  OpenCTEM.

The **Simulator** on the Status tab shows what one move would do, either way,
before anything is real.

Without a published mapping, OpenCTEM falls back to status names (To Do, In
Progress, Done and their usual synonyms), which do not fit the CTEM workflow:
publish a mapping.

### Check, preview, publish

1. **Check** lists every problem against the space, such as a required field
   without a row, a done status without a rule, or every done status counted
   as a fix. Go on when it says "No problems found against the Jira project."
2. **Preview** shows the issue a finding would create, field by field.
3. **Dry run** (in the **More actions** menu) tries the mapping on real work:
   issues are still created, with built-in fields only, and the server log
   lists which fields the mapping would have sent.
4. **Publish** (asks for a recent sign-in).
5. After any change to fields, options or workflows in Jira, run **Check for
   Jira changes** (in the **More actions** menu), fix the rows and publish
   again.

## 7. Remediation task issues

OpenCTEM can file one Jira issue per remediation task (one fix for several
findings). Create a second mapping for **Remediation tasks**, project `CTEM`,
issue type Remediation Task (Full) or Task (Essentials). On its Status tab:

| OpenCTEM task state | Remediation Task status (Full) | Resolution |
|---|---|---|
| Open | Open | |
| In progress | In progress | |
| Fix claimed, Verifying | Ready for verification | |
| Done | Done | Fixed |
| Archived | Cancelled | Won't Do |
| Blocked | leave empty | |

Jira to OpenCTEM: In progress means Work started; Ready for verification and
Done mean Fix claimed, then verified (for every open finding of the task);
Open and Cancelled mean Nothing. Add direct transitions for each move you map,
for example Open to Ready for verification. OpenCTEM comments every move with
the task's progress.

## 8. Campaign epics

OpenCTEM can create an Epic for a remediation campaign and moves it to Done
when the campaign completes. In Jira, closing that Epic **as fixed** records a
fix claim for every task of the campaign: its resolution is Done or Fixed (or,
with no resolution, its status is named Done, Fixed, Resolved, Complete or
Completed). OpenCTEM verifies each finding and never completes the campaign
because of the Epic.

An Epic closed any other way (Cancel, Won't Do, Declined, Duplicate, or a bare
Closed) claims nothing: the tasks stay as they are, and OpenCTEM comments on
the Epic to say so. Both outcomes are in the audit log as **Campaign epic
marked done**, with the Jira status, the resolution and the Jira account. See
[Epic](epic.md#with-openctem-connected).

## 9. Risk acceptance

| Step | Where |
|---|---|
| The fixer presses Request risk acceptance | Jira: the finding moves to Risk review |
| OpenCTEM opens a risk-acceptance request | OpenCTEM |
| An approver decides | OpenCTEM (a second person) |
| Approved: OpenCTEM moves the finding to Risk Accepted with resolution Risk accepted | Jira |
| Rejected: the finding's state in OpenCTEM does not change, so the issue stays in Risk review | Security presses Reject in Jira |

The Jira rules that create and follow Risk Exception issues run only when
Managed by = Jira, so they stay quiet on findings OpenCTEM manages. OpenCTEM
keeps the approval record (who, why, until when). If your auditors want the
record in Jira too, Security creates the Risk Exception by hand and links it.

## 10. Turn on status moves and changes from Jira

1. From v0.36.1, open the connection's menu, **Changes to Jira**, and turn on
   **Finding moves, ticket follows** and **Check results as comments** (v0.35.x:
   **Bidirectional status sync** in **Configure**; a published mapping moves
   issues even with it off, but the comments need it). Leave **Outbound status
   names** and **Inbound status mapping** empty: the published mapping decides.
2. From v0.36.1, turn on **Changes from Jira** at the bottom of the Ticketing
   page. If Jira can reach your OpenCTEM address, you can also add a webhook so
   changes arrive at once; in v0.35.x the webhook is required. For the webhook:
   open the connection's **Inbound webhook**, copy the **Webhook URL** and
   **Generate a secret** (shown once).
3. In Jira (site administrator), **System > WebHooks > Create a WebHook**:
   paste the URL and the secret, select the **Issue updated**, **Issue
   deleted**, **Comment created** and **Comment updated** events, and limit it
   with the JQL `project = CTEM`.

Each connection has its own URL and secret. Deliveries without a valid
signature, replays and deliveries more than an hour old are refused. A webhook
needs an OpenCTEM address that Jira can reach.

## 11. Decide when issues are created

**When to create issues** limits what OpenCTEM's automations file: a minimum
severity or priority class, always for known exploited findings, the finding
status at which the issue is created, and a daily limit. If your process files
issues only after triage, choose **After triage (Confirmed)**. People can
still create an issue for any finding. Details:
[Decide when automations file issues](../user-guide/connect-jira.md#4-decide-when-automations-file-issues).

Issues OpenCTEM creates start in **New**. Security presses **Triage** in Jira
to assign the fixer; after that the issue moves with the finding.

## What crosses each way

| From OpenCTEM to Jira | From Jira to OpenCTEM |
|---|---|
| A new issue for a finding, a remediation task or a campaign epic, with the mapped fields | Status changes, through the webhook, as the Status tab says |
| Status moves, as the Status tab says | The Jira account that moved the issue and the issue's assignee, recorded on the link as a label (never an OpenCTEM user or permission) |
| Comments: the note with each move; fix confirmed, fix did not hold, finding came back | From v0.35.0, every status change, and with **Import Jira comments to the timeline** on in the mapping also the public comments, copied read-only into the finding's timeline |
| | From v0.35.0, a deleted issue: its link is removed from the finding, which keeps its state |

## What never happens automatically

- A Jira status never closes, accepts or dismisses a finding. Done-like
  statuses claim a fix; risk and false-positive statuses only open requests.
- OpenCTEM never edits an issue's fields after creating it, so the title
  prefix, Priority changes and Security's edits in Jira stay. A new severity
  or due date in OpenCTEM is not copied to Jira; change it there if it
  matters.
- Field edits and attachments in Jira do not come back to OpenCTEM, and a
  comment never changes a finding.
- OpenCTEM never deletes, moves or reassigns a Jira issue, and never creates
  a Risk Exception issue.
- Only issues in projects configured for ticketing (the default project, a
  routing rule's project, or a project with a mapping) move findings.

## Managed by: switching sides

| | With OpenCTEM | Jira only |
|---|---|---|
| Severity, priority, due date | OpenCTEM, at create | Jira rules |
| Verify, false positive, accept risk | OpenCTEM, pushed to Jira | Security in Jira |
| Managed by on the issues | OpenCTEM | Jira |

To hand work back to Jira (OpenCTEM retired, or unavailable for longer than
your SLA allows; a suggested limit is one working day when Highest or High
findings fall due, otherwise three), bulk edit the issues found by
`project = CTEM AND "Managed by" = OpenCTEM AND statusCategory != Done` and
set Managed by to Jira. The Jira rules take over. To switch back, set it to
OpenCTEM again on the issues OpenCTEM links to.

## Disconnect

1. Bulk edit the open issues to Managed by = Jira.
2. Delete the webhook in Jira.
3. In OpenCTEM, choose **Disconnect and keep history** in the connection's
   menu. It stops the connection for good, removes the stored token and the
   webhook secret, and keeps every issue link read-only. From v0.35.0 a
   connection that has issue links cannot be deleted. Issues in Jira stay as
   they are.
4. Remove the OpenCTEM account from Security verdicts and revoke its API
   token.

## Ready to connect

- [ ] OpenCTEM account in Security verdicts, not an administrator, API token
      created.
- [ ] Direct transition sources added to the CTEM Finding workflow.
- [ ] Labels on the create screens of Finding, Epic (and Remediation Task).
- [ ] Connection saved and connected; issue types saved without errors.
- [ ] Mapping: Check shows no problems, Preview looks right, published.
- [ ] Status tab: one rule per Jira status; done statuses mean Nothing.
- [ ] Webhook in Jira with the secret, the four events of step 10, `project = CTEM`.
- [ ] A test finding: create the ticket, Security triages it in Jira, move it
      to In fixing (the finding goes in progress), Request retest (the
      finding becomes fix claimed), confirm the fix in OpenCTEM (the issue
      closes with Fixed).
