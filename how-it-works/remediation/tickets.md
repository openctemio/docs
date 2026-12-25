---
title: Creating tickets
parent: Remediation flows
grand_parent: How it works
nav_order: 3
description: How a finding becomes a Jira issue or a GitHub issue, what the create policy and the outbound check decide, and what is sent.
---

# Creating tickets
{: .no_toc }

A ticket hands a finding to the team that fixes it, in the tracker that team
already uses. A person creates one from a finding, an automation creates one
in a workflow step, and the platform creates held findings later when they
pass the create policy. The result is one issue per finding and tracker
project, linked back to the finding.

1. TOC
{:toc}

## The flow

In the console, **Create ticket** on a finding opens a dialog with the project
and issue type your rules choose (you can pick others that tickets go to) and
the fields Jira would receive. A project without a published field mapping says
**Full text**. A finding that may not be sent shows the reason, and a finding
that already has a ticket shows it first.

```mermaid
sequenceDiagram
  autonumber
  box Your organization in the platform
    actor P as Member or automation
    participant F as Platform
  end
  box Your tracker
    participant J as Jira or GitHub
  end
  P->>F: create ticket for this finding
  F->>F: permission and data scope (out of scope is not found)
  F->>F: create policy: below it, a person may still create,<br/>an automation holds the finding
  F->>F: one create per finding at a time
  F->>F: connection: the one named, else the default,<br/>credentials decrypted for this call only
  F->>F: outbound check: pentest, TLP, secret and data exposure rules
  F->>F: destination: project asked for, else routing rule,<br/>else default project
  F->>J: look for an issue already made for this finding
  alt marked issue found
    J-->>F: adopt it
  else none
    F->>J: create issue (redacted, encoded text)
    J-->>F: issue key and link
  end
  F->>F: link stored on the finding, hold cleared
  F-->>P: issue key and link
```

1. **Who may create.** Creating a ticket needs the `findings:write`
   permission, and the finding must be in your data scope (out of scope
   answers as not found). An automation runs as the member it runs for.
2. **Create policy.** Each Jira connection and each GitHub connection has a policy under
   **When to create issues**: a minimum severity, a minimum priority class,
   findings in the KEV catalog always pass, the finding status from which the
   issue is created (New by default, or Confirmed, or In progress), and a
   daily limit. A finding passes when any one of the severity, priority class
   and KEV signals passes and it has reached that status. A person may create
   below the policy: in the console one press of **Create ticket** is enough,
   the dialog says that automations would not create this one, and the create
   is audited. Through the API the request is answered 409
   `TICKET_BELOW_THRESHOLD` until it sets `confirm_below_threshold`. An
   automation's create below the policy, or over today's limit, holds the
   finding instead of filing it. On GitHub an automation's held finding is
   not kept on a list: the workflow's next run decides again.
3. **One at a time.** Every create of the same finding on the same
   connection waits for the one before it, so a workflow and the hold
   release job never file two issues.
4. **The connection.** A request may name one of your Jira connections;
   otherwise the newest connected one is used. GitHub issues use your first
   connected GitHub source-control connection. Credentials are decrypted
   only for the call.
5. **What may leave.** One outbound check runs for Jira and GitHub alike:
   - pentest findings go out only from their campaign, never from the
     finding, a remediation task or an automation;
   - a campaign at TLP:RED is never sent, and one above your tracker TLP
     limit (the pentest setting, `amber` by default) is refused;
   - a leaked secret never sends the value, its masked preview, the snippet,
     the fingerprint or the description;
   - a finding that exposes data never sends its title, description or fix
     guidance, and is titled "Data exposure finding";
   - from v0.36.2 one masking rule holds everywhere text goes out: the ticket,
     mapped fields, a remediation task's title, description and findings table,
     comments and GitHub issues. For secret and data exposure findings it also
     covers phone, identity and card numbers. It recognizes patterns, not names,
     postal addresses or birth dates. Tickets that already exist are not changed.
