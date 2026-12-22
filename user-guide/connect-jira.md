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

1. TOC
{:toc}

## Who can do it

| Task | Permission |
|---|---|
| Connect Jira, configure it, set **When to create issues**, the **Inbound webhook** and ticket field mappings | `integrations:manage` (owners and administrators) |
| See the connections | `integrations:read` |
| Create a Jira ticket from a finding | `findings:write`, and the finding in your data scope |
| Link an existing Jira issue to a finding | `findings:write` and `findings:fix_apply` |

Connecting Jira, saving **Configure** and setting the webhook secret ask for a
recent sign-in. Connecting and changing the stored credentials also need
two-factor authentication on your account.

## Before you start

- A Jira Cloud site, such as `https://jira.example.com`.
- A Jira account for OpenCTEM to act as. It must be able to browse the target
  projects, create issues in them and move their issues between statuses.
  Use a dedicated account rather than a person's.
- An API token of that account: in Atlassian, **Account settings > Security >
  API tokens > Create API token**. OpenCTEM signs in with the account's email
  address and this token.
- The key of the project where issues land by default, for example `SEC`.
- Your OpenCTEM address must be reachable from Jira if you want Jira status
  changes to come back (step 5).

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

When it worked, the toast says "Security remediation connected" (your
connection name) and the row shows the connection as connected. If the site
answered with an error, the connection is saved but not connected ("... was
saved but could not connect", with the reason): fix the cause, then use **Test connection** in the row's menu, or
**Update API token** to enter a new token (**Save and test**).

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
   High, Medium is Medium, Low is Low and Info is Lowest.
4. **Bidirectional status sync**: off by default. Turn it on to move the
   linked Jira issue when a finding's status changes. Changes made in Jira
   come back through the webhook (step 5) whether this is on or off.
5. **Outbound status names**: the Jira status each finding status moves the
   issue to, when your workflow does not use the stock names. Blank keeps the
   default: new and confirmed to **To Do**, in progress to **In Progress**,
   fix applied and resolved to **Done**.
6. **Inbound status mapping**: Jira statuses that should move findings, for
   example a custom `Shipped` status. A Jira status can set only confirmed,
   in progress or fix applied: a ticket can claim a fix, never close a
   finding or accept a risk.
7. Click **Save**. The toast says "Ticketing settings saved".

**Routing rules** in the row's menu send issues to other projects by
severity, asset scope, asset criticality or finding tags. The rules are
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
severity. To fill custom fields or map statuses per project and issue type,
open **Organization settings > Integrations > Ticket field mapping**, create a
draft for the Jira site, project, issue type and what it maps (findings or
remediation tasks), then publish it. Publishing asks for a recent sign-in.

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

1. Open the row's menu and choose **Inbound webhook**.
2. Copy the **Webhook URL**
   (`https://<your OpenCTEM address>/hooks/jira-integrations/<connection id>`).
3. Click **Generate a secret** and copy it now: it is not shown again. Or
   paste the secret Jira generated into **Or enter the secret from Jira**
   (at least 16 characters, no spaces) and click **Save secret**.
4. In Jira, open **System > WebHooks > Create a WebHook**, paste the URL and
   the secret, and select the **Issue updated**, **Issue deleted**,
   **Comment created** and **Comment updated** events.

Until a secret is set, every delivery is refused. **Generate a new secret**
replaces it, and the old one stops working at once.

## 6. Create a ticket

On a finding, choose **Create Jira ticket**. Leave **Project** blank to use
the default project or a routing rule, or type a project key; the **Issue
type (optional)** overrides the configured one. Click **Create ticket**.

When it worked, the toast says "Created SEC-123" and the issue is listed
under the finding's tickets with a link to Jira. A finding below the create
policy asks first ("Below the create policy"); **Create anyway** files it and
the audit log records it. A finding already linked to an issue in that
project returns the existing issue instead of a second one.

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
| A finding's status change does not move the Jira issue | **Bidirectional status sync** is off, or the Jira workflow does not have the status named in **Outbound status names**. |
| Moving the issue in Jira does not move the finding | The webhook has no secret, an old secret, or another connection's secret, so deliveries are refused. Set the secret again in **Inbound webhook** and in Jira. A Jira status that is not mapped changes nothing. |
| Jira "Won't Do" or "Duplicate" does not close the finding | By design: a false positive, an accepted risk or a duplicate needs a person's decision in OpenCTEM. |

## Security notes

- The API token is stored encrypted and never shown again. Use a dedicated
  Jira account with access to the target projects only.
- Every issue passes an outbound check: secrets are never sent (only their
  location), findings that expose data send only severity, status and
  location, and pentest findings follow the campaign's TLP.
- Each connection has its own webhook URL and secret. Deliveries without a
  valid signature, replays and deliveries more than an hour old are refused.
- A Jira status can claim a fix or start work; it can never resolve a
  finding, mark it a false positive or accept a risk. A fix claimed from Jira
  is verified by a retest or a later scan.
