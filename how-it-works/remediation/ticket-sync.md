---
title: Ticket two-way sync
parent: Remediation flows
grand_parent: How it works
nav_order: 4
description: How a status change in Jira or GitHub moves the linked findings, how a finding's status moves the issue, and why the two never loop.
---

# Ticket two-way sync
{: .no_toc }

Once a finding is linked to an issue, the two stay in step. A signed webhook
from Jira or GitHub tells the platform that an issue moved (the platform can
also ask Jira itself), and the platform moves the linked findings through the
same rules as a person. In the other direction, a finding's status change
moves the linked issue. For Jira both directions are switches of the
connection, off by default. A ticket can claim a fix, never close a finding: a
retest, a covered scan or a reviewer verifies.

1. TOC
{:toc}

## The flow

### From the tracker to the platform

```mermaid
sequenceDiagram
  autonumber
  box Your tracker
    participant J as Jira or GitHub
  end
  box The platform
    participant H as Webhook endpoint
    participant F as Finding rules
  end
  J->>H: issue changed (signed with this connection's secret)
  H->>H: rate limits per address and per connection
  H->>H: signature checked with the connection's own secret
  H->>H: organization active, delivery not too old (Jira: 1 hour)
  H->>H: replay check: body and delivery id unseen for 24 h
  H->>F: new status for the issue<br/>(Jira: only when Changes from Jira is on)
  F->>F: issue in a configured project (Jira) or allowed repository (GitHub)
  F->>F: mapping: status to fix claim, in progress or a request
  F->>F: every linked finding moved by the normal rules (at most 500)
  alt fix claimed
    F->>F: verification of each finding requested
  end
  F-->>J: refusals commented on the Jira issue (once per hour)
  H-->>J: 200, or 5xx so the tracker sends it again
```

1. **One URL per connection.** Each Jira or GitHub connection has its own
   webhook URL and secret. The URL names the connection and therefore the
   organization; a sender cannot choose another organization. For Jira,
   open **Settings > Integrations > Ticketing**, the connection's menu and
   **Inbound webhook** to copy the URL and generate or enter the secret. For
   GitHub the URL and secret are set through the API today.
2. **Checks before anything is read.** A missing or wrong signature, an
   unknown or disabled connection, all answer the same 401. A suspended
   organization takes no deliveries. A Jira delivery more than an hour old
   is refused.
3. **Replays.** The body hash and the tracker's delivery id are remembered
   for 24 hours. A delivery seen before is acknowledged and ignored. If
   processing fails, both are forgotten and the answer is 5xx, so the
   tracker's own retry is processed.
4. **Which findings.** For Jira, only the connection that signed the
   delivery is used: the findings linked to that issue on that site, matched
   by the issue's Jira id first (an issue moved to another project keeps its
   links), plus the open findings of a remediation task whose issue it is.
   For GitHub, the findings linked to the issue's address.
5. **What a status means.**

   | Tracker change | Linked findings |
   |---|---|
   | Jira Done, Resolved, Closed, Completed, Fixed, Verified | Fix claimed: moved to fix applied, then a retest or covered scan is requested |
   | Jira In Progress, In Review, In Development, Reviewing | In progress |
   | Jira Open, To Do, Backlog, Selected, Reopened | Confirmed |
   | Jira "Won't Do" (with a published field mapping that says so) | A pending risk acceptance or false-positive request, decided by an approver |
   | GitHub closed as completed | Fix claimed, as for Jira Done |
   | GitHub closed as not planned | A pending risk acceptance request per finding |
   | GitHub closed as duplicate | Nothing changes |
   | GitHub reopened | In progress |

   A published ticket field mapping for the issue's project and type
   replaces the Jira names above with its own. A status no rule maps changes
   nothing. When it is a done status, Jira gets one note that says so, and the
   audit log records it.
6. **Same rules as a person.** Each finding moves through the legal steps
   of its lifecycle. A closed finding, a pentest finding or a move that
   needs approval is refused. Jira gets one comment listing the findings
   that did not move and why, at most once per hour for the same issue and
   status. GitHub refusals are only logged.
7. **The tracker side is recorded.** Every Jira delivery also records the
   issue's assignee and status category on the link. The assignee is a
   label: never a platform assignee, and it grants nothing.

### Changes from Jira without a webhook