6. **Where it goes (Jira).** The project named in the request, else the
   first routing rule that matches the finding (severity, tag, asset scope,
   asset criticality, asset group), else the connection's default project. With
   none of these, the create is refused: the platform never guesses. An asset
   group condition matches a group of the finding's asset by its id or its name.
   An organization can also save one [route table](#one-route-table-across-jira-sites)
   that replaces these per-connection rules across all its Jira sites.
7. **No duplicates.** A finding already linked to an issue in that project
   (or that GitHub repository) returns the existing issue. From v0.36.1, when you
   name no project, an issue in any project still used for tickets counts, so a
   change of the default project does not open a second one. Each issue the
   platform files carries a marker: a Jira issue property and the label
   `openctem-ref-<id>` (from v0.35.0 also a short reference line in the
   description, for projects without a Labels field), or a hidden last line in a
   GitHub issue body. Before
   creating, the platform looks for that marker and adopts the issue it
   finds, so a create whose answer was lost is not filed twice.
   From v0.36.3 closing one finding, or claiming its fix, does not close an
   issue that another finding still needs. The issue moves when the last one is
   done. A new ticket or GitHub issue for a code finding also shows its data
   flow, step by step.
8. **What is sent.** A published ticket field mapping for the project and
   issue type fills the issue's fields. Without one, the built-in fields are
   used: summary, description, priority from severity (Critical to Highest
   by default; from v0.36.1 from the priority class, while that table and the
   default priority are unchanged), and the labels `openctem`, `security` and the
   severity.
9. **The link.** The issue is linked to the finding and shown under its
   tickets. Status changes then flow both ways; see
   [Ticket two-way sync](ticket-sync.md).

### One route table across Jira sites

An organization can keep one ordered table of routes across all of
its Jira connections, through the API (`GET` and `PUT /api/v1/integrations/ticket-routes`;
the console editor is not there yet). Replacing the table needs a signed-in
session, with a recent sign-in when your organization asks for re-verification
on sensitive actions; an API key can only read it. Until the table is saved, the
per-connection routing rules apply as before, and the table starts from them.

- **A route** has conditions (severity, priority class, KEV, source, finding type,
  tool, CWE, tag, asset scope, criticality and type, the asset itself, its asset
  groups, its owner teams), a destination (connection, project, optional issue
  type), a mode (`suggest`: where a create that names no destination goes;
  `never`: never sent automatically) and an optional restriction to that
  destination. The first enabled match wins; at most 200 routes.
- **Every create follows it**: a person's **Create ticket**, a workflow's
  `create_ticket` and the release of held findings. The create policy, daily cap
  and holds are those of the destination connection. A `never` route, a
  restricted route asked for another destination, or a route whose connection was
  deleted refuses the create instead of sending it elsewhere.
- **Where would it go?** `GET /api/v1/findings/{id}/ticket-route` says where a
  finding's issue would go and why; `POST /api/v1/findings/{id}/ticket-route/test`
  tries draft routes (it also needs `integrations:manage`).
- **Saving checks each destination** against Jira with the connection's own
  credentials (the project exists; the issue type exists in that project and is
  not a sub-task type; its required fields are filled by the built-in create or
  a published field mapping) and is audited (`ticket_routes.updated`, with the
  before and after). A save over a newer revision answers 409.

### Held findings

```mermaid
flowchart TD
  A["automation creates a ticket"] --> B{"passes the policy?"}
  B -- no --> H1["held: below the policy"]
  B -- yes --> S{"reached the status?"}
  S -- no --> H3["held: waiting for the status"]
  S -- yes --> C{"today's limit left?"}
  C -- no --> H2["held: daily limit"]
  C -- yes --> D["issue created"]
  H1 --> R["release job every 2 minutes"]
  H2 --> R
  H3 --> M["moved to the status"]
  M --> B
  H3 --> R
  R --> E{"finding or policy changed,<br/>or a new day?"}
  E -- yes --> B
  R --> X{"finding closed or<br/>already ticketed?"}
  X -- yes --> Z["hold dropped"]
  R --> F{"create failed?"}
  F -- yes --> G["held: create failed,<br/>tried again after an hour"]
```

- A held finding shows **Not sent to Jira** with the reason next to its
  tickets, and people who may create tickets can choose **Create anyway**.
- A finding waiting for a status is re-checked as soon as a person moves it,
  so its issue is created then, once, within the daily limit. Moves made
  elsewhere (a Jira webhook, a retest) are picked up by the release job.
- The release job re-checks at most 200 holds per run, most severe first,
  and never creates more than the daily limit. Loosening the policy
  therefore files the backlog over the following days; the policy preview
  shows how many findings it would release.
- Tightening the policy never closes or changes issues that already exist.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| No connected Jira or GitHub connection | The create is refused (400) | Connect the tracker and test the connection |
| The finding is below the create policy | Console: "Automations would not create this one. You can." API: 409 `TICKET_BELOW_THRESHOLD` | Create it anyway, or leave it |
| Jira did not answer in time | The dialog says the ticket may exist | Look in Jira before you try again |
| The outbound check refuses the finding | 403 `TICKET_EGRESS_REFUSED` with the reason | Pentest findings: create tickets from the campaign. TLP: change the campaign or the tracker limit |
| No project, routing rule or default project | The create is refused | Set a default project on the connection |
| Jira refuses the issue (a required field) | An error naming the fields; the issue type row shows them | Map the fields in a ticket field mapping, or pick another issue type |
| The tracker is unreachable or times out (30 s) | The create fails; an automation step fails | Try again: the marker prevents a second issue |
| The duplicate lookup fails | The create is refused | Try again later |
| An automatic create from a held finding fails | Held: create failed | Fix the cause; it is tried again after an hour |

## Security

- **Credentials.** The API token is stored encrypted (AES-256-GCM with the
  install's encryption key) and never returned. Changing the base URL to
  another host needs the credentials again, so a stored token never follows
  a new destination.
- **Outbound address checks.** The tracker URL is checked when saved, and
  every connection refuses loopback, link-local and cloud metadata addresses,
  also after a DNS change. A private address, for example of a self-managed
  Jira, works only when the platform operator opened its range
  ([Private networks](../../console/settings.md#private-networks)). Calls time
  out after 30 seconds.
- **Untrusted text.** Finding text often comes from the scanned system.
  Secrets are redacted first, then the text is encoded for the tracker's
  format: Jira descriptions go into a block the text cannot close, GitHub
  bodies into code blocks, links are defanged, control and bidi characters
  are removed and lengths are capped. Scanner text cannot add links,
  mentions or images to a ticket.
- **Organization isolation.** The connection, the finding, the policy and
  every hold belong to your organization; another organization's
  connection is never used, even by id.

## Related

- [Ticketing settings](../../user-guide/10-settings-and-integrations.md#ticketing)
- [What a ticket may contain](../../user-guide/10-settings-and-integrations.md#what-a-ticket-may-contain)
- [Which findings become Jira issues automatically](../../user-guide/08-mobilization.md#which-findings-become-jira-issues-automatically)
- [Jira issue types](../../user-guide/08-mobilization.md#jira-issue-types-for-findings-tasks-and-campaigns)
- [Outbound ticketing API](../../api/webhooks.md#outbound-ticketing)
- [Ticket two-way sync](ticket-sync.md)
