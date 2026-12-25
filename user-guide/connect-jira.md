---
title: Connect Jira
parent: User guide
nav_order: 10.3
description: Step by step, connect Jira Cloud, choose where issues land, decide when automations file them, and keep statuses in step both ways.
---

# Connect Jira
{: .no_toc }

See how it works: [Creating tickets](../how-it-works/remediation/tickets.md), [Ticket two-way sync](../how-it-works/remediation/ticket-sync.md).

Setting up the Jira project itself (issue types, workflow, fields, roles and
automation)? Start with [Run CTEM in Jira](../jira/index.md).

Connect a Jira Cloud site so findings, remediation tasks and campaigns become
Jira issues linked back to OpenCTEM, and so a status change on either side
moves the other.

{: .note }
> **Jira Cloud needs v0.35.1 or later to create tickets.** In v0.35.0 and earlier,
> creating a ticket and **Find a Jira issue or epic** fail, because Jira Cloud
> removed an address they used.

1. TOC
{:toc}

## Who can do it

| Task | Permission |
|---|---|
| Connect Jira, configure it, set **When to create issues**, the **Inbound webhook**, ticket field mappings, and the two change switches | `integrations:manage` (owners and administrators) |
| See the connections | `integrations:read` |
| Create a Jira ticket from a finding | `findings:write`, and the finding in your data scope |
| Link an existing Jira issue to a finding | `findings:write` and `findings:fix_apply` |

Connecting Jira, saving **Configure** and setting the webhook secret ask for a
recent sign-in. Connecting and changing the stored credentials also need
two-factor authentication on your account.

## Before you start