Each Jira connection has the switch **Changes from Jira**. While it is off,
changes in Jira do nothing here: a webhook message is accepted and ignored.
Saving or replacing a webhook secret turns it on. When it is on, the platform
also works without a webhook: it asks Jira every 2 minutes which linked tickets
changed, and handles each change by the same rules as a webhook message. With a
working webhook it still asks every 15 minutes.

```mermaid
flowchart LR
  T["every 2 minutes"] --> C["which tickets changed?"]
  C --> R["read status, resolution,<br/>assignee and history of linked tickets"]
  R --> S["same rules as a webhook message"]
```

- Each change is applied once, in order. An older change than one already
  handled is only recorded in the timeline.
- The platform knows its own moves and does not apply them. Moves by a person
  count, also by a person who uses the connection's own Jira account.
- Changes made before the switch was turned on are not taken over.
- When Jira asks to wait, the platform waits; other failures are retried with
  longer gaps, at most an hour. The connection shows the problem.

### From the platform to the tracker

```mermaid
flowchart TD
  A["finding status changed by a person,<br/>a scan, a retest or an automation"] --> B{"finding linked to an issue?"}
  B -- no --> Z["nothing queued"]
  B -- yes --> C{"change came from a ticket webhook?"}
  C -- yes --> Z
  C -- no --> D["status push queued in the same transaction"]
  D --> E{"outbound check passes?"}
  E -- no --> S["skipped and logged"]
  E -- yes --> J{"Jira or GitHub?"}
  J -- Jira --> K{"Finding moves,<br/>ticket follows on?"}
  K -- no --> S
  K -- yes --> O{"another finding still<br/>needs the issue?"}
  O -- yes --> S
  O -- no --> L{"issue already at the target?"}
  L -- yes --> S
  L -- no --> M["move the issue, or comment<br/>when no transition reaches it"]
  J -- GitHub --> N["close the issue when every finding on it<br/>is closed, reopen it when one is open"]
  M --> R["failure: retried 8 times,<br/>30 s doubling to 1 hour"]
  N --> R
```

1. A status change on a linked finding queues a push in the same database
   transaction, so a push is never lost to a restart.
2. **Jira** moves only when **Finding moves, ticket follows** is on for the
   connection (**Changes to Jira**, off by default). A published field mapping
   decides the target in its project. Projects without a mapping have a switch
   of their own and follow the status names of the connection, by default To Do
   (new, confirmed), In Progress, and Done (fix applied, resolved). If the
   workflow has no transition to the target, the platform comments on the issue
   instead of failing. Results of retests and scans are posted as comments only
   with **Check results as comments** on.
3. **GitHub** closes the issue when the finding is closed and reopens it
   otherwise. There is no switch for it: every status change of a finding with
   a linked GitHub issue is pushed.
4. **An issue several findings share** closes with the last of them. Closing one
   finding, or claiming its fix, does not close an issue that another finding
   still needs.
5. Pushes for pentest findings stop when their campaign is above your
   tracker TLP limit.
6. A failed push is retried up to 8 times, from 30 seconds doubling to at
   most an hour. With a published ticket field mapping, a refusal a retry
   cannot fix (a 4xx from Jira, a workflow path that does not exist) is not
   retried.

### Remediation campaigns and their Jira epic

**Create Jira epic** on a campaign (`findings:remediation:write`) files one epic in
the project you choose, with the campaign's description and progress, using
your default Jira connection. Asking again returns the same epic.

- When the campaign completes, the epic is moved to Done (or commented when
  no transition reaches it).
- When the epic is closed in Jira as fixed (its resolution, or without one its
  status name, says Done, Fixed, Resolved or Completed), each live task of the
  campaign is marked fixed: a fix claim for its open findings. An epic closed as
  Won't Do, Canceled or Duplicate, or as a bare "Closed", claims nothing, and
  the platform says so on the epic. The campaign itself completes only when its
  tasks are done. Findings the rules refuse are commented on the epic.

### When an issue is deleted in Jira

A deleted issue never closes or changes the finding. The platform notices it
in two ways: at once from the webhook, when it also sends **Issue deleted**;
otherwise from a check that reads each linked issue at most once a day.

- The link ends and is kept as history, and the timeline records it.
- The finding's assignee gets a notice. Without an assignee, the person who
  made the link does.
- The finding page says that the issue was deleted in Jira and offers
  **Create a new ticket**. Nothing is created until someone asks.
- A delete event for an issue the connection can still read is ignored. An
  issue in a project the connection can no longer see counts as lost access,
  not as deleted. When more than half of a connection's checked links (at
  least 5) look deleted at once, nothing changes, because that is usually lost
  access too.

