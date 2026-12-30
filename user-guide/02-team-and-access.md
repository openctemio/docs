---
title: Team and access
parent: User guide
nav_order: 2
---

# Team and access

How to bring people into your organization and control what they can do and
what they can see. These pages are in the settings area (**Organization settings** in the
sidebar footer), under **People and access** and **Sign-in and security**. Most actions need an
**Admin** or **Owner** role; some are owner-only.

Access control has three layers that work together:

- **Roles** decide what a member can **do** (permissions).
- **Teams** and **assignment rules** decide which assets and findings a member
  can **see** (data scope). A team can also carry what its members can do, with
  no role to manage: see [Give a team access](#give-a-team-access).
- **Members** is where you invite people and give them roles.

For the full model see [Roles, groups and permissions](../identity/roles-and-permissions.md).
Common situations (a member who sees nothing, outside members, two-factor rules, refused changes) are
explained in [Who can see and do what](../identity/access/index.md).

## Members

**Organization settings › People and access › Members** (`/settings/members`) has three tabs, each with its count:
**Current members**, **Pending invitations** and **Requests to join** (shown
when the organization lets people ask to join). **Invite user** is the page's
main action; **Add user** sits beside it.

![The Members settings page with its Current members, Pending invitations and Requests to join tabs, and Invite user and Add user]({{ site.baseurl }}/assets/images/identity/members.png)
*Figure: Organization settings, Members.*

### Add people

There are two ways:

- **Invite user**: enter the **Email address**, choose the **Role** (use **Add
  another role** only when the person needs more) and, optionally, the
  **Teams** they join (without a team, a member who does not see all data sees
  nothing). Roles are grouped as **Built-in roles** and **Custom roles**, each
  with a risk label from **Low risk** to **Full control**. Send the invitation:
  its link is shown once with a copy button, and when email is configured the
  person also receives it by email. They join with the roles and teams you
  chose when they open the link. For an address outside your organization the
  dialog says so and asks for an **End of access** date (required when the
  organization's invitation policy says so, see **Who can be invited** under [Sign-in policy](#sign-in-policy));
  such people are marked **External** wherever members are listed, and a role
  above member makes them use two-factor authentication. A role above member
  also asks you to confirm your identity when you send. The dialog warns when the
  address reaches the same mailbox as an existing member.
- **Add user**: create the account yourself with a **Name**, **Email** and
  roles. The person receives a link to set their password (see
  [Accounts created by an administrator](01-getting-started.md#accounts-created-by-an-administrator)).
  If they lose it, the member's menu offers **Get setup link** while setup is
  pending. Add user works only for an address on a verified domain of the
  organization, for someone with no account yet: with no verified domain the
  button is disabled with the reason, and when an address is outside the
  organization, on an unverified domain or already has an account, the dialog
  says so and offers **Invite instead**, which opens the invite form with the
  address filled in (from v0.32.0; the API answers 400
  `EXTERNAL_NEEDS_INVITATION` or `DIRECT_ADD_NEEDS_VERIFIED_DOMAIN`, or 409 with
  `details.reason: account_exists`).

A member can hold several roles (up to ten). At least one role is required. Only
the organization **owner** can make someone an administrator.

Pending invitations are listed on the **Pending invitations** tab, with **Resend
email**, **Cancel invitation** and a copy-link action.

When the organization lets people with a verified address on its domain ask to
join (**Organization settings › Sign-in and security › Sign-in › Joining › Verified domains**), the **Requests to join** tab lists
them: choose a role (viewer, member or, from v0.36.1, Remediator; never administrator) and **Approve**
or **Reject**. Requests expire after 30 days. See
[Sign-up and invitations](../identity/sign-up-and-invitations.md#joining-by-domain).

### Manage members

On **Current members**, the filters next to the search box narrow by status (**Current members**, **Active**,
**Disabled**, **Removed**, **Everyone**), by **Internal** or **External**
people and by role. An applied filter reads whole, for example **Status:
Current members**. Each member's menu offers:

- **View details**: their roles, what they own and what they can access (access
  groups, direct grants, API keys, owned assets and schedules, assigned
  findings, pentest engagements).
- **Change roles**: add or remove roles, then save. Giving someone a privileged
  custom role (one that carries full data access or manages members, teams,
  roles, API keys, the secret store or settings) asks you to confirm your
  identity again.
- **Reset 2FA**: signs the member out everywhere and lets them sign in with their
  password alone until they set up two-factor authentication again (at their
  next sign-in if the organization requires it). Use it only after confirming
  their identity. The member is notified by email and the reset is audited.
- **Transfer ownership...** (owner only, on another active member who has
  two-factor authentication on): see [Transfer ownership](#transfer-ownership).
- **Disable** / **Re-enable**: disabling ends the member's access at once
  (sessions end, API keys are suspended, the scans, report schedules and
  workflows they own are paused) but keeps their groups, grants and ownership so
  you can re-enable them later.
- **Remove...** (called **Offboard** before v0.38.1): ends access for good. API keys are revoked and their access
  groups, grants, pentest engagements and roles are removed. The wizard asks you
  to hand their work to someone else (**Choose a new owner**) or return it to the
  queue unassigned. The membership stays as a record so history keeps their
  name; inviting them again later starts from zero.
- **Erase personal data** (owner only, removed members): replaces the
  person's name and email with an anonymous label everywhere and clears their
  credentials. Findings, comments and audit history stay, attributed to the
  label. This cannot be undone.

Protections:

- The **owner** cannot be disabled or removed, and the owner role
  is never granted through **Change roles**: ownership moves only with
  **Transfer ownership**.
- Only the owner can change, disable or remove another **administrator**, or
  reset an administrator's or owner's two-factor authentication. Other
  administrators see these actions disabled with that explanation.

### Remediator and Remediation lead
<a id="fixer-and-fix-lead"></a>

From v0.36.1 two built-in roles are for people who fix findings, such as
developers and system owners. Choose them like any role: for a member, in an
invitation or in a directory group mapping. Nobody gets them by the upgrade.
Before v0.38.2 they were called Fixer and Fix lead.

- **Remediator** sees the findings assigned to them and those on assets they or
  their team own. They comment, start a fix, mark it applied with a note, and
  ask security for a false positive or a risk acceptance. They cannot close,
  verify, dismiss, re-score, assign or delete a finding, and they have no access
  to scans, sensors, integrations, members or settings.
- **Remediation lead** also assigns findings and plans remediation tasks, in the same
  data.

A Remediator without access to dashboards lands on **My work** after signing in. Send them
[Fixing findings](../start/fixer.md), a one-page introduction. See
[Built-in roles](../identity/roles-and-permissions.md#built-in-roles).

### Transfer ownership

An owner asks another active member to become the owner: **Transfer
ownership...** in that member's menu, then choose what you become afterwards
(administrator, member or viewer) and **Ask to transfer**. Nothing changes until
the person accepts, within 72 hours, after signing in again; a banner on
**Members** shows the request to both of you, with **Accept ownership**,
**Decline** and, for the current owner, **Cancel transfer**. The new owner must
be active, have two-factor authentication on and not be managed by another
organization. A service account cannot own an organization.

### Leave the organization

Any member, whatever their role, can leave from **Organization settings › You in this organization ›
Membership**, **Leave organization**: access
ends at once and the member's API keys for this organization are revoked. From
v0.32.0 leaving no longer signs you out: the sessions that organization's identity
provider started end, other sessions stay, and with no organization left you land
in your account space. The only owner cannot leave: the button is disabled, says
to transfer ownership first and offers **Transfer ownership**.

## Roles

OpenCTEM uses **allow-only, role-based access control**: a member's abilities are
the union of the permissions their roles grant. There are no deny rules.

![The Roles settings page with Create role, search and the roles list]({{ site.baseurl }}/assets/images/identity/roles.png)
*Figure: Organization settings, Roles: the built-in roles and their permission counts.*

**Organization settings › People and access › Roles** (`/settings/roles`) lists the roles. The cards
**Roles**, **System roles** and **Custom roles** also act as filters. Columns:
**Role**, **Risk** (a label from **Low risk** to **Full control** with a line
such as "Changes assets, findings and 2 more"), **Data access**, **Level** and
**Created**.

The built-in **system roles**:

| Role | Can do |
|---|---|
| **Owner** | Everything, including deleting the organization and owner-only settings |
| **Admin** | Manage members, roles and most settings |
| **Member** | Create and edit resources (assets, findings, scans, ...) |
| **Viewer** | Read only |
| **Remediator** (`fixer`) | Work on the findings assigned to them or on their and their team's assets |
| **Remediation lead** (`fix_lead`) | Remediator, plus assigning findings and planning remediation tasks |

Remediator and Remediation lead are new in v0.36.1 (see [Remediator and Remediation lead](#remediator-and-remediation-lead)).

System roles cannot be edited or deleted.

### Create a custom role

1. Click **Create role**. Optionally **Start from a template** (for example
   Security analyst, Remediation owner, AppSec engineer or Auditor): it fills in
   the description, permissions and data access, which you can still change.
   The templates are listed in the
   [role and permission matrix](../identity/authorization/roles-matrix.md).
2. Enter a **Role name** and an optional description.
3. Choose the **Permissions** (search, or use the shortcuts to select all read
   or all write permissions).
4. Decide on **Full data access**: on, the role sees every asset; off, it sees
   only the assets of the member's teams.
5. Save. The role can now be assigned when you invite or manage members.

You can only put permissions into a role that you hold yourself, so you cannot
create or edit a role more powerful than you. **Edit role** and **Delete role**
are available on custom roles only; a role that members still hold cannot be deleted: remove it from them first. A role created from a template never changes when the
template does: when a newer template version exists, the role shows **Template
update available** with what it would add and remove, and **Apply update** keeps
your own changes (full data access is never changed by an update).

Permissions come **only** from roles. Teams decide which data a member sees,
never what they can do.

## Teams and assignment rules

See [Asset owners and assignment rules](asset-owners.md) for owners, direct access grants and assignment rules step by step.

**Organization settings › People and access › Teams** (`/settings/teams`) organizes members into teams
that control which assets they can see.

> Members who are in no team see no assets or findings until you add them to a
> team or grant them an asset. Owners, admins and roles with full data access
> see everything.

### Teams

- Click **Create team**, enter a **Team name** (for example "Security Team" or
  "DevOps") and an optional description.
- Click a team to open its details. The header shows the name, the description
  and the creation date (edit the name and description with **Edit**; **Copy
  ID** is in the menu). The sheet opens on **Members**; the other tabs are
  **Assets**, **Access** and **Scope rules**, and the tabs show their counts:
  - **Members**: **Add member** (search by name or e-mail, pick one or more people and their role in the team) or
    remove one.
  - **Assets**: **Assign asset** or **Bulk add**, choosing an **Ownership type**:
    **Primary** (main owner with full access and responsibility),
    **Secondary** (co-owner), **Stakeholder** (view access, receives critical
    notifications) or **Informed** (no direct access, receives summary
    notifications). Removing an asset removes the team's access to it.
  - **Access**: the presets that give members what they can do and see, then the
    team's **Custom roles**: see [Give a team access](#give-a-team-access).
  - **Scope rules**: **Add rule** (from v0.33.1 the form opens with a **Suggested** list built from your assets' tags and asset groups, a tag that names the team first; **Use** fills the form and nothing is saved until you save) to assign assets to the team automatically,
    either by **Tag match** (up to ten tags, **Any (OR)** or **All (AND)**) or by
    **Asset group match** (up to five asset groups), with an ownership type and a
    priority (0 to 100, higher first). **Preview** shows how many assets a rule
    matches, are already assigned and would be added; **Reconcile** applies it.
- Each row shows the team's **Members** and **Assets**. **Edit** and
  **Delete team** are in the row menu (deleting asks for confirmation).

### Give a team access

Instead of creating a role first, let a team carry what its members can do and
which assets they see. Everyone you add to the team inherits both at once, and
loses both when they leave the team or their membership ends.

1. Open the team and go to the **Access** tab, or choose the access in the
   **Create team** form.
2. Under **What members can see**, keep **Specific assets** (the team's scope
   rules and assigned assets) or choose **All assets** (only an owner can).
3. Open **Let the team do more (optional)** and tick one or more **presets**. Each preset is a
   ready-made set of permissions for one kind of person, such as Security
   analyst, Vulnerability manager, Remediation owner, Auditor or CTEM program
   lead, and shows what it is for. Several presets combine: members get
   everything any of them allows. Tick none for a team that only scopes data.
4. **Save access**, then add people on the **Members** tab, with an optional end
   date. A member's profile lists what they inherit under **Access from teams**.

An administrator who is not the owner can create a team with access too. The
confirmation is asked first; if you cancel it, no team is created. Whoever creates
a team with access is not put into it, unless they own the organization.

A team that sees all assets, or whose preset sees all assets, is marked
**Elevated access**. Only an owner sets or changes it (after signing in again),
every change is audited, and adding or removing people needs the members
permission, so a team lead cannot put someone in. People from outside your
organization and service accounts cannot join a team that sees all assets, and
owner and administrator are never granted through a team.

When a preset's template changes, the team shows **Update available**; review it
and choose **Apply update**. Nothing changes until you do. The role behind a
preset is managed by the team: it does not appear in **Organization settings › People and access ›
Roles** and cannot be edited or assigned by hand. Under the presets, the **Access** tab
lists the **Custom roles** you bound to the team by hand, each with its **Give
the role to a person** action.

**Outside members and full data access.** A team that has members from outside the
organization (external members or service accounts) cannot carry a full-data
role or preset; the platform refuses it (`TEAM_EXTERNAL_FULL_DATA`). On the
**Access** tab, full-data roles and presets are switched off while the team has
outside members, and a notice names them with three ways forward: **Show them**
(the **Members** tab filters to **Outside organization only**), **New team
without them**, or **Give the role to a person** directly. The **Members** tab
marks outside members, and **Add member** does not offer an outside person for a
team that gives full data access. `GET /api/v1/groups/{id}` returns
`carries_full_data` and `outside_members` (up to 20) to a caller who may read the
team's members, and each item of `GET /api/v1/groups/{id}/members` carries
`outside` and `service`.

### Assignment rules

The **Assignment rules** tab routes matching assets and findings to a team
automatically, so you do not have to assign everything by hand.

1. Click **Create assignment rule**.
2. Enter a **Name** and an optional description.
3. Set the **Priority**. The rule with the highest number is applied first; this
   matters only when several rules match and one of them sets a finding priority.
4. Pick the **Target team**.
5. Add **Conditions** (optional): **Asset type** and/or **Severity**.
6. Save.

From a rule's menu, **Test rule** reports how many findings the rule matches.
Rules can be **Active** or **Inactive**, edited and deleted.

## Sign-in policy

**Organization settings › Sign-in and security › Sign-in** (`/settings/sign-in`) holds the
organization's sign-in rules. Administrators can read them; only the owner can
change them, after signing in again (step-up). The page saves with the bar at
the bottom, shows who changed it last, and lists any change that weakens
protection (for example two-factor no longer required or an emptied IP
allowlist) for confirmation before saving. Every owner and administrator gets an
in-app notice naming who changed what, and the audit log records such a change
with **High** severity.

![The Sign-in tab of the Sign-in settings: two-factor authentication, re-verification, new accounts and network restriction]({{ site.baseurl }}/assets/images/identity/authentication.png)
*Figure: Organization settings, Sign-in.*

The **Sign-in** tab has **Two-factor authentication**, **Re-verification**,
**New accounts** and **Network restriction**. The **Joining** tab has **Who may
join**, **Personal accounts**, **Verified domains**, **Trusted organizations**
and **SSO changes**.

On the **Sign-in** tab:

- **Require for everyone**: members who sign in with a password
  must set up an authenticator app at their next sign-in. Members who sign in
  through SSO use their identity provider's two-factor settings.
- **Require for owners and administrators**: the same for the
  roles that can change the organization, even when other members do not need
  it. On for every new organization; an organization created before the setting
  existed keeps it off until an owner turns it on.
- **Email verification**: **Auto (recommended)** requires verification only when
  email (SMTP) is configured; **Always require** forces it (SMTP must work). An
  organization that once saved "never" is treated as **Auto**. The setting governs
  accounts invited into this organization; under public sign-up the platform
  verifies every address regardless.

Further sections:

- **Network restriction** (**Sign-in** tab): an **IP allowlist** (one IP
  address or CIDR range per line; empty means no IP restriction). **Allowed
  email domains** is on the **Joining** tab. The
  page shows your current IP so you do not lock yourself out, and refuses a list
  that would lock you out.
- **Approve new SSO members** (**Joining** tab, under **Who may join**): people
  your SSO admits for the first time wait, with no access, until an administrator
  approves them in **Members** (their menu offers **Approve** instead of
  **Re-enable**).
- **Who can be invited**: **Anyone**,
  **Verified domains only** or **Verified and allowed domains**. It applies when
  an invitation is sent and when it is accepted; people outside the organization
  are always marked as such. **Require an end of access for people outside**
  asks for an end date (90 days by default, 365 at most) for outside people no
  organization manages, such as personal addresses.
- **Personal accounts**: **Allowed with two-factor** (they prove a second factor
  at every sign-in), **Allowed** or **Blocked** (they cannot be invited, and
  existing ones cannot open the organization; nothing is deleted). When the
  organization enforces SSO, an owner can add a member as an **SSO exception**
  (with a **Reason** and an **Until** date) so they can sign in without it.

What scan jobs may do on your sensors (private targets, out-of-band callbacks,
custom templates, the tool User-Agent and TLS, sensor identity and key binding,
shared sensors) is on **Organization settings › Scanning ›
[Sensor job safety](10-settings-and-integrations.md#sensor-job-safety)**.

**Single sign-on** (SAML or OIDC) and verified domains are configured per
organization by the **platform administrator**, not on this page; the page says
so and tells you whom to contact. When the platform administrator proposes an SSO
change, an owner approves or rejects it under **Organization settings › Sign-in and security › Sign-in**,
**Joining** tab, **SSO changes**; nothing takes effect until an owner
approves it. Once a domain is verified for SSO, an owner decides under
**Organization settings › Sign-in and security › Sign-in › Joining › Verified domains** who may join with it (see
[Sign-up and invitations](../identity/sign-up-and-invitations.md#joining-by-domain)).
See [Identity and access](../identity/index.md).

## Directory sync (SCIM)

**Organization settings › People and access › Directory sync (SCIM)** (`/settings/scim`) lets your
identity provider create and remove accounts automatically. Owners generate, rotate and revoke
tokens; administrators see them.

1. Click **Generate token**. In **Generate SCIM token**, give it a **Name** (for example the
   identity provider's name), choose **Expires after** (30, 90, 180 or 365 days), click
   **Generate** and confirm your identity. Copy the token in **Copy your SCIM token**: it is shown
   once.
2. Configure your identity provider with the base URL shown under **SCIM endpoint** (**Copy base
   URL**) and the token.
3. Before a token expires, **Rotate** it on its row: the new value is shown once and the old one
   keeps working for 24 hours. **Revoke** a token when you no longer need it.

The list shows each token's status (**Active**, **Expired**, **Revoked**), when it was created, last
used and when it expires. Under **Group roles** a group of your identity provider gives its members
the Admin, Member, Remediation lead, Remediator or Viewer role (only the owner can map a
group to Admin). See [SCIM](../identity/scim.md).

## API keys

**Organization settings › People and access › API keys** (`/settings/api-keys`) creates keys for scripts
and tools that call the API.

![The API keys page: Generate API key, the keys list and the maximum key lifetime]({{ site.baseurl }}/assets/images/api/api-keys.png)
*Figure: Organization settings, API keys.*

1. Click **Generate API key**.
2. Enter a **Name** and an optional description.
3. Tick the **Scopes** the key needs (for example `assets:read`,
   `findings:read`). These keys are read-only, so the dialog offers read scopes
   only. Scope each key to the minimum it needs. For a job that sends scan
   reports, use an [import-only key](../scanning/ci-import-key.md) of a service
   account.
4. Choose when it **Expires**: 7, 30, 90 (the default), 180 days or 1 year. Every
   key expires, and the dialog offers only lifetimes within the organization's
   maximum (see below).
5. Copy the key. It is shown once.

Each key shows its scopes, expiry and last use; you can **Revoke** or **Delete**
it. See [Authentication and API keys](../api/authentication.md).

### Maximum key lifetime

The **Maximum key lifetime** card sets how long new keys may live: **Days** from 1
to 365, 365 by default (`GET` and `PUT /api/v1/organization/settings/api-keys`).
It applies to every way of making a key: API keys, service account keys and the
MCP connection key; a longer `expires_in_days` is refused, and so is any request
while the policy cannot be read. Raising the maximum needs a recent sign-in, is
audited at high severity (`tenant.api_key_policy_updated`) and every owner and
administrator is told; lowering it applies at once.

Existing keys keep their expiry. A key made for longer than the current maximum
is marked **Over the maximum** in the list (`exceeds_org_max` in the API). A week
before a key expires, the person who made it gets one in-app notice.

## Outside AI apps (MCP)

**Organization settings › AI › Outside AI apps (MCP)** (`/settings/mcp`) connects an AI
application (any Model Context Protocol client) to your organization's data, as
the person who connects it and never beyond what that person can see. Before v0.38.0 the
page is called **AI assistants (MCP)** and stands under **People and access**.

Only people on **Organization settings › AI › Who can use AI** can use a connection
or a key. The list starts empty.

A strip under the title shows the state: **On** or **Off**, **Read-only** or **Read and
comment**, **Approved applications only**, how long connections last and the
highest TLP. The tabs:

- **Connect**, for everyone: answer **Where does your AI run?** and follow the steps. Most people
  sign in here, with no key to copy. If your organization has not approved the application, choose
  **Request access** on the consent screen. For a script without a person choose **Make a key**: pick
  **Read findings and assets** or **Write pentest reports** and an expiry, then copy the key (shown once).
- **Applications** (owners and administrators): the **Access requests** members made, which an
  administrator approves (every member can then connect applications from that publisher, each person still
  approving what it may do) or declines; the **Approved publishers**; and, under **Advanced**, whether
  **Allow unverified applications** (not recommended).
- **Connections** (owners and administrators): every connected application in
  the organization, each of which can be disconnected.
- **Policy** (owners and administrators; saving needs a recent sign-in): **AI assistants** on or off,
  **What assistants may do**, and the limits **Connections last (days)**, **Highest TLP sent to AI
  applications**, **API keys on the MCP server** and **Require proof of possession (DPoP)**, and
  whether applications may read details and evidence of findings. Changes apply to existing connections at once.

Your own connections are under **Organization settings › You in this organization › My connected AI
apps**. See [Connect an AI application](12-connect-an-ai-assistant.md),
[What your AI app can do](what-your-ai-app-can-do.md) and [MCP server](../api/mcp.md).

## Audit log

**Organization settings › Sign-in and security › Audit log** (`/settings/audit-log`) records who did
what, when and with what result. Reading it needs the audit permission (owners
and administrators) and **full data access**, because the log names assets and
findings: without the permission the page shows **Access denied**, and with a
restricted data scope it shows **Full data access required**; ask an
administrator to widen your data access.

![The Audit log page with Check integrity and Export, and recent actions with their actor, resource, result and severity]({{ site.baseurl }}/assets/images/security/audit-log.png)
*Figure: Organization settings, Audit log.*

- Cards for the last seven days: **Events (7 days)**, **Successful**, **Failed**
  and **Denied**.
- Search by actor, action or resource, hide events performed by the system
  itself, and filter by **Result** and **Severity**.
- Click an event to see who did it and when, the request (IP address, request
  ID), the changes and the metadata. Request and resource IDs can be copied.
- **Export** downloads the events that match the current filters as **CSV** or
  **JSON lines**, newest first and at most 50,000 events (narrow the filters for
  more). The export itself is recorded in the audit log. Spreadsheet formulas
  in the CSV are neutralised.

See [Audit log](../security/audit-log.md).
