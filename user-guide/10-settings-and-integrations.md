---
title: Settings and integrations
parent: User guide
nav_order: 10
---

# Settings and integrations

See how it works: [Creating tickets](../how-it-works/remediation/tickets.md), [Ticket two-way sync](../how-it-works/remediation/ticket-sync.md), [Notification delivery](../how-it-works/remediation/notifications.md), [Outgoing webhooks](../how-it-works/remediation/outgoing-webhooks.md), [SIEM ingest](../how-it-works/integrations/siem-ingest.md).

**Organization settings** (in the sidebar footer, and in the menu under your
avatar) is where you shape the platform to your organization: its details, how it
is protected, who may sign in, the policies it applies, how scanning is set up, and
how it connects to your other tools. Inside the settings area the sidebar is
replaced by the settings rail, with a link back to the app at its top. Your own
account (profile, password, two-factor, theme and language) is not here: it is
under **Account settings** in the same menu, see
[Your account](01-getting-started.md#your-account).

| Group | Pages |
|---|---|
| You | Membership, Notifications, Activity, My connected AI apps: your place in this organization, see [Your account](01-getting-started.md#your-account) |
| Organization | General, Modules, Usage and limits, Approval rules: who decides false positives and accepted risks |
| AI | AI settings, Who can use AI, When AI has to ask, Knowledge, Outside AI apps (MCP). See [What your AI app can do](what-your-ai-app-can-do.md) |
| People | Members, Teams, Roles, Service accounts, API keys, Directory sync (SCIM). See [Team and access](02-team-and-access.md) |
| Security | Sign-in (with the **Sign-in** and **Joining** tabs), Security overview, Audit log, Support access |
| Findings and assets | Finding lifecycle, Branch status, Leaked credentials, SLA policies, Pentest methodology. **Risk and threats**: Risk scoring, Vulnerability matching, Emerging threats, License policy. **Assets**: Asset sources, Asset lifecycle |
| Scanning | Scope policy, Scan approval, Scan windows, Sensor job safety, Scan identification, Scan profiles |
| Tools and sensors | Tools, Tool defaults, Tool capabilities, Sensor releases, Proxies. **Detection content**: Content catalog, Scanner templates, Detection rules, Wordlists. **Scanner content**: Content freshness, Template source credentials, Tool source keys |
| Integrations | All integrations, Source control, Vulnerability scanners, Ticketing (field mapping is inside it from v0.36.1), Import mappings, Notification channels, Event forwarding |

In the menu, a page of an open group can have a shorter name: **Scope policy** is **Scope** under **Scanning**. The title of the
page and the search use the full name.

The rail is grouped by the task a page serves, so a page sits next to the others
you use for that task. Only the rail, the settings overview and the command
palette follow this grouping: almost every page keeps its address, permission and
module gate. The pages that were merged keep working from their old addresses:
`/settings/authentication`, `/settings/domains`, `/settings/trusted-organizations`
and `/settings/sso-approvals` open **Sign-in**, and `/settings/finding-approvals`
opens **Approvals**. **Wordlists** (`/settings/scanning/wordlists`) is described in
[EASM](../scanning/easm.md), and **Emerging threats** (`/settings/emerging-threats`)
is on the same rail.

Pages that depend on a module or a limit appear only when it applies: for
example **Usage and limits** is listed only while a limit applies to your
organization, and a page whose module is off is hidden.

### Find a setting

The settings overview (`/settings`) starts with a search box and **Needs
attention** (the security overview in brief), then lists the page names of each
group (a page's one-line description shows on hover and is searched); the settings
rail has the same search. Both find pages and the settings inside them: typing `ip allowlist`, `2fa` or
`interactsh` lists the page and the setting (for example **Sign-in ›
IP allowlist**). Opening a setting goes to its page, scrolls to it and outlines
it for a moment. The command palette (<kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>K</kbd>)
finds the same pages and settings. A setting's address (for example
`/settings/sign-in#ip-allowlist`) can be shared.

### Save changes

On a settings form, a bar appears at the bottom of the page as soon as you
change something: **Discard** puts back the saved values, **Save changes** (or
<kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>S</kbd>) saves them. Leaving the page with
unsaved changes asks first. A switch that applies at once (no Save) says so next
to it. A change that weakens protection (for example two-factor no longer
required, an emptied IP allowlist, or scan jobs allowed to use callbacks) is
listed and confirmed before it is saved. Security pages show who changed them
last, with a link to the audit log.

Loosening a protection needs a recent sign-in, is audited at high or critical
severity and tells every owner and administrator, while tightening needs none.
This covers the asset lifecycle (turning it on, a shorter stale threshold or
grace period, running while an integration is unhealthy, fewer excluded source
types), the CTEM cycle coverage requirement (turned off), the attack-surface
monitoring settings (a monitor, enrichment or the digest turned off, a longer
interval or reappear window, web screenshots on), scan approval (lowering strict,
on, off, or loosening an enforcing rule) and finding approvals.

Almost every create, edit and delete action here is hidden or disabled according
to your permissions. Administrative changes usually need the **Owner** or
**Admin** role, or permissions such as `team:update`.

## Organization

### General

**Organization settings › Organization › General** (`/settings/general`) has two tabs:

- **General**: the **Organization information**: the logo (hover to upload; it
  stays unsaved until you save), the **Organization name**, **Name in the web address** and
  **Website**.
- **File storage**: where uploaded files such as pentest evidence are stored:
  **Local filesystem**, **Amazon S3** or **MinIO (S3-compatible)**, with the
  bucket name, region, endpoint (for MinIO, for example
  `https://minio.example.com:9000`), access key and secret key. Only
  administrators can change it.

![The General settings of the organization: name, logo, web address and time zone, and file storage]({{ site.baseurl }}/assets/images/user-guide/settings-general.png)
*Figure: Organization settings, General.*

The page saves with the bar at the bottom (see [Save changes](#save-changes)).
Without permission the fields are locked and say why. Only the owner can change
the **Name in the web address**, and not while single sign-on is configured (the sign-in
addresses registered at your identity provider use it).

The owner's **Danger zone** at the bottom of the General tab has two actions:

- **Transfer ownership**: opens Members, where you choose the new owner (see
  [Transfer ownership](02-team-and-access.md#transfer-ownership)).
- **Delete organization**: closes the organization for everyone at once and
  deletes everything in it (assets, findings, scans, members, roles, settings and
  its audit log) after **14 days**. Until then nobody can use it: sign-ins, API
  keys, AI assistant tokens, sensors, directory sync, CI and inbound webhooks
  are refused, and scheduled work stops. Any owner can cancel the deletion from
  the sign-in page during those 14 days (see
  [Organization suspended or scheduled for deletion](01-getting-started.md#organization-suspended-or-scheduled-for-deletion)),
  and everything works again as before. User accounts survive and keep their
  other organizations. You confirm by typing the organization's name.

**Time zone** on the General tab is the organization's clock: alert quiet hours, the
daily digest and scan approval hours use it.

To leave an organization, see
[Leave the organization](02-team-and-access.md#leave-the-organization). Each person
sets their own theme and language under
[Preferences](01-getting-started.md#preferences).

### Modules

**Organization settings › Organization › Modules** (`/settings/modules`) turns features on
or off for your organization. A module that is off disappears from the sidebar,
its pages stop opening, its scheduled jobs stop, and its permissions are left
out of the role editor.

- **Always on** lists the core modules. They are required for the platform to
  work and cannot be turned off.
- The other modules are grouped by stage (Scoping, Discovery, Prioritization,
  Validation, Mobilization, Reporting and compliance, Operations and data,
  Scanning), every group open, with how many are on. Search by name or
  description, and use **Show** to list only modules that are on, off or
  unavailable.
- Under each module the page says what it needs and what needs it, for example
  "Requires Scope" or "Required by CTEM cycles".
- Turn modules on or off, then **Save changes** (or **Discard**). Turning a
  module off also turns off the modules that need it: they are marked "Turns off
  with …" on the page, and before saving a preview lists every module that
  changes and what stops (their pages, scheduled jobs and syncs, and the tools AI
  assistants get over MCP). The data is kept and comes back when you turn a
  module on again. Turning a module on also turns on the modules it needs.
- A module this organization does not have, one turned off for the whole
  installation, or one in its read-only period shows a lock and the reason
  instead of a switch you can use. A module running with less than usual shows
  **Degraded**.
- Members who may not change modules see the page read-only. With access to the
  audit log, the page shows who changed the modules last and links to the audit
  log.
- **Reset to defaults** turns every module available to the organization on
  again, after confirmation.

If a page in this guide is missing for your organization, its module is probably
off here.

### Usage and limits

**Organization settings › Organization › Usage and limits** (`/settings/limits`, owners and
administrators) shows the limits that apply to the organization, such as seats,
assets, findings, sensors and API keys, and what it uses. The page is listed
only while a limit applies. Limits are set by a platform administrator; see
[Platform administration](11-platform-administration.md#organizations). A limit
never removes anything: new additions over it are refused.

### AI

**Organization settings › AI › AI settings** (`/settings/ai`, shown while the AI triage module is
on) decides whether this organization's findings may be sent to an AI provider
for triage, and which provider reads them. Everyone with settings access can read
the page; only owners and administrators can change it, and a change needs a
recent sign-in and is recorded in the [audit log](02-team-and-access.md#audit-log)
(never the key). Nothing is sent until **Turn on AI triage for this
organization** is on; turning it on asks you to confirm what is sent. The result
of a triage is a suggestion: nothing on a finding changes without a person.

The page opens on a status strip: whether **AI triage** is on, the **Source** of
the AI (**Platform AI**, **Own provider**, **Off** or **Not set up**),
**This month** (tokens used against the limit), **Automatic triage** and how many
**Masked data kinds** there are. Each tile opens the tab that changes it. The
tab is in the URL (`?tab=`), and a settings search result such as AI data masking
opens the right tab.

| Tab | What it holds |
|---|---|
| **Provider** | The consent to AI triage and the **AI source**, with its connection test. |
| **Use cases** | What each AI result may do and how much data it may see ([use cases](ai-use-cases.md)), and the limits on changes without a person. |
| **Features** | **Automatic triage** and **AI agents**. |
| **Assistant** | From v0.37.0: whether members can [ask questions](ask.md#turn-it-on), what may be sent, how many questions, and how long conversations are kept. |
| **Knowledge** | The sources AI agents cite, for people who may read them (`ai_knowledge:read`). From v0.37.0 a page of its own. |
| **Limits and data** | **Use and limits** (this month's use against the monthly limit, and the highest TLP sent to AI, with a link to the policy) and **Data masking**. |
| **Activity** | The latest AI events from the audit log, for people who may read it. |


- **What is sent** (folded away until you open it) lists the data of one analysis: the finding's title,
  description, severity and score, source and tool, file path and line,
  CVE, CWE and OWASP ids, and whether the asset is internet-facing. The code
  snippet is sent only when the use case allows **Restricted** data for this AI connection
  ([use cases](ai-use-cases.md#settings-per-use-case)). Detected
  secrets are masked first. A pentest finding follows your AI data policy
  (**Organization settings › AI › Outside AI apps (MCP)**, Policy): a campaign above your TLP limit
  for AI, or with AI turned off by its lead, is never sent.
- **AI source** chooses who runs the analysis:

  | Source | What it does |
  |---|---|
  | **Platform AI** | The provider your platform administrator set up. It counts toward your monthly allowance. |
  | **Own provider** | Your own account with a provider or a server you run: **Anthropic Claude**, **OpenAI**, **Google Gemini** or [a server or gateway of your own](#ai-server-of-your-own). Finding content goes to that provider. The platform stores your key encrypted and uses it on the server; the console never shows it again. |
  | **Off** | No AI triage, even when it is turned on above. |

- **Own provider** takes a **Provider**, a **Model** and an **API key**. A
  server at your own address also needs a **Base URL**, which must be a public
  https address (private network, loopback and link-local addresses are refused);
  its key is optional. The key is **write-only**: the page shows only that a key
  is set, its last four characters and when it was set, and leaving the field
  empty keeps the saved key. A saved key is sent only to the provider and address
  it was entered for: changing either removes it, and **Remove the saved key**
  removes it on demand. **Test connection** makes a small request with no
  finding data and answers with a fixed reason when it fails. From v0.36.2 it
  tests the values on the page before you save, and the reason says what to do:
  key refused, no permission, quota used up, wrong address, a base URL without
  `/v1`, model not found, certificate not trusted, no answer in time, too many
  requests, model still loading, or an answer in another format. From v0.37.0
  **Model** comes after the address and the key and lists the models the provider has;
  you can still type any name.
- **Requests at the same time** (from v0.36.1, own provider): how many questions
  the model gets at once, 1 to 100 (from v0.36.2 under **Advanced**). Left empty,
  v0.36.1 uses 5 for a cloud provider and 2 for a server at your own address.
  From v0.36.2 the connection starts there, tries up to 16 while requests wait,
  and uses fewer after late answers. A number you enter is a hard limit. Others
  wait their turn, and people who ask something themselves come first.
- **Use and limits** (**Limits and data** tab) shows the tokens AI triage used
  this month against the monthly limit ("N of M tokens used this month", or
  "No monthly limit is set"). The limit is set by the platform administrator
  and counts your organization's tokens whichever key pays for them, so it also
  limits an organization on its own provider. At the limit, new analyses wait
  until next month or until the platform administrator raises it.
- **Automatic triage** (**Features** tab, owners and administrators) sends new
  findings of the chosen **Severities** to the AI provider without anyone asking,
  after **Wait before triage (seconds)** (0 to 3600; it gives duplicate findings
  time to merge first). It works only while AI triage is on. Turning it on, or
  adding a severity while it is on, needs a recent sign-in, is audited at high
  severity (`ai_settings.auto_triage_updated`) and every owner and administrator
  is told. Turning it off, fewer severities and a different delay apply at once.
  The policy is also read and written with `GET` and `PUT
  /api/v1/organization/settings/ai/auto-triage`.
- **Knowledge sources** (**Knowledge** tab): see
  [Organization settings > AI > Knowledge](ai-knowledge-sources.md).
- If the platform administrator turns off own providers for the installation
  (Console › **AI provider**), a saved own provider stops at its next call and
  the page says so; switch to **Platform AI** or **Off**. It never falls back to
  the platform key by itself.
- Saving fails with a message when someone else saved a change in the meantime;
  reload and apply yours again.

#### A server or gateway of your own
{: #ai-server-of-your-own }

From v0.36.2 the **Provider** list has four kinds for a server at an address you
enter. Before v0.36.2 there is only the first.

| Provider | For a server that speaks |
|---|---|
| **OpenAI-compatible server** | OpenAI chat completions: for example Azure OpenAI, vLLM, Ollama, llama.cpp, LM Studio or LiteLLM |
| **Anthropic-compatible server** | Anthropic Messages |
| **OpenAI Responses server** | OpenAI Responses. Every request asks the provider not to store it; a server that refuses this gets no question |
| **Gemini-compatible server** | Google Gemini |

The list also offers **Azure OpenAI**, **Amazon Bedrock**, **Claude on Amazon
Bedrock**, **Vertex AI**, **Mistral**, **Cohere**, **DeepSeek**, **Groq** and
**OpenRouter**, which fill in the address, the format and the sign-in. Azure asks
for the resource name and Bedrock for the AWS region. Amazon Bedrock and Vertex
AI work with an API key only, and such a key can expire.

Under **Advanced**:

- **Sign-in**: where the key goes (`Authorization: Bearer`, another header, or no
  key).
- **Extra headers**: up to 10, for a gateway that wants a key of its own. The
  values are stored encrypted and never shown again.
- **Certificate authority**: the certificate (PEM) of the private authority that
  issued your server's certificate, at most 20 certificates and 64 KB. It is
  trusted for this connection only; the name and the dates are still checked, and
  private addresses stay refused. Never paste a private key.
- **Requests a minute** and **Time for an answer, in seconds** (10 to 600, for a
  slow model).

Another address, provider, sign-in, certificate authority or set of headers needs
the API key again. Any of these, or another model at your own address, ends the
choice to [send it real data](ai-data-masking.md#real-data-for-a-model-you-control).

**Test connection** also reads which models the server has and offers their names,
so you can test before you choose a model. It says when a typical finding does not
fit the model's context length. When the server answers in another of the four
formats, the test selects that provider and asks you to test again.

**AI agents** and **Data masking** are described in
[Organization settings > AI > AI settings: AI agents](ai-agents.md) and
[Organization settings > AI > AI settings: data masking](ai-data-masking.md), and
[AI suggestions and approval](ai-suggestions-and-approval.md) says what AI triage
shows and how a person decides what an AI agent proposes. See [AI triage](../api/ai-triage.md) for what the analysis returns.

## People

Members, teams, roles, service accounts, API keys, AI assistants and directory
sync are described in [Team and access](02-team-and-access.md); service accounts
are also below.

## Security

How people sign in and who may join, the security overview, the audit log and
support access.

### Security overview

**Organization settings › Security › Security overview** (`/settings/security`, owners and
administrators) checks how well the organization is protected and lists what to
fix first: two-factor for owners and administrators, members without a second
factor, email verification, the IP allowlist, members who have not signed in for
90 days, pending requests to join, API keys that expire soon or are unused, idle
directory sync tokens, sensor job opt-ins, a verified domain and active support
access. Each check says **Passed**, **Warning**, **Risk** or **Information**,
with a link to the page that fixes it, and the page shows a score out of 100
(the two two-factor checks weigh three times as much as the others; information checks do not count). The same
score and the first three things to fix are shown under **Needs attention** at the
top of the settings overview. Below the checks, **Rules you can tighten** (from v0.33.2) lists every rule that blocks work and is off by default (approval levels, closing mode, retest closes, scan approval, review before inventory, custom templates, sensor results without a command, AI assistant scopes, API key lifetime and more). Each row shows the value in force, whether it is tightened, who last changed it and a link to its page. These rows do not change the score.

![The security overview: a score out of 100 and the checks grouped by area]({{ site.baseurl }}/assets/images/user-guide/settings-security-overview.png)
*Figure: Organization settings, Security overview.*

### Sign-in

**Organization settings › Security › Sign-in** (`/settings/sign-in`) is
one page with two tabs. **Sign-in** holds two-factor authentication,
re-verification, email verification for new accounts and the IP allowlist.
**Joining** holds who may join and be invited, approval of new SSO members,
personal accounts, verified domains, trusted organizations and the SSO changes
waiting for an owner. Earlier these were four pages (Authentication, Domains,
Trusted organizations and SSO approvals); their old addresses open this page. See
[Team and access › Sign-in policy](02-team-and-access.md#sign-in-policy). The
**Re-verification** section sets how often people confirm their identity again before critical,
sensitive and routine actions: see
[Re-verification policy](../identity/two-factor.md#re-verification-policy). What
scan jobs may do on your sensors is on
[Sensor job safety](#sensor-job-safety).

### Verified domains

**Organization settings › Security › Sign-in**, **Joining** tab, **Verified domains** (owners change it,
administrators read it) decides what the organization's verified single sign-on
domains do to accounts on them. A platform administrator verifies the domains;
everything here is off until an owner turns it on. For each verified domain
choose who can join with an address on it (**Only people we invite**, **Anyone,
after an administrator approves** or **Anyone, automatically**) and the role they
join as (**Viewer** or **Member**), whether to show the organization to
colleagues who sign up, whether to require single sign-on for every account on
the domain, and whether to block new organizations for accounts on it. A domain
that is not verified, or that another organization also claims, has no effect.

### Trusted organizations

**Organization settings › Security › Sign-in**, **Joining** tab,
**Trusted organizations** (owners change trusts, administrators read them) lists partner organizations whose people sign in here with their own
company's single sign-on, and organizations that trust this one. A trust
applies only once both owners agree.

A request to a domain looks the same whether or not an organization manages
it. Sending one always answers `202 Accepted` with a pending request, shown
under **Request sent** with the domain you asked for; the other organization's
name appears only after it accepts (v0.29.0 and later; before it, the answer
told whether the domain was managed, and by whom: see
[the advisory](https://github.com/openctemio/openctem/security/advisories/GHSA-8g7j-gwp3-gf5r)).
When the other organization declines, the request stays pending on your side.
An organization can send at most 10 requests in 24 hours, withdrawn ones
included (`429` above that), and the other organization hears about requests
from yours at most once in 7 days. Two owners saving at the same time no
longer overwrite each other: an edit from an out-of-date copy is refused with
`409` "The trust changed since you opened it".

### Audit log

**Organization settings › Security › Audit log**: see [Audit log](02-team-and-access.md#audit-log).

### Service accounts

**Service accounts** (`/settings/service-accounts`) are identities for
integrations, such as a SIEM export or a ticketing bridge, so no integration
borrows a person's key. A new account holds no permission: give it a role under
**Roles** and assets through a team. It acts only through API keys created
on this page; the secret is shown once, and only scopes you hold yourself can be
given. A service account is never an owner or administrator, never has full data
access and never signs in.

- **Who can manage them.** Creating or deleting a service account and creating or
  deleting its keys needs the `service_accounts:manage` permission, which owners
  and administrators hold and a custom role can carry. If a custom role created
  service accounts through member management before, add `service_accounts:manage`
  to it. The API keys of an account (prefixes, scopes, creators) are visible to
  owners and administrators only, and the last-used address of a key is shown to
  administrators only.
- **Read-only or import-only keys.** **Key can** has two choices: read (with the
  read scopes you tick) or **Import only** (from v0.35.0), which sends scan reports
  and does nothing else ([Import with an API key](../scanning/ci-import-key.md)). A
  key with a write scope is refused.
- **No full data through a team.** A service account cannot be given full data
  access by joining a team or a team role either; the platform refuses it.
- **Keys end with the person who made them.** When a member who created keys is
  offboarded or leaves, or an administrator or owner is demoted to member or
  viewer, the active keys they created are revoked and audited. The member access
  report lists them and the offboarding result counts them; recreate those keys
  under a person who stays.

## Approvals

**Organization settings › Organization › Approval rules** (`/settings/approvals`, earlier **Finding
approvals** under Findings and assets) decides who approves false positives and
accepted risks, and who is told. The page is a short list of rows. Each row
says in plain words what is set now and has a **Change** button; its rules are
below with the other finding settings. An organization that never saved a
false positive or risk acceptance level has one person decide (from v0.33.1);
the page says so, and **Always** asks for a second person. The switch
**High-risk automations and AI knowledge need a second person** sits on this page
too; it is off by default and only the owner changes it.

- **Who approves** has one row per approval type: **False positives**,
  **Accepted risks**, **Suppression rules** and **Scans**. The **Scans** row
  shows the scan approval mode in force and links to its own page.
  **What the tiers mean** is folded; open it to read it.
  From v0.36.4 the **Suppression rules** row follows the two levels above it, and a
  raised level also applies to [exceptions already in force](exceptions.md#when-the-approval-level-is-raised).
- **For every request** has three more rows: **Approvers**, **Deadline and high
  risk** and **Backup contact**.
- **Change** opens that row's editor, a bottom sheet on a phone, with one
  **Save**. Without `settings:write` the button reads **View** and opens the
  same editor read-only, with no **Save**.
- Changes that are waiting to take effect (see below) are listed together above
  the rows, each with its time, with one **Cancel the waiting changes** button.
  The row they affect says when the lower setting takes effect.

## Findings and assets

- **Finding lifecycle** (`/settings/finding-lifecycle`): your own
  sub-statuses, the moves between statuses and the requirements each move
  needs. See [Exposures and findings](05-exposures-and-findings.md).
- **Approvals** (`/settings/approvals`): who decides false
  positives and accepted risks, and who is told. The **False positives** and
  **Accepted risks** rows set, separately, whether a second person approves:
  **Never** (the default: one person with the approve permission decides), **Only for serious findings** or **Always** (see
  [Known false positives](known-false-positives.md)). Whoever
  decides, a reason is required, the decision is audited, and an accepted risk
  ends on its date. Their editors also set how many people approve each kind of
  request by how risky the finding is. The **Approvers** row sets a security
  pool and who may approve; **Deadline and high risk** sets how long a decision
  lasts; and a **Backup contact** is an advisor or auditor outside the
  organization who is emailed when the only member approves their own request.
  An organization with one member can accept a risk alone only when the
  accepted-risk level is **Only for serious findings** or **Never**; such an
  acceptance ends sooner (7 days for P0 or known exploited, 45 for P1, 90
  otherwise). Lowering a protection stays owner only: a lower level (two people
  to one), a lower second-look share or other relaxing change takes effect 24
  hours after you save it, while it shows as waiting above the rows; one
  **Cancel the waiting changes** button cancels every waiting change. It is
  audited as critical, and every owner, administrator and approver is told (the
  notice says **Finding approvals lowered** and names a lowered second-look
  share); a stricter change applies at once. Changing it needs `settings:write`
  and a recent sign-in.
- **Branch status** (`/settings/branch-status`): after how many days (1 to
  365, 30 by default) an open finding on a branch that was not scanned since
  reads **Not scanned since** a date on the finding page. It changes no
  status. Reading it needs `settings:read`, changing it `settings:write`; a
  change is audited.
- **Vulnerability matching** (`/settings/vulnerability-matching`): opens
  findings when a published CVE affects a product version your assets run.
  Changing it needs an owner or administrator (`team:update`). See
  [Vulnerability matching](vulnerability-matching.md).
- **Emerging threats** (`/settings/emerging-threats`): when new or newly
  exploited vulnerabilities alert you, and how. Owners and administrators. See
  [Emerging threats](emerging-threats.md#settings).

- **Risk scoring** (`/settings/risk-scoring`): see
  [Prioritization › Risk scoring](06-prioritization.md#risk-scoring).
- **SLA policies** (`/settings/sla-policies`): see
  [Mobilization › SLA policies](08-mobilization.md#sla-policies).
- **Pentest methodology** (`/settings/pentest`): see
  [Validation](07-validation.md#pentest-methodology-and-the-finding-library).

### License policy

**Organization settings › Findings and assets › License policy** (`/settings/license-policy`) sets
which open-source licenses your packages may use. Turn on **Evaluate licenses**,
then add ordered rules (**Add rule** opens with **Suggested** rules for the copyleft, weak copyleft and proprietary licenses your packages declare, each with a **Use** button; nothing is saved until you save), each matching one SPDX license id or a category
(permissive, weak copyleft, copyleft, proprietary, public domain, unknown) with
the action **Allow**, **Review** or **Deny**, and choose the verdict for a known
license no rule matches. Denied licenses open findings; review verdicts open
medium findings only if **Open findings for review decisions** is on, otherwise
they show only in the inventory. Saving evaluates the inventory and reports how
many packages were flagged. Changing it needs `settings:write`.

### Asset lifecycle

**Organization settings › Findings and assets › Asset lifecycle** (`/settings/asset-lifecycle`) moves
stale assets out of the active inventory automatically (from v0.36.3 an asset that a
person set active again is left alone for 30 days, or **Keep a reactivated asset active
(days)**), so that you focus on
fresh exposure. Only owners and administrators can use it: the console asks for
the `team:update` permission (without it the page says **Insufficient
permissions**), and the server also asks for the owner or administrator role.

- **Stale threshold (days)**: 3 to 365, default 14.
- **Discovery grace (days)**: 0 to 90, default 3.
- **Excluded source types**: assets discovered this way are never marked stale
  automatically: **Integration**, **Collector**, **Scanner**, **Manual**,
  **Import** or **Other** (manual and import are excluded by default).
- **Pause the lifecycle when no new asset data arrives** (on by default), so a broken feed
  does not retire your whole inventory. Loosening the lifecycle needs a recent
  sign-in (see [Save changes](#save-changes)).
- **Flag assets that are no longer seen** (under **Find stale assets**, off by
  default) turns the worker on. It stays locked (**Preview required before
  enabling**) until a preview has completed: click **Run preview**, then **Run
  now** in **Lifecycle preview**, and check how many assets **Would be flagged
  stale**, the findings that would close or reopen and a sample of up to 100
  affected assets. Nothing is written by a preview.
- **Assets that are gone**: **Close findings of assets that are gone** (off by
  default) and its windows (**Unreachable after (checks)**, **Unreachable after
  at least (hours)**, **Gone after (hours, two sensors)**, **Gone after (hours,
  one sensor)**, **Assets with findings marked gone per day**). See
  [Asset liveness](../how-it-works/results/asset-liveness.md).

- **Owner confirmation**: **Ask owners to confirm** (on by
  default) and **Every N days** (30 to 730, 180 by default). See
  [Confirm that you still own an asset](asset-owners.md#confirm-that-you-still-own-an-asset).

Click **Save changes**.

### Asset sources

**Organization settings › Findings and assets › Asset sources** (`/settings/asset-sources`, owners and
administrators) chooses which source decides each kind of asset value
(criticality, owner, exposure) when scans, imports, connectors, feeds and people
disagree.

## Scanning

These pages define what runs where and how. Deploying sensors is covered in
[Sensors](../sensors/index.md); tools are described in
[Tools and capabilities](../scanning/tools.md).

- **Scope policy** (`/settings/scope`): see
  [Scoping › Scope policy](03-scoping.md#scope-policy).

### Scan approval

**Organization settings › Scanning › Scan approval** (`/settings/scanning/scan-approval`)
sets which scans need a person's approval before they run. The mode is **Off**
(the default: nobody approves, scope entries take effect at once), **On** (the
approval rules decide which scans are held) or **Strict** (as On, with two
distinct approvers and a justification for each held scan, and scope entries need
approval too). Only an owner changes the mode, with a reason. Rules can start
from a preset (**Light**, **Standard**, **Strict**), run in **Monitor** mode to
record what they would hold, and be tried on existing scans. A platform
administrator can set the mode for the whole installation or an organization;
the page then shows it as in force. See
[Scan profiles, windows and approvals](scan-profiles-windows-approvals.md).

### Scan windows

**Organization settings › Scanning › Scan windows** (`/settings/scanning/scan-windows`) sets
when scans may touch which targets. Each policy is one of two kinds:

- **Allow: scan only inside the windows** (testing windows, such as business
  hours).
- **Blackout: never scan inside the windows** (maintenance, change freezes).

A policy selects its targets by **Tags**, **Groups**, **Asset types**,
**Criticality**, **Business units**, **Scope entries**, **Zones** or bug-bounty
**Programs** (or **Every target**), and has weekly slots or dated one-off
windows in a time zone. It applies to all tools, to active and intrusive
tools, or to intrusive tools only, and may cap rate and concurrency.
**Grace (minutes)** is how long running work may finish after its window
closes (15 minutes by default).

Work outside its windows **waits** instead of being refused: a manual run
during a blackout starts and waits, a scheduled run with nothing open is
deferred to the next opening, and a step with targets inside and outside is
split so the open targets go now. Waiting does not count against the run's
deadline. A target whose windows never open refuses the run with
`SCAN_WINDOW_NEVER_OPENS`. When a window closes under a running task, the
task gets its grace, then goes back to the queue and its sensor is told to
stop. **Preview** shows why a target cannot be scanned now and when it can.

Managing policies needs `scans:windows:manage`. **Override windows** lifts
the policies for 15 minutes to 24 hours in an emergency, with a reason and a
re-verification with any way you sign in (`scans:windows:override`, owners and
administrators); it is audited and every owner and administrator is notified.
Bug-bounty program testing windows are never lifted.

Freeze windows from earlier releases were converted to blackout policies on
upgrade.

### Sensor job safety

**Organization settings › Scanning › Sensor job safety** (`/settings/scanning/sensor-safety`,
read by administrators, changed by the owner) sets what scan jobs may do on your
sensors. A sensor's own local policy always decides first: these settings only
narrow what is sent.

- **Private targets need a sensor-local policy**: jobs that scan private
  addresses go only to sensors whose network owner installed a local policy.
- **Out-of-band callbacks** (interactsh) and **Custom templates**:
  callbacks are off by default and turning them on is audited at critical
  severity. Custom templates are on by default from v0.33.2 (an organization
  that turned them off keeps them off); the templates stay signed and bound by the
  tier ceiling.
- **Refuse tools that skip TLS certificate verification**. The User-Agent and
  headers your scans send moved to **Organization settings > Scanning > Scan
  identification** ([Scan identification](../scanning/scan-identification.md)).
- **One-line install command** (from v0.36.1): when it is off, **Add sensor**
  shows every step, for organizations that do not allow a script piped to a
  shell.
- **Sensor keys and shared sensors**: the key-bound sensor identity and key
  binding requirements and the shared sensors opt-out. Each of these switches
  applies as soon as you change it.
- **Sensor results**: what happens to a report a sensor sends without a job.
  **Hold results for review** keeps every such report under
  [Held results](../sensors/operate.md#review-held-results) until a person
  decides; turning it off asks first. **Keep advisory evidence** keeps validation
  evidence sent without a job; it never changes a finding. Each switch saves at
  once. Until you choose, reports from your own trusted sensors are applied with
  limits, and reports from other sensors are held.

The scan-job fields are saved with the bar at the bottom of the page; turning
protection off is listed and confirmed first.

### Scan profiles

**Scan profiles** (`/settings/scanning/profiles`) are reusable pass/fail rules
for scan results: a profile decides whether the results of a scan that uses it
pass or fail. Tools and intensity are not part of a profile; they are set on the
scan and its workflow ([Scan workflows](04-discovery.md#scan-workflows)).

- **Add profile**: **Create custom profile** or **Add preset profile**. The
  presets are **Discovery** (never fails a scan: for asset discovery and
  reconnaissance), **Quick check** (fails on any critical finding), **Full
  assessment** (fails on any critical finding and on more than 5 high findings)
  and **Compliance audit** (fails on any critical or high finding and on more
  than 10 medium findings). A preset you already have is marked **Exists**.
- A custom profile has a **Name**, a **Description**, the **Pass/fail rule**
  (**Enforce a pass/fail rule**, **Fail on any critical finding**, **Fail on any
  high finding**, and the limits **Max critical**, **Max high**, **Max medium**
  and **Max total**, each one **Unlimited** or a number) and **Set as
  default** (the profile new scans use when they do not choose one). When the
  rule is off, results of scans using the profile are never failed.
- **Detection rules** on a profile choose which rules scans using it run:
  **Platform and organization rules**, **Platform rules only** or
  **Organization templates only**. A scan can override it.
- A row's menu: **Set as default**, **Edit**, **Clone** and **Delete** (system
  profiles cannot be modified or deleted).
- The pass/fail rule and the default profile apply to the whole organization,
  so only owners and administrators change them; members do not see **Set as
  default**.

### Tools

**Tools** (`/settings/scanning/tools`) lists the tools your sensors report, and
whether a scan with each can run now.

![The Tools settings page listing the tools the sensors report, their status, sensors and versions]({{ site.baseurl }}/assets/images/scanning/tools.png)
*Figure: Organization settings, Tools and sensors, Tools.*

- Filter by readiness (**Ready**, **Offline only**, **No sensor**, **Outdated**,
  **Disabled**, **Updates available**), category and type (built-in or custom);
  **Show full catalog** includes tools no sensor has yet.
- Each tool shows its category, status, sensors, versions and last report, and
  an **Enabled** switch (owners and administrators; the switch applies to the
  whole organization).
- Open a tool for how to add it to a sensor and which sensors have it.
- **Add tool** registers a custom tool for your own scanner (name, category,
  install method, commands, capabilities, supported targets, output formats).
  Custom tools can be edited and deleted; built-in tools cannot.

### Tool defaults

**Tool defaults** (`/settings/scanning/tool-defaults`) are the options every
sensor of your organization runs each tool with. A sensor can override any
option in its own tool settings. The order is: the tool's default, these
organization defaults, then a sensor's overrides; a scan or workflow step can
only lower rate, concurrency and retries, and a sensor's local policy can always
narrow further. Tools appear once a sensor reports them. Owners and
administrators change the defaults, and the page lists sensors whose tool
version refuses a default.

### Sensor releases

**Sensor releases** (`/settings/scanning/sensor-products`) is for sensors your
organization builds itself on the sensor SDK (sdk-go). Record each product's
**Latest release** and **Minimum release** (versions such as `v1.4.0`), and its
sensors on **Discovery › Sensors** show **update available** below the latest
release and **unsupported** below the minimum. Without a recorded release, such
a sensor shows only whether its SDK is current. Products your sensors report
but that are not recorded yet are suggested above the list.

![The Sensor releases page with Add product and one product with its latest and minimum release]({{ site.baseurl }}/assets/images/sensors/sensor-products.png)
*Figure: Organization settings, Tools and sensors, Sensor releases.*

Every member who can read sensors sees the list; adding, changing or removing a
product needs the sensors write permission and is audited. A recorded release
line changes what your organization sees only: authorization and job dispatch
never depend on it. First-party products (names that start with `openctemio-`)
are managed by the platform and cannot be added, and at most 50 products can be
recorded. See
[How the console judges a sensor's version](../sensors/operate.md#how-the-console-judges-a-sensors-version).

### Capabilities

**Capabilities** (`/settings/scanning/capabilities`) is the taxonomy of what
tools can do; tools are matched to scan steps by capability. The **Platform** tab
lists built-in capabilities (read-only); the **Custom** tab lists yours. **Add
capability** (on the Custom tab) sets a display name, a code name, a description,
a category, an icon and a colour. Deleting a capability in use shows the tools and
sensors that use it and asks you to confirm.

### CI/CD integration

CI trust, the gate policy and break-glass are not settings pages: they are on
**Discovery › CI/CD** (`/ci-cd`). Its tabs are **Pipelines**, **Runs** and
**Coverage** (what CI sent), then **Connections**, **Gate** and **Pull request
feedback** (how CI is set up). The page lets CI jobs (GitHub Actions, GitLab CI,
Azure Pipelines, Bitbucket Pipelines, CircleCI, Jenkins) send results with their
own identity instead of a stored API key, and decides what fails a pipeline.
Trust, the CI settings and pull request feedback need an owner or admin
(`scans:ci:write`). Gate policies and expected scans need `scans:ci:policy`, and
break-glass `scans:ci:override`: both can be given to an AppSec team through a
custom role from the **AppSec engineer** template. Creating or changing a trust,
changing the CI settings, loosening a gate policy, connecting a code host and
creating a break-glass ask for a recent sign-in. See
[CI/CD quickstart](../scanning/ci-quickstart.md) and
[CI integration](../scanning/ci-integration.md).

![The Connections tab of CI/CD: a token refused before verification, with the reason and the fix, and the organization rules]({{ site.baseurl }}/assets/images/scanning/ci/ci-trust.png)
*Figure: Discovery, CI/CD.*

- **Connect a CI provider** (button in the page header on every tab, for owners
  and administrators): a four-step wizard (**Provider**, **Projects**,
  **Pipeline**, **First job**) that creates the trust, or reuses one that
  already admits the same pipelines, and waits for the pipeline's first job.
  Its first step offers **Fill in every rule yourself** for the full form.
- **Connections**: a status line (how many connections work, the last accepted
  job, how many jobs were refused), then one line per trust configuration. A
  line opens a sheet with its health, rules, scope and **Pipeline snippet**. Each
  configuration shows its last accepted job and its refused jobs of the last 7
  days, with the rule that refused each one and, where there is one, a one-click
  fix (**Allow branch**, **Allow project**, **Add this pipeline file**) that opens
  the configuration with the change filled in; it is saved only by **Save**.
  A configuration is limited to owners, repositories, branches and tags, and,
  under **More rules**, pipeline files (only jobs that run your central
  workflow), events, environments, the audience, fork pull requests and scope.
  Admitting fork pull requests shows a warning, because fork code would act
  with the repository's identity. The audience must contain the organization
  id (default `openctem:tenant:<id>`). A GitHub trust can name a **GitHub
  Enterprise issuer** (GitHub Enterprise Server or an enterprise's own issuer).
  **Check a sample token** names the cause of a failed check.
  **Require OIDC for CI results** (under **Organization rules**): CI jobs must
  use their OIDC identity; when off, CI sensor API keys are still accepted.
- **Gate**: what fails a pipeline, for the organization, per business unit
  or per repository: **Enforce** or **Warn**, the severity that fails, an
  optional EPSS threshold, **New findings only**, **Known exploited (KEV)
  fails** and **Dependency and image vulnerabilities block only when a fix
  exists** (off by default). A committed secret, a scanner that fails to
  run, and a missing expected scan always fail the pipeline. False positives
  and approved suppressions are always honored, and accepted risks until
  their end date.
- **Break-glass** (on the **Runs** tab, next to the run it unblocks): override
  the gate for one repository and one full commit id for a limited time (1 to
  168 hours) with a reason. Every override is audited and can be revoked; past
  overrides are folded.
- **Pull request feedback**: install the OpenCTEM GitHub App or connect a
  GitLab group with a group access token, so the gate shows as a check or
  commit status with comments on the pull request.

### Scanner content

The rules, templates and other content your sensors scan with, and where they
come from.

### Content catalog

**Organization settings › Tools and sensors › Content catalog** (`/settings/content`) is the
catalog of signed packages of rules, templates and other content. Installing one
makes it available to the whole organization. The tabs are **Catalog** (browse
and install), **Installed** (update, roll back, uninstall), **Requests** (members
ask, an approver decides) and **Settings**, where **Require approval** makes a
second member approve every install, update, rollback and uninstall. Turning it
on takes effect at once; turning it off takes effect 24 hours later.

### Scanner templates

**Scanner templates** (`/settings/scanning/templates`) holds custom Nuclei,
Semgrep and Betterleaks templates, uploaded here,
validated and versioned.

- **Upload template**: choose the **Template type**, a **Name** and description,
  and the file (Nuclei and Semgrep YAML, Betterleaks TOML) or paste its content.
  It is validated as you go.
- Filter by type and status (Active, Pending review, Deprecated, Revoked).
- A row's menu: **Download**, **Deprecate** (deprecated templates cannot be used
  in new scans; the template is not deleted) and **Delete**.

### Template source credentials

**Template source credentials** (`/settings/scanning/credentials`) stores credentials,
encrypted, for fetching scanner content from outside systems: Git tokens, cloud
keys and more. No feature reads them yet: a Git rule source takes its own token
on the source ([Rule source credentials](../how-it-works/secrets/rule-source-credentials.md)),
and integrations such as source control and ticketing store their own
credentials on their own pages.

- **Add credential**: a **Name**, an optional **Description (optional)**, an
  optional **Expiration date (optional)** (the list then shows **Expiring soon**
  and **Expired**), and the **Credential type**, one tab per type: **API** (an API key),
  **Basic** (username and password), **Bearer** (a token, the default),
  **SSH** (a private key with an optional passphrase), **AWS** (a role ARN with
  an optional external ID), **GCP** (a service account JSON key), **Azure**
  (tenant, client ID and secret), **GitHub** (a GitHub App) and **GitLab** (a
  token). **Create credential** saves it.
- Secret values are never shown again after you save them. **Edit** changes the
  name, description and expiry; leave the secret fields empty to keep them.
  Entering a new secret asks **Rotate secret** first: the old secret is not kept.
- **Delete** removes the credential; the secret cannot be recovered.
- Viewing needs `scans:secret_store:read`. Adding, editing and rotating need
  `scans:secret_store:write`, deleting `scans:secret_store:delete`; all of them
  are for owners and administrators only, ask you to confirm who you are again,
  and adding or changing a secret needs two-factor authentication set up on
  your account (otherwise the request is refused with `MFA_ENROLLMENT_REQUIRED`).

### Leaked credentials

**Leaked credentials** (**Organization settings > Findings and assets > Leaked credentials**, API `/api/v1/organization/settings/credentials`; owners and
administrators; from v0.20.0) decides whether the values of leaked secrets found
for your organization are kept. When it is off, an import keeps only the masked
form, the credential type and the fingerprint, and nothing can be revealed; values
already kept stay. The fingerprint of a leaked secret is keyed per organization
from v0.20.0, so the same password leaked for two organizations no longer has the
same fingerprint; stored fingerprints are re-keyed on the first start after the
upgrade, with nothing to do. While the platform default (**Settings > Leaked
credentials** in the platform console) is unset, values are kept on a self-managed install
and not kept on a managed service.

### Scanner content

**Scanner content** (`/settings/scanning/content`) sets how fresh the
vulnerability databases, templates and rules your sensors scan with must be: how
often sensors check for updates, and for the Trivy databases, Nuclei templates and
SAST rules a **Maximum age (hours)**, an optional **Pinned version** and, for
the SAST rules, registry rulesets. **Apply to sensors now** sends the policy to
every sensor that manages its content. Content sources (registries, mirrors) are
configured on the sensor host. Changing it needs an admin.

Without rulesets, sensors run the OpenCTEM SAST rules pack (signed releases of
[openctemio/sast-rules](https://github.com/openctemio/sast-rules)); a pinned
version is a pack release such as `v0.1.0`. Registry rulesets are fetched by your
own sensors from the registry, under the registry's licence; scans the platform
runs on its own sensors never use them.

## Integrations

**Organization settings › Integrations › All integrations** (`/settings/integrations`) is the
hub: one card per category (**Source control**, **Vulnerability scanners**,
**Ticketing**, **Notification channels**, **Event forwarding**) and a table of every
connection with its category, status (Connected, Disconnected, Error, Pending,
Expired, Disabled), last sync and **Manage**. Start from a category card to
connect your first tool. Integrations are configured per organization, with the
organization's own credentials.

From v0.36.1, when a notification channel, webhook, event-forwarding or
ticketing integration is added, or sends somewhere else, the other active owners
and administrators get a notice in the console. It names who changed it, which
integration and the new host, never a full address or a token.

Connecting, changing, disabling or deleting an integration, creating a
notification channel or changing a channel's settings asks you to confirm your
identity again (a recent sign-in or an authenticator code), because these change
where your data goes.

### Source control

**Source control** (`/settings/integrations/scm`) connects GitHub, GitLab,
Bitbucket or Azure DevOps so you can import repositories for scanning.

1. Click **Add connection**, pick the **Provider**, name the connection, check
   the **Base URL**, optionally set the organization or group, and paste a
   **Personal access token** with read access to repositories.
2. **Test connection**, then **Add connection**.
3. From the row menu, **Sync repositories**, select the repositories and
   **Import** them. Imported repositories appear under the repository assets.

From v0.36.4 an added repository is named by host and path
(`github.com/acme/shop`); repositories added earlier keep their names. It is
recognized by its id or its full path at the same code host, so two repositories
with the same short name are two assets. Its default branch comes from the code host
and is followed with the next sync, unless a person chose one. Syncing a repository
whose default branch nobody chose can close or reopen findings with the next pipeline
run. Through the API, send `default_branch_source: "code_host"` when the name is what
the code host reports; without it the branch counts as chosen by a person.

A row's menu also has **Test connection**, **Edit** and **Delete** (deleting a
connection keeps the imported repositories but stops syncing them).

From v0.32.1 a failed connection test or sync of an integration, a ticket move
and a notification delivery say what went wrong in one fixed sentence (could not connect, timed out, certificate not trusted, credentials refused, not found, rate limited or server error),
never the network error or the remote server's answer; the detail is in the
server log. A URL whose host does not resolve and one whose host resolves to an
address the platform does not connect to get the same answer.

### Vulnerability scanners

**Vulnerability scanners** (`/settings/integrations/scanners`) imports Nessus and
Tenable scan exports: hosts become assets and vulnerabilities become findings.

- **Import .nessus** opens the same **Import results** dialog as the findings
  list: choose the file, **Preview** (required before importing), then
  **Import**. Results below Low are left out from this page.
- **Connect Tenable.sc** (Beta) links a Tenable Security Center you run. The
  connector runs as its own image next to your Tenable.sc and keeps its API
  keys: see [Tenable.sc connector](../sensors/connector-tenable.md). Pick the
  connector's sensor and the instance name from its config. Each connector
  card shows the sync state, the Tenable.sc version and license use, the
  allow-lists the connector's owner set, and **Sync now**, **Edit** and
  **Remove** for administrators (`integrations:manage`).
- **Rolling coverage** (in the connector dialog) scans your inventory through
  the connector in batches that fit the Tenable.sc license: choose the scan
  policy and repository, an optional lower license cap and a safety margin.
  **License rotation** stays **off** unless an administrator confirms that
  your Tenable license terms allow rotating more assets through the license
  than it holds; then **aging** waits for Tenable.sc's nightly cleanup of the
  rotation repository between batches, **purge** has the connector remove
  the previous batch's addresses from the rotation repository, and
  **recycle** has the connector recreate that repository (purge and recycle
  are options its owner must allow). The coverage panel shows the license,
  the current batch and the cycle's progress.
- Purge and recycle remove a batch from Tenable.sc only after OpenCTEM has
  saved every result of it. If a batch was not fully saved, or failed after
  it started, rotation **pauses** with the reason and removes nothing; an
  administrator checks the last batch and clicks **Resume** (asks for your
  second factor again). Every removal is in the audit log (repository,
  number of addresses, batch). A host's findings never close because it
  left the rotation repository: they close only when a later check of the
  same machine proves the vulnerability is gone (from v0.35.0; needs
  connector v0.4.0 or later).
- **DefectDojo**: when a DefectDojo connection exists, its card has **Sync now**,
  which pulls the latest findings (`integrations:manage`).
- Connectors are **Beta**: the parts of the Tenable.sc API only its
  documentation describes are confirmed on a first real installation.

### Ticketing

**Ticketing** (`/settings/integrations/ticketing`) connects **Jira Cloud** to
create and track remediation tickets.
Step by step, with the permissions, the webhook and troubleshooting:
[Connect Jira](connect-jira.md).

1. Click **Connect Jira**. Enter a **Connection name**, the **Jira base URL**
   (for example `https://jira.example.com`), the **Atlassian account
   email**, an optional **Default project key** (for example `SEC`) and an **API
   token**. The connection is tested when you create it. In v0.35.2 and earlier
   a good test does not prove the token or its rights: see
   [Check that the rights are right](connect-jira.md#check-that-the-rights-are-right).
2. **Configure** the connection:
   - the **Default project**;
   - the **Issue types** for findings, remediation tasks and campaign epics,
     the **Default priority** and the **Severity → Jira priority** mapping (by default Critical → Highest, High → High, Medium →
     Medium, Low → Low, Info → Lowest);
   - the Jira status names used for outbound changes, and an **inbound status
     mapping** from Jira statuses to finding statuses (confirmed, in progress or
     fix applied).
3. From v0.36.1, **Changes to Jira** (row menu) says whether tickets move with
   their findings and get check results as comments, and **Changes from Jira**
   (bottom of the page) lets ticket moves reach findings, with or without a
   webhook. See [Connect Jira](connect-jira.md#5-bring-jira-status-changes-back).
4. **Field mapping** (a button on the connection; in v0.35.x the menu entry
   **Ticket field mapping**) maps
   OpenCTEM attributes to Jira fields, the Jira fields that come back and the
   status mapping, per project and issue type. Without a mapping, tickets use
   the built-in fields: summary, description, priority (from v0.36.1 from the
   priority class, P0 to P3; see [Map fields](connect-jira.md#3-map-fields-optional)) and labels.
5. **Routing rules** send tickets to different projects by severity, asset scope,
   asset criticality or finding tags. Rules are checked top to bottom and the
   first match wins; otherwise the default project is used.

From v0.36.1 the list says whether each connection works (**Working**, **Needs
attention**, **Not working**, **Disconnected**, or not checked), with the cause.
See [Whether a connection works](connect-jira.md#whether-a-connection-works).

A row's menu also has **Test connection** (only when the connection is not
connected), **Sync now** (on a connected one; it runs the same test again), **Disconnect and keep history** and **Delete**. A
connection that has linked issues cannot be deleted, since that would remove
the issue links from your findings: **Disconnect and keep history** stops it
for good, removes its saved token and webhook secret, and keeps every link
read-only ([details](../how-it-works/remediation/ticket-sync.md#stopping-a-tracker-connection)). This is what powers **Create Jira
ticket** on findings and **Create Jira epic** on remediation campaigns. Jira is
the only ticketing system the console connects to; for GitHub Issues, use your
GitHub source-control connection.

#### What a ticket may contain

Every ticket, ticket update and workflow ticket action passes one outbound
check, for Jira and GitHub Issues alike:

- **Pentest findings** go to a tracker only from their campaign: the campaign
  lead's **Create tickets for open findings** under the campaign's Jira epic. **Create Jira
  ticket** on the finding, remediation task issues and workflow ticket actions
  refuse them (403, `TICKET_EGRESS_REFUSED`).
- **TLP:** a campaign marked TLP:RED is never sent. A campaign above the
  organization's tracker limit is refused, and updates to its existing tickets
  stop. The limit is the pentest setting `ticket_max_tlp`
  (`PATCH /api/v1/tenants/{tenant}/settings/pentest`, owners and
  administrators): `clear`, `green`, `amber` (default) or `amber_strict`.
- **Secret findings** never send the value, its masked preview, the code
  snippet, the fingerprint or the description. The title, severity, status and
  location are sent.
- **Findings that expose data** (a data exposure risk above none) never send
  their title, description or fix guidance; the title becomes "Data exposure
  finding".

**Link an existing issue** on a finding needs the fix-claim permission
(`findings:fix_apply`) as well as `findings:write`: moving a linked issue to
Done claims the fix.

### Notification channels

**Notification channels** (`/settings/integrations/notifications`) sends
security alerts to **Slack**, **Microsoft Teams**, **Telegram**, **custom
webhooks** and **email (SMTP)** for the whole organization. Your personal in-app
notifications are set under
[Organization settings › You › Notifications](01-getting-started.md#notifications-1).

![The Notification channels page with connected Slack, Microsoft Teams and email channels, their severity filters and last use]({{ site.baseurl }}/assets/images/user-guide/notification-channels.png)
*Figure: Organization settings, Integrations, Notification channels.*

1. Click **Add channel** and pick the provider: a webhook URL for Slack, Teams
   and custom webhooks; a bot token and chat ID for Telegram; SMTP server
   settings and recipients for email.
2. Name the channel, choose the **Severity filters** (Critical and High by
   default) and the event types to send.
3. Choose **What this channel receives**: **Minimal** (what happened, its
   severity and a link; no finding or asset names), **Standard** (the default: adds
   the asset, what was found and why it matters) or **Full** (adds a short
   description). Secrets and evidence are never sent. **Group similar alerts**
   sends alerts of the same kind that arrive close together as one message, after
   **Wait before sending**; the message layout is there too.
4. Click **Create channel**, then **Send test** from the row menu. A toast says
   whether the test was delivered.

From v0.36.4 the messages about approval requests, retests and missed deadlines of a
pentest finding say only what happened. Its title, asset, reasons and notes are read
in the console.

**View events** shows what each channel sent and whether delivery succeeded;
**Queue** shows notifications waiting to be delivered or retried, where failed
entries can be retried. Both need the integrations manage permission. See
[Notification channels](../configuration/notifications.md).

From v0.36.1 the same page has **Personal email** (under **People**): people get
an e-mail when work is assigned to them, answered or due. It is on for new
organizations and off for existing ones until an owner or administrator turns
it on. See
[Personal email](../how-it-works/remediation/notifications.md#personal-email).

### Event forwarding

**Event forwarding** (`/settings/integrations/siem`, called SIEM before) forwards findings, exposures and
SLA breaches to **Splunk** through the HTTP Event Collector (HEC).

1. Click **Add Splunk event collector**.
2. Enter a **Name**, the **Collector endpoint URL** (for example
   `https://splunk.example.com:8088`), the **Collector token** (stored encrypted) and,
   optionally, the **Index** and **Source type**.
3. Click **Create integration**, then **Send test event** from the row menu.

Events go out through the same delivery queue and filters as notifications.