- A Jira Cloud site, such as `https://jira.example.com`.
- A Jira account for OpenCTEM and its API token, which takes a Jira
  administrator a few minutes: see
  [The Jira account for OpenCTEM](#the-jira-account-for-openctem).
- The key of the project where issues land by default, for example `SEC`.
- Nothing has to be reachable from the internet. From v0.36.1 OpenCTEM can ask
  Jira for changes itself; a webhook is optional (step 5). In v0.35.x Jira
  changes come back only through a webhook.

## 1. Connect the site

1. Open **Organization settings > Integrations > Ticketing**.
2. Click **Connect Jira**.
3. Fill in:
   - **Connection name**, for example `Security remediation`;
   - **Jira base URL**, for example `https://jira.example.com`;
   - **Atlassian account email**, the account the token belongs to;
   - **Default project key (optional)**, for example `SEC`;
   - **API token**, the token from Atlassian.
4. Click **Connect**.

When it worked, the toast says "Security remediation is connected" (your
connection name). If Jira refuses the e-mail or token, the connection is saved
but not connected: fix the cause, then use **Test connection** in the row's
menu, or **Update API token** to enter a new token (**Save and test**).

From v0.36.1 the test proves the login: it asks Jira who the account is. With a
default project set, it also checks that the account can see the project,
create issues, add comments and move issues, and names a missing right. If Jira
does not answer, the connection says "Not checked yet, Jira did not answer" and
is tested again by itself.

{: .warning }
> **After you upgrade to v0.36.1, choose Test connection once on each Jira
> connection.** An earlier "connected" did not prove the e-mail or token.

### Whether a connection works

From v0.36.1 the list shows one state for each connection, with the cause under
it when something is wrong:

| State | What it means | Do this |
|---|---|---|
| **Working** | The login was proven in the last 24 hours and nothing is wrong | Nothing |
| **Needs attention** | For example a right is missing, or Jira refused a ticket because of a field | Fix what the cause names |
| **Not working** | Jira refuses the login, or the token cannot be read | **Update API token** |
| **Not checked yet** | No test has proven the login | **Test connection** |
| **Not checked lately** | The last proof is older than 24 hours | **Test connection**, if you want to be sure |
| **Disconnected** | Someone chose **Disconnect and keep history** | Nothing; the issue links are kept |

A good test, a created ticket or an answer to reading changes counts as a proof.

### The page of a connection

From v0.36.3 the name of a Jira connection opens its page. It answers, line by line, whether the
login, the rights in the default project, changes in both directions and the last ticket work, with
one button to fix each problem. **Check now** tests the connection again. It also lists the projects
tickets go to, what Jira receives there and the field mapping. People who may only read see every
line without the buttons.

## 2. Configure the connection

Open the row's menu and choose **Configure**:

1. **Default project**: pick a project from your Jira projects. If the list
   cannot be read, type the project key. Issues land here when the request
   names no project and no routing rule matches.
2. **Issue types**: choose the Jira issue type for **Findings**,
   **Remediation tasks** and **Campaigns (epic)**. Saving checks the choices
   with Jira: the type must exist in the project, must not be a sub-task type,
   and every field Jira requires must be filled by OpenCTEM. A type with
   required custom fields needs a ticket field mapping (step 3). **Use ...**
   applies the suggested type; **Default** keeps Bug, Task or Epic. Each type
   keeps its own workflow and its own mapping. If Jira refuses a ticket later
   (a field became required, a type was removed), the row shows the refused
   fields until the next ticket succeeds.
3. **Ticket defaults & mapping**: the **Default priority** and the
   **Severity → Jira priority** grid. By default Critical is Highest, High is
   High, Medium is Medium, Low is Low and Info is Lowest. From v0.36.1 a new
   ticket takes its priority from the finding's priority class while this grid
   and the default are unchanged (see [Map fields](#3-map-fields-optional)).
4. **Outbound status names**: the Jira status each finding status moves the
   issue to, in projects without a field mapping. Blank keeps the default: new
   and confirmed to **To Do**, in progress to **In Progress**, fix applied and
   resolved to **Done**.
5. **Inbound status mapping**: Jira statuses that should move findings, for
   example a custom `Shipped` status. A Jira status can set only confirmed,
   in progress or fix applied: a ticket can claim a fix, never close a
   finding or accept a risk.
6. Click **Save**. The toast says "Ticketing settings saved".

### What OpenCTEM writes to existing tickets

From v0.36.1 the row's menu has **Changes to Jira**, with two switches that
count for every project of the connection. Both are off until you turn them on.

- **Finding moves, ticket follows**: a ticket moves when its finding moves, as
  the field mapping of its project says, or by the status names above. Off
  stops every move and its comment.
- **Check results as comments**: comments when a retest or a scan finds the
  finding fixed, or sees it again.

On a connection from before v0.36.1, the upgrade keeps what happened before.
If tickets moved only in projects with a field mapping, the dialog says so, and
**Same everywhere** makes the other projects follow too. In v0.35.x the
matching setting is **Bidirectional status sync** under **Configure**.

**Routing rules** in the row's menu send issues to other projects by
severity, asset scope, asset criticality, finding tags or asset group. The rules are
checked from the top and the first match wins. From v0.32.0 one route table can
also send issues across several Jira sites, through the API: see
[One route table across Jira sites](../how-it-works/remediation/tickets.md#one-route-table-across-jira-sites).

The routing rules dialog also offers conditions to route by, each with the open
findings it matches: critical and high findings, findings on external, cloud,
partner, vendor or unmanaged assets, and findings on critical assets. **Use**
adds the rule and you pick the project. A condition an existing rule already
uses is left out.

## 3. Map fields (optional)

Without a mapping, an issue gets the built-in fields: summary, description,
priority from severity, and the labels `openctem`, `security` and the
severity. From v0.36.1 the priority comes from the finding's priority class
(P0 Highest, P1 High, P2 Medium, P3 Low) while the **Severity → Jira priority**
grid and **Default priority** are unchanged; if you edited them, or the finding
has no priority class, the grid is used. Tickets that exist are not touched.

To fill custom fields or map statuses per project and issue type, open
**Organization settings > Integrations > Ticketing** and click the connection's
**Field mapping** button (in v0.35.x: **Ticket field mapping** in the settings
menu). With one mapping it opens; with several, pick one or **New mapping**;
with none, it starts a new one with the site and default project filled in.
Create a draft for the Jira site, project, issue type and what it maps
(findings or remediation tasks), then publish it. Publishing asks for a recent
sign-in. A mapping set up with a suggestion or a preset fills Jira's Priority
from the priority class; a finding with no class yet is sent without it, so Jira
applies the project's own default.

When you create a draft, the form opens with a **Suggested** list of the Jira
projects your ticketing integrations already send findings to (the default
project and each routing rule's project) that have no field mapping yet.
**Use** fills the site and the project; you pick the issue type. Nothing is
saved until you save it.

To open a mapping later, click its card on the list (the whole card opens the
editor). The card shows whether it is a draft that was never published, a
published version, or a published version with changes not yet published.

In the editor, every Jira field of the issue type shows one state, and the
check runs again after each change:

- **Mapped**: a row fills it; the field shows its source (for example
  "← finding.severity").
- **Set automatically**: the project, the issue type, the summary (the
  finding's title, cut to 255 characters at a word boundary, until you add a
  row) and fields Jira fills with a default ("Jira default: Medium").
- **Needs you**: a required field that would reach Jira empty. Jira refuses an
  issue without it, so the mapping cannot be published until it has a source.
  **Map** applies the suggested source when one fits, or lets you pick one.
- **Worth adding**: an optional field with a strong suggestion.
- **Optional**: not required and not mapped.

Above the list, "N fields need you" names every required field without a
source and offers its fix. Each suggestion says where the value comes from and
why; choice fields also say how many values matched. Accept one, change it, or
accept them all at once.

A required field whose only source is above the mapping's data level (for
example the full description when the level is "summary") also needs you.
Nothing is sent silently. Choose one of three fixes:
**Use the description template** (built only from data the summary level
allows), **Send more data** (raises the level after a confirmation that lists
every value Jira will also receive) or **Pick another source**. The data level
is enforced on the server when an issue is created.

**Map the done statuses.** A new mapping reads each done status on its own.
Only a status whose name clearly means fixed ("Done", "Fixed", "Resolved")
claims a fix. "False Positive" and "Risk Accepted" open a request that another
person decides, and a duplicate only tells a person. A done status with an
unclear name, such as "Closed", has no rule until you choose one on the
**Status** tab; until then, moving an issue to it changes nothing in OpenCTEM and
leaves one note on the issue. A mapping you saved before v0.35.0 keeps its
rules; **Check** warns when it counts every done status as a fix.

**Check**, **Reload from Jira** and **Publish** are in the toolbar. Export,
import, dry run, discarding the draft and deleting are in **More actions**.

## 4. Decide when automations file issues

Open the row's menu and choose **When to create issues**. It limits what
automations file; people can still create an issue for any finding after
confirming.

- **Severity at least** (default Medium) or **Or priority class at least**
  (default P2, or **Not used**): a finding passes when either passes.
- **Always for known exploited (KEV)**: a finding in the KEV catalog always
  passes.
- **Create the issue**: the finding status at which the issue is filed.
  **As soon as found (New)** is the default. **After triage (Confirmed)** waits
  until a person has confirmed the finding; **When a fix is under way (In
  progress)** waits until work on the fix has started. A finding that is
  already past the chosen status passes too.
- **Daily limit**: the most issues automations may create per day (UTC);
  default 200, at most 10000, and `0` means no limit. The rest wait for the next day, most severe first.

A finding must pass the severity, priority class or KEV rule **and** have
reached the chosen status. One that passes but has not reached the status
waits, and its issue is created right after it is moved to that status. The
dialog counts these findings (for example **Waiting for triage: 4**).

**Preview** counts how many findings first seen in the last 30 days would get
an issue, and how many held findings would be created after saving. Click
**Save** ("Policy saved").

A finding an automation held shows **Not sent to Jira** with the reason
(below the create policy, waiting for a status, today's limit reached, or the
last attempt failed) and a **Create anyway** button, which asks for a
confirmation and is recorded in the audit log. A person can create the
issue at any status. A held finding gets its issue by itself when its severity
or priority rises above the policy, when it is added to KEV, or when you loosen
the policy.

The policy only reduces noise: tightening it never closes an issue that already
exists, the sharing limits (TLP) still apply to every issue, and issues for
campaigns and remediation tasks are always created when someone asks for them.

## 5. Bring Jira status changes back

From v0.36.1 there are two ways, and you can use both.

**Without a webhook.** At the bottom of the **Ticketing** page, in **Changes
from Jira**, turn on the switch for the connection and confirm **Turn on**.
OpenCTEM then asks Jira every 2 minutes for moves of linked tickets. Changes
made before you turned it on are not taken over. The line under the switch says
when Jira last answered, or what is wrong and what to do (for example "Jira
refuses the login. Update the API token.").

**With a webhook** (faster; a Jira administrator creates it, and your OpenCTEM
address must be reachable from Jira). With a working webhook OpenCTEM still
asks every 15 minutes, as a safety net.

1. Open the row's menu and choose **Inbound webhook**.
2. Copy the **Webhook URL**
   (`https://<your OpenCTEM address>/hooks/jira-integrations/<connection id>`).
3. Click **Generate a secret** and copy it now: it is not shown again. Or
   paste the secret Jira generated into **Or enter the secret from Jira**
   (at least 16 characters, no spaces) and click **Save secret**. Saving a
   secret turns **Changes from Jira** on.
4. In Jira, open **System > WebHooks > Create a WebHook**, paste the URL and
   the secret, and select the **Issue updated**, **Issue deleted**,
   **Comment created** and **Comment updated** events.

Until a secret is set, every delivery is refused. **Generate a new secret**
replaces it, and the old one stops working at once. While **Changes from Jira**
is off, deliveries change nothing and the line says that Jira sends changes.

Each Jira change is applied once, in order, whichever way it arrives. A ticket
never closes a finding. Moves that OpenCTEM made itself are not applied again.

## 6. Create a ticket

On a finding, choose **Create ticket**. From v0.36.1 the **Create Jira ticket**
dialog opens with the project and issue type your rules choose, lists only the
projects that tickets go to, and shows what Jira receives (**Title only**, **Key
facts** or **Full text**). Click **Create ticket**: one click is enough, also for
a finding below the create policy (the dialog says that automations would not
create it, and the audit log records it). A finding that may not be sent shows
the reason instead. A finding that already has a ticket shows it first.

In v0.35.x, leave **Project** blank to use the default project or a routing
rule, or type a project key, and confirm **Create anyway** for a finding below
the policy.

When it worked, the toast says "Created SEC-123" and the issue is listed under
the finding's tickets. From v0.36.1 a finding that already has a ticket in a
project still used for tickets gets that ticket back, also after you change the
default project.

## The Jira account for OpenCTEM

OpenCTEM works in Jira as an ordinary Jira user that belongs to no person, for
example "OpenCTEM". It is not an OpenCTEM account, and it is not an
administrator.

Why its own account:

- Tickets do not stop when somebody leaves the company.
- The ticket history shows what the machine did and what a person did.
- It can reach one project only.

A person's own token also works, but then every ticket and move carries that
person's name, tickets stop when the account is closed, and OpenCTEM can do
everything that person can do in Jira.

The account needs access to Jira, so it counts as one user on your Jira bill.
An Atlassian *service account* does not work with this release: its tokens need
scopes and another address than your Jira site.

### The rights it needs

Start with the first two rows. They are enough to create tickets. Add a row
only when you use the feature.

| Jira permission (older name) | What OpenCTEM does with it | Needed |
|---|---|---|
| **Browse spaces** (Browse Projects) | Lists the project, reads its ticket types, statuses and tickets, and looks for a ticket it already created | always |
| **Create work items** (Create Issues) | Reads which types and fields a new ticket has, and creates tickets | always |
| **Transition work items** (Transition Issues) | Moves a ticket when the finding, remediation task or campaign changes | when tickets follow OpenCTEM: **Finding moves, ticket follows** (v0.35.x: **Bidirectional status sync**), a published field mapping with statuses, or tickets for remediation tasks and campaigns |
| **Add comments** (Add Comments) | Writes the note that comes with a move, and says why a move made in Jira was not applied | when tickets follow OpenCTEM, or findings follow the ticket (step 5) |
| **Resolve work items** (Resolve Issues) | Sets the resolution, such as Fixed, when it closes a ticket | only if a field mapping sets a resolution |
| **Schedule work items** (Schedule Issues) | Fills **Due date** when it creates a ticket | only if a field mapping fills the due date |
| **Assign work items** (Assign Issues) | Gives new tickets to one fixed Jira account | only if a field mapping's Assignee row has a **Fallback account id**. That account needs **Assignable user** |
| **Set work item security** (Set Issue Security) | Sets a security level when it creates a ticket | only if a field mapping fills the security level |

These need no further right:

- **Status changes and comments made in Jira.** They arrive through the
  webhook, or, from v0.36.1 with **Changes from Jira** on, the account reads
  them. **Browse spaces** is enough.
- **Linking an existing ticket.** OpenCTEM only reads that ticket. It does not
  create Jira links, so **Link work items** is not needed.

In a **team-managed** project there is no permission scheme: add the account to
the project with the **Member** role. Jira's Free plan does not let you change
project permissions or roles.

### What it must not have

- **Administer Jira**, or membership of an administrators group.
- **Administer spaces** (Administer Projects).
- **Edit work items**, **Delete work items** and **Move work items**. OpenCTEM
  fills fields only when it creates a ticket, and never deletes one.
- Access to other projects. New users often join a default group that can open
  many projects, so check what the account sees after you create it.

### Traps

| Trap | What happens | Do this |
|---|---|---|
| **Security levels** on tickets | OpenCTEM creates a ticket and then cannot see it. It cannot move it, and its daily check may take it for deleted and remove the link | Add the account to every level its tickets can get, first of all the default one |
| **Buttons limited** to a role, a group or the assignee | Jira hides the button from the account, so the ticket stays where it is | Put the account in that role or group. It is never the assignee, so do not limit a button it needs to the assignee |
| **Required fields** on the create screen | Jira refuses the ticket | Fill them with a [field mapping](#3-map-fields-optional) |
| **Required fields** on a button | Jira refuses the move. OpenCTEM sends a short comment, and a resolution when the mapping has one | Remove the rule for this button, or move these tickets by hand |
| **Priority or Labels missing** on the create screen | Without a field mapping OpenCTEM sends both, and Jira refuses the ticket | Add the two fields, or publish a field mapping without them |
| **Hidden e-mail addresses** in Jira profiles | Nothing breaks. OpenCTEM does not match Jira accounts with its own users, so it cannot assign a ticket to the finding's assignee | Assign the ticket in Jira |

### Create the account and its token

1. In Atlassian Administration, a Jira administrator invites a new user with a
   shared mailbox your team can read, for example `openctem@example.com`, and
   gives it access to Jira.
2. The administrator gives it the rights above in your one project. A project
   role made for it keeps this easy to see and to remove.
3. Sign in to Atlassian as this account. Turn on two-step verification and turn
   off its e-mail notifications.
4. Open **Account settings > Security > API tokens** and choose **Create API
   token**, the kind **without** scopes. A token with scopes does not work with
   this release.
5. Give it a name and an end date. Jira allows 1 to 365 days.
6. Copy the token into your password manager. Jira shows it once.
7. Put a reminder in your team's calendar two weeks before the end date.
   OpenCTEM does not warn you before a token ends.

Then [connect the site](#1-connect-the-site).

**To change the token:** create the new one in Atlassian, choose **Update API
token** in the connection's menu in OpenCTEM, enter it and click **Save and
test**. Open **Configure** and see that your project is listed. Then revoke the
old token in Atlassian.

**If the token leaks:** revoke it in Atlassian first. Tickets stop until you
save a new one, and that is fine. Then create a new token, enter it as above,
and look through the recent changes of the account in Jira for anything
OpenCTEM would not do.

### Text for your Jira administrator

Copy this, fill in the project and delete the lines you do not need:

```text
Subject: Jira account for OpenCTEM

Hello,

our security team uses OpenCTEM to track security findings. It should create
tickets in the Jira project <PROJECT KEY>. Please help us with this:

1. Create a user that belongs to no person, named "OpenCTEM", with the e-mail
   address <SHARED MAILBOX>, and give it access to Jira.
2. In the project <PROJECT KEY> only, give it:
   - Browse spaces (Browse Projects)
   - Create work items (Create Issues)
   And, because tickets should follow the finding:
   - Transition work items (Transition Issues)
   - Add comments
   And, because we fill these fields:
   - Resolve work items (Resolve Issues): resolution
   - Schedule work items (Schedule Issues): due date
3. If the project uses security levels, add the user to the default level.
4. If buttons in the workflow are limited to a role or group, add the user to
   it, and tell us which buttons ask for a required field.

Please do not give it: administrator rights in Jira or in the project, the
right to edit, delete or move tickets, or access to other projects.

Please send us: the Jira address, the project key, the name of the ticket type
we should use, and the fields a new ticket must have.

No app is installed, and no other project changes.
```

### Check that the rights are right

From v0.36.1, **Test connection** proves the token and checks the rights in the
default project. For everything else (and on v0.35.x, where a connected state
only says that the Jira site answered), check these in order:

| Do | Right when | If not |
|---|---|---|
| Open **Configure** and look at **Default project** | Your project is in the list, and no other | "Couldn't list projects from Jira": the e-mail or token is wrong, or **Browse spaces** is missing. Other projects in the list: the account sees too much |
| Choose the **Issue types** and click **Save** | "Ticketing settings saved" | The types cannot be read: **Create work items** is missing. Required fields are named: map them |
| Create a ticket from a test finding | "Created SEC-123" | If the two checks above passed, look at required fields and at Priority and Labels on the create screen |
| Open that ticket in Jira | Reporter is the OpenCTEM account | You used another account's token |
| If tickets follow the finding: change the finding's status | The ticket moves and gets a comment | A comment without a move: the workflow has no such button for the account. Nothing at all: a field mapping finds no way to the status it names, or **Transition work items**, **Add comments** or a security level is missing |

## Troubleshooting

| What you see | Cause and fix |
|---|---|
| "Atlassian account email is required" or "Jira base URL is required" | Fill in the field. Jira Cloud signs in with the email and the API token together. |
| `base_url: ...` when connecting | The URL is not an allowed address: use the `https://` address of your Jira Cloud site. |
| `403 MFA_ENROLLMENT_REQUIRED` "Set up two-factor authentication before creating credentials." | Set up two-factor authentication on your account, then connect again. |
| "... was saved but could not connect: ..." | The site refused the email and token or could not be reached. Check the URL and the account, then **Update API token** and **Save and test**. |
| `INTEGRATION_AUTH_FAILED` "The integration's stored credentials are invalid or expired." | The token was revoked or expired: **Update API token**. |
| "Couldn't list projects from Jira — enter the project key manually." | The account cannot list projects. Type the key, or give the account access to the project. |
| "No project specified and no default project is configured." | Set the **Default project** under **Configure**, or type a project key when creating. |
| "Jira refused the last ... issue because of: ..." on **Issue types** | The issue type has required fields OpenCTEM does not fill. Choose another type, or map those fields in a ticket field mapping. |
| `403 TICKET_EGRESS_REFUSED` | The outbound check refused the finding: create pentest findings' tickets from their campaign; a campaign above the tracker TLP limit is never sent. See [What a ticket may contain](10-settings-and-integrations.md#what-a-ticket-may-contain). |
| Findings get no issue from an automation | The finding is held: it shows **Not sent to Jira** with the reason. Change **When to create issues**, or use **Create anyway**. |
| A finding's status change does not move the Jira issue | **Finding moves, ticket follows** under **Changes to Jira** is off (v0.35.x: **Bidirectional status sync**), or the Jira workflow does not have the status named in **Outbound status names**. |
| Moving the issue in Jira does not move the finding | **Changes from Jira** is off; or the line under it names a problem. With a webhook only: it has no secret, an old secret, or another connection's secret, so deliveries are refused. Set the secret again in **Inbound webhook** and in Jira. A Jira status that is not mapped changes nothing. |
| Jira "Won't Do" or "Duplicate" does not close the finding | By design: a false positive, an accepted risk or a duplicate needs a person's decision in OpenCTEM. |

## Security notes

- The API token is stored encrypted and never shown again. It can do what its
  Jira account can do, so
  [keep that account small](#the-jira-account-for-openctem).
- Every issue passes an outbound check. A leaked secret never sends its value,
  masked preview, snippet, fingerprint or description. A finding that exposes
  data never sends its title, description or fix guidance, and is titled "Data
  exposure finding". Other facts such as severity, status, asset and location,
  and fields a field mapping names, are still sent. Pentest findings follow the
  campaign's TLP.
- Each connection has its own webhook URL and secret. Deliveries without a
  valid signature, replays and deliveries more than an hour old are refused.
- A Jira status can claim a fix or start work; it can never resolve a
  finding, mark it a false positive or accept a risk. A fix claimed from Jira
  is verified by a retest or a later scan.