### Why the two directions never loop

- A finding change made by a ticket webhook is marked as such, and no push
  is queued for it.
- Before moving a Jira issue, the platform reads its status and does
  nothing when it is already at the target.
- An epic moved to Done marks tasks fixed but does not change the
  campaign, so no epic move is sent back.

## Jira history on the finding

Comments and status changes of a linked Jira issue are copied into the
finding's timeline, so the history stays in OpenCTEM.

- **Comments** are copied when the project's mapping profile has
  **Import Jira comments to the timeline** on. Secrets and e-mail addresses
  are masked. The comment shows the Jira author, is marked **From Jira**, and
  cannot be edited or deleted in OpenCTEM. Comments restricted to a role or
  group in Jira, and internal service-desk notes, are never copied. Edits of
  a comment show as one "edited" entry with the latest text; a comment
  deleted in Jira stays.
  A comment that OpenCTEM posted on the issue is not copied back. If somebody
  edits it in Jira, the edited text is copied with their name.
- **Status changes** of the issue are always recorded (from, to, who moved
  it). They do not change the finding by themselves.
- Each comment or change is recorded once, even when Jira sends it again.
- Subscribe the Jira webhook to **Issue updated**, **Issue deleted**, **Comment
  created** and **Comment updated**.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Wrong or missing secret in the tracker | The tracker reports 401; nothing changes | Copy the secret again from **Inbound webhook** (Jira) or rotate it (GitHub) |
| No secret generated yet | Every delivery is refused | Generate a secret and set it in the tracker |
| Jira delivery older than an hour | 401 "too old" | Check the clocks; Jira resends recent deliveries |
| Replay store (Redis) unavailable | 503; the tracker retries | Restore Redis |
| GitHub event for a repository outside the connection's organization | 403 | Send events only from that organization's repositories |
| A linked finding is closed or a pentest finding | A comment on the Jira issue lists it | Change the finding in the platform |
| No Jira transition reaches the target | A comment asks to move the issue | Move it by hand, or map the workflow |
| The linked issue was deleted in Jira | The finding stays open and says so | Click **Create a new ticket** if the work still needs one |
| **Changes from Jira** is off | Findings do not follow Jira; the webhook still gets 200 | Turn it on |
| **Finding moves, ticket follows** is off | Jira issues do not follow finding changes | Turn it on under **Changes to Jira** |

## Stopping a tracker connection

A connection that has linked issues **cannot be deleted**: deleting it would
remove every link with it, and with them the issue keys, links and last
status on your findings. The delete answers that the connection still links
issues, and offers **Disconnect and keep history** instead.

**Disconnect and keep history** (connection menu under
**Settings > Integrations > Ticketing**, needs **Manage integrations**, and a recent
sign-in when your organization asks for re-verification on sensitive actions):

- stops all sync both ways, for good;
- removes the saved API token and the inbound webhook secret;
- keeps every issue link on its findings, read-only, with its key, link and
  last status;
- is recorded in the audit log.

The row then says when it was disconnected. To use the connection again, save
a new token and enable it. A connection with no linked issues can still be
deleted.

## Security

- **Signed deliveries.** Jira sends `X-Hub-Signature` and GitHub
  `X-Hub-Signature-256`: an HMAC-SHA256 of the raw body with the
  connection's own secret, compared in constant time. The secret is stored
  encrypted, shown once, never returned, and changing it needs the
  Manage integrations permission (`integrations:manage`) and, when your
  organization asks for it, a recent sign-in. Each change is a critical audit
  event.
- **Organization isolation.** The URL names one connection, and the
  connection names its organization. There is no platform-wide secret and
  no search across organizations' secrets.
- **A ticket never closes a finding.** The most a tracker can do is claim a
  fix or ask for a decision; verification and approvals stay in the
  platform.
- **Bounded.** Bodies over 2 MiB (Jira) or 5 MiB (GitHub) are refused, and
  each endpoint is rate limited per client address (50 a second) and per
  connection (20 a second).

## Related

- [Inbound webhooks API](../../api/webhooks.md#inbound-webhooks)
- [Ticketing settings](../../user-guide/10-settings-and-integrations.md#ticketing)
- [Campaigns](../../user-guide/08-mobilization.md#campaigns)
- [Finding status lifecycle](../results/finding-lifecycle.md)
- [Retesting a finding](../results/retest.md)
- [Creating tickets](tickets.md)
