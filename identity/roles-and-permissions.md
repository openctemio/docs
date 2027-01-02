---
title: Roles, groups and permissions
parent: Identity and access
nav_order: 2
---

# Roles, groups and permissions

Access inside an organization is decided by three independent checks:

| Layer | Question it answers | Set by |
|---|---|---|
| Roles and permissions | *What kind of action* may this person take (read findings, run scans, manage members)? | Built-in and custom roles, directly or through a team |
| Data scope | *Which assets* (and the findings and other records linked to them) may they see and act on? | Teams and direct asset grants |
| Modules | Is this *feature* enabled for the organization at all? | Organization module settings |

A request must pass all three. Some actions also need a recent sign-in (step-up) or a second person's
approval. The [authorization reference](authorization/index.md)
is generated from the source:
- the [role and permission matrix](authorization/roles-matrix.md), with the role templates;
- [personas](authorization/personas.md), with the roles, team and data scope recommended for each;
- one permissions page per feature.

The design rules are in
[authorization-matrix.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/authorization-matrix.md).

## Built-in roles

Every organization has six system roles. They cannot be edited or deleted.

![The Roles settings page with Create role, search and the roles list]({{ site.baseurl }}/assets/images/identity/roles.png)
*Figure: The built-in roles.*

| Role (its key) | Level (sort order) | Sees all data | Summary |
|---|---|---|---|
| Owner (`owner`) | 100 | yes | Everything, including deleting the organization, approving SSO changes, minting SCIM tokens, changing administrators and transferring ownership. |
| Administrator (`admin`) | 80 | yes | Everything an owner can do except the owner-only actions. |
| Remediation lead (`remediation_lead`) | team role | no | A Remediator who also assigns findings and plans remediation tasks. |
| Remediator (`remediator`) | team role | no | Reads findings, assets, components, vulnerabilities, tasks and SLA in their data scope; comments; starts and claims their own fix; asks for a false positive or a risk acceptance. Never closes, verifies, dismisses, re-scores, assigns or deletes; no scans, sensors, integrations, members or settings. |
| Member (`member`) | 50 | no (data scope applies) | Day-to-day work: read and write assets, findings, scans and scope; no deletes, no member or role management, no sensor, secret store or content management, no audit log. |
| Viewer (`viewer`) | 20 | no (data scope applies) | Read-only, without the audit log, the secret store or assignment rules. Every new member (invitation, SSO or SCIM) starts here. |

The built-in roles other than Remediator and Remediation lead nest: viewer within member within administrator within owner. The level is only a
display and sort order.

The API, SCIM and the sign-in settings use the key.

The Remediator used to be called Fixer and the Remediation lead Fix lead, with the keys `fixer` and `fix_lead`. Requests
may still send the old keys. Audit log entries written before v0.38.7 keep them, so a search needs both. A new custom role
cannot take the name or key of a built-in role.

Beyond the built-in roles, the
[role templates](authorization/roles-matrix.md) are starting points for custom roles.

- Owners and admins pass every permission check. Actions reserved for owners are checked
  separately (for example deleting a group, deleting an assignment rule, deleting the organization,
  changing the 2FA requirement).
- A system role (admin, member, viewer, Remediator or Remediation lead) is changed only on the member (**Settings > People > Members**,
  change the role in the organization; `PATCH /api/v1/tenants/{tenant}/members/{id}`), never through
  the Roles API. Nobody is made owner by a role change: the owner hands the organization over with
  **Transfer ownership** on the Members page (to an active member with two-factor on, who accepts
  within 72 hours with their own step-up). Invitations can offer admin, member, viewer, Remediator or Remediation lead; never owner.
- Making someone an admin needs an owner and a recent re-authentication
  ([step-up](two-factor.md#step-up-re-authentication)). Only an owner can change the role of
  another admin. An organization always keeps exactly one owner.
- Granting a privileged role always needs step-up. Creating, editing or deleting a
  role, applying a template update and the other ways of granting a role (directly, through a team
  binding, team access or preset, an invitation, a new user or a member's team role) need step-up
  only when the organization asks for re-verification on sensitive actions, which is off by default.
  Outside the window the API answers `403 STEP_UP_REQUIRED` and the web console asks for the code,
  then retries. Taking a role away from a user is not gated.
- Permission changes take effect on the next request: permissions are re-read per request (cached
  in Redis and invalidated on change).

## Attack paths

Reading attack paths needs its own permission, `attack_surface:paths:read`. It covers attack-path scores and detail, exposure chains,
threat models (generating one also needs `assets:write`), the "attack paths to crown jewels"
dashboard widget and the MCP exposure-chain tool. Asset lists and relationships still need
only `assets:read`. The owner, admin and member roles have the permission; the viewer role does
not. An API key that should read attack paths needs its scope, and an MCP application asks for `mcp:paths.read`.

## Leaked accounts

Only owners and administrators see leaked accounts by default: the built-in Member and Viewer roles do not
hold `findings:credentials:read`. A custom role can hold **See leaked accounts**, **Handle leaked accounts** or **Show
leaked passwords**. See [Credential leaks](../user-guide/04-discovery.md#credential-leaks).

## AI answers

Whoever may open a finding reads what the AI wrote about it. `ai:runs:read` opens what was sent to the model
and what it cost. A client of a pentest campaign gets no AI answers.

## Custom roles

Owners and admins (or anyone with `team:roles:write`) create custom roles under
**Settings > People > Roles** (`/api/v1/roles`). **Create role**, with the field **Start from a template (optional)**, begins from one of the
[role templates](#role-templates). A template grants nothing until a role is created
from it. The role records the template and its version; when the template changes later the role
shows **Template update available** with what it adds and removes, and your own edits are kept when
you apply it. Every role shows a risk tier and what it views or changes.

In the role editor, **All read** selects only view-only permissions: reads that are not secret reads
(the API marks each permission `view_only` on `GET /api/v1/permissions`; one without the mark counts
as a change). The Roles list shows each role's risk and areas.

A role that members still hold offers no delete: the dialog says how many hold it now (also through a
team), says to remove them first and opens the role's member list. Delete, with the role's name typed,
is offered once nobody holds it.

### Role templates

You choose between ten templates, for a role and for a team:

| Template | For |
|---|---|
| **Security analyst** | Triages findings, assigns them, plans remediation tasks and confirms fixes. Does not accept risk or run scans. |
| **Security lead** (before: Vulnerability manager) | Everything a security analyst does, plus assignment rules, scans and deadlines. Does not accept risk. |
| **Risk approver** | Accepts or refuses what others ask for. Does not change findings. |
| **External tester** | Someone from another company: only the test campaigns they are a member of. |
| **Application security engineer** (before: AppSec engineer) | Scans code and dependencies, triages what is found and runs the CI gate. |
| **Tester** (before: Validation engineer) | Proves what can be exploited: test campaigns, simulations, targeted scans and retests. |
| **Bug hunter** (before: Researcher) | Tests the bug-bounty programs of their teams and reports findings. |
| **Executive** (before: Executive viewer) | Reads dashboards and reports of the assets their teams see, and changes nothing. |
| **Program owner** (before: CTEM program lead) | Sees everything, sets priorities and deadlines, and decides on risk. |
| **Auditor** | Reads everything, with the audit log and exports, and changes nothing. |

**Scan operator** is an addition to another template: it creates and runs scans on approved scope and does not change
findings. The [matrix](authorization/roles-matrix.md) lists the permissions of each.

Eight templates can no longer be chosen for something new. Roles and teams made from them stay as they are.

| No longer offered | Use instead |
|---|---|
| Bug-bounty triager, Threat intelligence analyst, Detection engineer | **Security analyst** |
| Validation lead | **Tester** |
| CI integrator, Sensor operator | the built-in role **Viewer**, or a custom role with the permissions you need |
| Remediation owner | the built-in role **Remediator** |
| Remediation lead (the template) | the built-in role **Remediation lead** |

The two built-in roles hold less than the templates they replace. A team that carries a template that is no longer offered
keeps it. Once you remove it and save, you cannot add it again. Through the API, using such a template for a new role or
team answers 400 `ROLE_TEMPLATE_NOT_OFFERED` and names what to use instead.

Roles and team presets created from an older template version keep their permissions and show
**Template update available** until you apply it.

A custom role has a name, a slug, a description, a level below 80, a list of permissions and a
**full data access** flag. Rules:

- You cannot put a permission into a role that you do not hold yourself, nor full data access unless
  you have it (owners are exempt).
- A custom role never makes someone an admin. The organization-level role (owner, admin, member,
  viewer) comes only from the system roles, and the Roles API takes custom roles only: granting or
  removing `owner`, `admin`, `member` or `viewer` there is refused with 400.
- Some permissions are reserved for owners and admins and can never be part of a custom role:
  sensor management (`sensors:write`, `sensors:delete`, `sensors:zones:write`,
  `sensors:zones:delete`, `sensors:egress:write`, `sensors:egress:delete`, `sensors:pair`, `sensors:approve`, `sensors:revoke`,
  `sensors:grant:narrow`, `sensors:grant:widen`) and CI trust
  (`scans:ci:write`: trust configurations, CI settings and code host connections, which admit
  upload credentials). The database refuses them too. CI gate policies and expected scans
  (`scans:ci:policy`) and break-glass (`scans:ci:override`, with step-up when the organization asks for it on sensitive actions, and an alert to every
  administrator) can be delegated: the **Application security engineer** [role template](authorization/roles-matrix.md) carries both, with
  `scans:ci:read`. **View CI Runs Only** (`scans:ci:runs:read`) shows just the CI runs of the
  repositories a person has access to, and why each one failed; the **Security analyst** and
  **Security lead** templates carry it, and roles made from them earlier get it only when you turn it on. Reading sensors, zones and commands (`sensors:read`, `sensors:zones:read`,
  `sensors:commands:read`) and queuing commands (`sensors:commands:write`) can be delegated
  in a custom role, but the commands `collect`, `config_update` and `cancel` stay with
  owners and administrators.
- A person can hold several roles. Their permissions are the union of all their roles, and they see
  all data if any of their roles has full data access.
- Custom roles belong to one organization.
- People outside the organization (an email domain it does not hold) can never be owner, and never
  get full data access through a team. A trust with their home organization can cap their role at
  member or viewer.
- A role that carries full data access or member, team, role, API key, secret store or settings
  administration is bound to a team, and the team's members changed, by the owner only, with a recent
  sign-in.

Assign custom roles under **Settings > People > Members** (**Change roles**, which also has the role in the
organization), or with `PUT /api/v1/users/{userId}/roles` (replaces the custom roles, keeps the
system role, accepts an empty list) and `POST /api/v1/roles/{roleId}/members/bulk`, which need
`team:roles:assign`. A custom role can also be bound to a team (below).

## Permissions

Permissions are named `module[:resource]:action`, for example `findings:triage` or
`attack_surface:scope:approve`. There are 192. `findings:request` lets a person ask for a false positive or a risk
acceptance without the right to edit findings; `findings:write` includes it. The groups:

| Group | Resources and actions |
|---|---|
| Core | `dashboard:read`, `dashboards:org:view`, `dashboards:org:manage`, `audit:read`, `settings:read`, `settings:write` |
| Assets | `assets:read/write/delete/import/export`; `assets:groups:*`; `assets:components:read/write` |
| Findings | `findings:read/write/delete/assign/comment/triage/severity/status/export/bulk_update/approve/fix_apply/verify/request`; `findings:lifecycles:write`; `findings:sources:retire`; `findings:views:share`; `findings:retest_checks:write`; `findings:exposures:*` and `findings:exposures:triage`; `findings:suppressions:read/write/delete/approve`; `findings:vulnerabilities:read`; `findings:credentials:read/write/reveal`; `findings:evidence:reveal`; `findings:remediation:read/write` |
| Automations | `automations:read`, `automations:write` (drafts, preview, validate, manual runs), `automations:publish` (go live, approve another person's version, roll back, pause, delete) |
| Scans | `scans:read/write/delete/execute/approve`; `scans:profiles:*`, `scans:sources:*` and `scans:sources:approve`, `scans:tools:*`, `scans:templates:*`, `scans:secret_store:*`, `scans:workflows:*`; `scans:content:read/write`; `scans:tenant_tools:read/write`; `scans:windows:manage/override`; `scans:ci:read/write/policy/override`; `scans:ci:runs:read` |
| Content catalog | `content:read`, `content:install`, `content:publish` |
| Sensors | `sensors:read/write/delete`; `sensors:commands:read/write`; `sensors:zones:*`; `sensors:egress:read/write/delete`; `sensors:pair`, `sensors:approve`, `sensors:revoke`; `sensors:grant:narrow`, `sensors:grant:widen` |
| Team | `team:read/update/delete`; `team:members:read/invite/write`; `service_accounts:manage`; `team:groups:read/write/delete/members/assets`; `team:roles:read/write/delete/assign`; `team:assignment_rules:*` |
| Integrations | `integrations:read/manage`; `integrations:scm:*`; `integrations:notifications:*`; `integrations:api_keys:read/write/delete` |
| Settings | `settings:sla:*` |
| Attack surface | `attack_surface:scope:read/write/delete/approve`; `attack_surface:scope:exclusions:approve`; `attack_surface:programs:read/write`; `attack_surface:paths:read` |
| Validation and pentest | `validation:read/write`; `pentest:campaigns:*`, `pentest:findings:*`, `pentest:retests:read/write`, `pentest:templates:read/write`, `pentest:checklists:manage`, `pentest:reports:write` |
| Compliance | `compliance:frameworks:read`; `compliance:assessments:read/write`; `compliance:mappings:read/write` |
| Reports, threat intel | `reports:read/write/manage`; `threat_intel:read/write` |
| CTEM | `ctem:cycles`, `ctem:attacker_profiles`, `ctem:business_services`, `ctem:compensating_controls`, `ctem:priority_rules`, `ctem:verification_checklists` (each read and write) |
| AI triage | `ai:runs:read`, `ai:work:assign` |
| AI work | `ai:work:assign_own` (let an AI agent the person connected take work) |
| AI knowledge | `ai:knowledge:read`, `ai:knowledge:manage` |
| AI care | `ai:settings:read`, `ai:settings:limit`, `ai:access:manage`, `ai:connections:manage` |

`*` stands for the read, write and delete actions of that resource. Outside AI apps (MCP) have their own
access settings (**Settings > AI > Outside AI apps (MCP)**); see [MCP](../api/mcp.md). The authoritative list is
`server/pkg/domain/permission/permission.go`; `GET /api/v1/permissions` returns it, and
`GET /api/v1/me/permissions` returns what you hold.

## Groups and data scope

Groups (shown as **Teams** under **Settings > People > Teams**) decide which assets their members can see. A
team grants no permissions by itself, unless a custom role is bound to it (see below). A group has a
type (`security_team`, `team`, `department`, `project`, `external`) and its own member roles (`owner`,
`lead`, `member`). An inactive team grants nothing; switching a team on re-grants its bound roles, so
it is checked like any other grant.

A member or viewer sees an asset, and everything linked to it (findings, exposures, components),
only when one of these holds:

- the asset is assigned to one of their active groups: directly (**Teams > group > Assets**), by an
  **assignment rule** that routes matching assets to the group, or by a group scope rule;
- someone gave them a **direct grant** on that asset (asset page, **Owners** tab, **Direct access**;
  API `POST /api/v1/assets/{id}/access-grants`). You cannot grant yourself access.

| Caller | Sees |
|---|---|
| Owner or admin | Everything in the organization |
| Custom role with full data access | Everything (not through an API key) |
| Member or viewer with at least one assignment | Only their assigned assets and linked records |
| Member or viewer with no assignment | Nothing |

Notes:

- Naming someone an **asset owner** does not give them access. Owners are accountable: findings are
  assigned to them and they get notifications, but they see the asset only through a group or a
  grant.
- You can only hand out scope you hold: a restricted user can assign only assets they can see and
  cannot add themselves to a group.
- Out-of-scope records answer `404`, not `403`, so their existence is not revealed.
- Scope ends when the membership is suspended or the account is disabled.
- Role assignments and direct grants do not expire. Team memberships and outside members can carry
  an end date; a membership past its end date stops granting scope at once. When the organization
  requires an end of access for outside people no organization manages, it is 90 days by default (at
  most 365; see [Sign-up and invitations](sign-up-and-invitations.md#people-outside-the-organization)).
- Counts on teams, business units and the scoping and attack surface summaries cover only the assets
  the reader can see.
- Dashboards and their summaries (finding counts, the executive summary, MTTR, threat-intel EPSS and
  KEV counts, validation and scan coverage, attack-path summaries) count the reader's own scope. A
  restricted reader whose role holds `dashboards:org:view` gets the organization's totals instead,
  with groups of 1 to 4 counted in "Other"; lists of findings (top risks, recent activity) stay in
  their own scope either way. Organization-wide history (risk trend, program metrics, CTEM cycle
  trends and a cycle's charter evaluation) needs `dashboards:org:view` or full data access. See
  [Whose data the dashboard shows](../user-guide/01-getting-started.md#scope-and-freshness).
- Pentest findings follow the campaign: anyone who is not an owner or admin sees and counts a pentest
  finding only as a member of its campaign, and the campaign's client role never sees a draft or
  in-review finding. This holds on dashboards too.
- The audit log needs full data access in addition to `audit:read`, and API keys never read it.

### Teams that carry roles

A custom role can be bound to a team (**Settings > People > Teams**, team roles; `POST
/api/v1/groups/{groupId}/roles`): every active member of the team holds it. Binding a role, and
changing who is in a team that carries roles, are grants: the person acting must be able to grant each
role and hold the team's assets, and nobody but the owner adds themselves. Only custom roles of the
organization can be bound, and a bound role cannot be deleted. Permission changes reach team members
at once.

A team can also carry access without any role being created first: its **Access** tab names one or
more presets (role templates) and whether members see **Specific assets** or **All assets**. Each
preset becomes a managed role of the team, which members inherit when they are added and lose when
they leave or their membership ends (`GET`/`PUT /api/v1/groups/{groupId}/access`). Managed roles cannot
be edited, deleted, given to a person, used in an invitation or bound to another team. Setting **All
assets** or a privileged preset, and renaming or deactivating such a team, is owner only with a recent
sign-in and audited at critical severity; outside members and service accounts never join an
all-assets team. When a newer version of a preset exists, the team says so and **Apply update** applies
it. Steps: [Give a team access](../user-guide/02-team-and-access.md#give-a-team-access).

Plan the rollout: create teams, assign assets (rules scale better than one-by-one), and make sure
analysts who need the whole inventory are admins, hold a full-data-access custom role, or are in a
team that holds every asset.

## Modules

Owners and admins can turn optional modules on or off per organization under **Settings > Organization > Modules**
(`/api/v1/tenants/{tenant}/settings/modules`). Routes of a disabled module answer
`403 MODULE_NOT_ENABLED` for everyone, owners included. The core modules (dashboard, assets,
findings, scans, team, roles, audit, settings) cannot be disabled.

Modules are a product switch, not a security boundary: if the module state cannot be read, the
request is allowed through and the permission and data-scope checks still apply.

## API keys

Organization API keys (`oct_...`) act as the user who created them, with a chosen subset of that
user's permissions, and are read-only on the REST API. The one exception is an
[import-only key](../scanning/ci-import-key.md) of a service account: it can only send scan reports
and read their result. A key never gets the owner/admin bypass or full data access. See [API authentication](../api/authentication.md).

## Platform administrators

Platform administrators are not organization roles. They use the separate admin console with their
own platform roles (base roles `platform_owner`, `platform_admin`, `platform_viewer`, formerly
`super_admin`, `ops_admin`, `readonly`; additional roles `operator`, `support`, `security_auditor`,
`billing`), and an organization token never works on admin routes or the other way round. An
administrator's account may also be an ordinary member of an organization, where it holds only its
organization role. See [Roles and elevation](../console/index.md#roles-and-elevation) and
[Identity and access](index.md#platform-administrators-and-organization-users).

## Permissions for managing AI

An organization can hand on the care of AI without making somebody an administrator. The built-in Owner and
Administrator roles have these four at once; no custom role changes, also not one copied from the Administrator. An AI
application, an AI agent, an API key and a service account never have one.

| Permission | Lets a person |
|---|---|
| `ai:settings:read` | See how AI is set up, its limits and queue, and the rules for outside AI applications. Never the provider's key. |
| `ai:settings:limit` | Pause AI in one press, turn parts off, lower limits and take back what was allowed. Turning on or raising stays with owners and administrators; others get `403 AI_LOOSENING_ADMIN`. |
| `ai:access:manage` | Choose [who can use AI](../user-guide/12-connect-an-ai-assistant.md#before-the-first-connection-who-can-use-ai), at most at their own level, and not their own entry or that of an owner or administrator. |
| `ai:connections:manage` | See, narrow and end people's AI connections, and stop details for them. |

### AI permission names

v0.38.7 gave the AI permissions names that start with `ai:`. The old names are still accepted everywhere, and nobody gains
or loses a right. A script that compares names in an answer needs the new ones.

| Old name | New name |
|---|---|
| `ai_triage:trigger` | `ai:work:assign` |
| `ai_work:take` | `ai:work:assign_own` |
| `ai_triage:read` | `ai:runs:read` |
| `ai_knowledge:read` | `ai:knowledge:read` |
| `ai_knowledge:manage` | `ai:knowledge:manage` |
| `ai_settings:read` | `ai:settings:read` |
| `ai_settings:limit` | `ai:settings:limit` |
| `ai_access:manage` | `ai:access:manage` |
| `ai_connections:manage` | `ai:connections:manage` |

Turning AI on, providers, masking and allowing data stay with owners and administrators. A save of the automatic triage,
use cases or assistant settings over somebody else's change answers `409`: reload and save again.

The built-in Member role can read approved [AI knowledge](../user-guide/ai-knowledge-sources.md) that is in
use and open to them.

