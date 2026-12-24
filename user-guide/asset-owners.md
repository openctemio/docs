---
title: Asset owners and assignment rules
parent: User guide
nav_order: 4.7
---

# Asset owners and assignment rules

Three things decide who is responsible for an asset and its findings, and who
can see them:

- **Owners**: the people or teams accountable for an asset. A primary or
  secondary owner also sees the asset and its findings.
- **Direct access grants**: let one member see one asset, without making them
  an owner.
- **Assignment rules**: send new findings to a team automatically, based on
  the finding and its asset.

None of them adds permissions. What a person can do with an asset they see is
still decided by their role.

## Who can do it

| Action | Permission |
|---|---|
| See an asset's owners | `assets:read` |
| Add a **Stakeholder** or **Informed** owner, change an owner's type | `assets:write` |
| Add, change or remove a **Primary** or **Secondary** user owner, or a team (group) owner | also `team:groups:write`, because it changes who can see the asset |
| Remove an owner | `assets:delete` |
| See, grant and revoke **Direct access** | `team:groups:read` to see, `team:groups:write` to change |
| See and test assignment rules | `team:assignment_rules:read` |
| Create and edit assignment rules | `team:assignment_rules:write` |
| Delete an assignment rule | `team:assignment_rules:delete` and the **Owner** role |
| Assign unassigned findings to their asset owners | `findings:assign` |

By default owners and admins can do all of this except that only the owner
deletes assignment rules. Members can add stakeholder and informed owners;
they cannot name primary or secondary owners, remove owners or manage rules.

## Owner types

| Type | Meaning | Sees the asset |
|---|---|---|
| **Primary** | Accountable owner, the main point of contact for this asset. | Yes |
| **Secondary** | Backup owner, covers when the primary owner is unavailable. | Yes |
| **Stakeholder** | Has an interest in the asset but does not operate it day to day. | No |
| **Informed** | Told about changes and incidents but takes no action. | No |

An owner is one member or one team. A team owner works like the team's own
asset assignment: every member of the team sees the asset. A primary or
secondary owner's assets also count as theirs in "assigned to me" finding
views.

The owner pickers also offer **Regulatory**. The server does not accept it
yet, so choosing it fails with **Failed to add owner** (see
[Troubleshooting](#troubleshooting)).

## See the assets you own

From v0.36.2 the asset list's **Views** menu has the view **Mine**. It lists the
assets on which you are a primary or secondary owner by name, with the list's
usual columns and filters. A team's ownership and the other owner types do not
count. **My work** shows **Assets I own** with the count when you may read assets
and own at least one.

A saved or shared view with **Mine** shows the assets of the person who opens it.
In the API it is `owned_by=me` on the asset list and its counts (`owned_by = me`
in query text); `me` is the only value.

## Set the owners of one asset

1. Open the asset and go to the **Owners and access** tab (in the side panel
   of the inventory, the tab is **Owners**).
2. Under **Owners**, click **Add owner**.
3. In **Owner**, pick a member (under **Users**) or a team (under **Groups**).
   Choose the **Ownership role** and click **Add owner**.
4. You see **{name} added as {role} owner**, for example **Ana added as
   primary owner**, and the owner appears in the list with **Assigned by** and
   your name.

To change an owner's type, open the owner's menu, click **Edit**, choose the
new **Ownership type** in **Edit ownership type** and click **Save** (**Owner updated
successfully**). To remove an owner, click **Remove** and confirm **Remove ...
as an owner of this asset?** (**Owner removed successfully**).

Owners can also come from elsewhere; the list marks them:

- **Assigned by a scope rule**: a team's scope rule assigned the asset (see
  [Teams and assignment rules](02-team-and-access.md#teams-and-assignment-rules)).
- **Matched from the owner reference**: an import or connector named the owner.
  Removing such an owner also clears the asset's owner reference, so the next
  import does not add them back.

You cannot make yourself a primary or secondary owner unless you are an
admin. This stops a member who is leaving a team from keeping its assets by
naming themself owner.

## Set owners on many assets

1. In **Discovery › Assets**, select the assets.
2. In the bulk bar, click **Assign owner**.
3. In **Assign owner**, pick the **Owner** and the **Ownership role**
   (**Primary** by default), then click **Assign owner to 12 selected** (the
   number you selected).
4. You see **Assigned {name} as {role} owner** with how many assets changed.
   An asset where that owner already exists counts as failed and keeps its
   owner.

The bulk action only adds owners. To remove or change owners, do it on each
asset.

## Find assets with no owner

**Discovery › Assets › Needs attention**, reason **No owner**
(`/assets/attention/no-owner`), lists the assets with no owner at all, riskiest
first, beside the list of reasons: "Findings on these assets have nobody to assign to." Any owner type
counts, so an asset with only a stakeholder is not listed; a direct access
grant does not count. Select assets and use **Assign owner** from the bulk bar.
When nothing is left you see **Nothing needs attention here**.

## Confirm that you still own an asset

From v0.35.0 the owners of crown jewels and of public assets rated critical or
high are asked now and then whether the asset is still theirs. This is on by
default. An owner of the organization or an administrator turns it off with
**Ask owners to confirm** (**Organization settings › Findings and assets › Asset
lifecycle**, section **Owner confirmation**), and sets how long an answer lasts
with **Every N days**, from 30 to 730 (180 by default). Each person who owns such
an asset gets one notification in the app that names the assets, and one reminder
after 14 days. Teams that own an asset are not asked. The question never blocks
anything and never removes an owner.

**Discovery › Assets › Needs attention**, reason **Owner not confirmed**
(`/assets/attention/owner-not-confirmed`), lists the assets still waiting for an
answer. Select assets and use **Yes, mine** or **Not mine** in the bulk bar (up
to 200 at a time), with an optional note.

![The Owner not confirmed reason of Needs attention: the key assets whose owners were asked and did not confirm yet]({{ site.baseurl }}/assets/images/user-guide/owner-not-confirmed.png)
*Figure: Assets, Needs attention, Owner not confirmed.*

- **Yes, mine** records the confirmation and the asset leaves the list until
  the next interval.
- **Not mine** keeps the owners as they are, marks the asset as disputed and
  tells the other user owners and the administrators. They stay the owner until
  an administrator changes it.
- You can answer for an asset only if you are one of its owners or can edit
  assets; others are left out of a bulk answer and counted in the message.

## Give one member access without ownership

Use a direct access grant when a member needs to see one asset (for example a
contractor checking a fix) but is not responsible for it.

1. Open the asset's **Owners and access** tab and go to **Direct access**.
2. Click **Grant access**, pick the member and click **Grant**. You see
   **Access granted**.
3. To end it, click the revoke button on the grant and confirm **Revoke the
   access of ... to this asset?**. You see **Access revoked**. The member
   loses access unless one of their teams still holds the asset.

A grant has no end date: revoke it when it is no longer needed. Grants marked
**Created it** were added when a member created the asset; **From ownership**
grants replaced a former owner's access. You cannot grant access to yourself.

## Assign findings to asset owners

On **Findings**, group the list by owner. When there is an unassigned group,
click **Assign to asset owners**. The dialog **Assign unassigned findings to
their asset owners?** says what happens; click **Assign to owners**. Each open
finding that has no assignee goes to the first of these its asset has:

1. the primary owner who is a person;
2. the secondary owner who is a person;
3. the owning team, primary before secondary. The finding is routed to the team
   and appears in its members' **My team** work; nobody is named.

Findings that already have an assignee stay as they are. A suspended member or
an inactive team is passed over, and stakeholders and informed owners never
receive findings. A **Confirmed** finding given to a person moves to **In
progress**; a **New** one stays **New**, because assigning is not triage.

The message afterwards says how many findings were assigned, how many of them
went to a team, and how many have no asset owner. Click **Show** in it to open
the **No owner** list (`/findings?no_owner=true`): findings with no assignee,
no team and no asset owner who could take them. Give their assets an owner,
then run **Assign to owners** again.

## Route new findings to teams with assignment rules

An assignment rule sends each new finding that matches its conditions to a
team. Rules never assign people or assets, and they do not change who can see
a finding: the data scope still applies.

1. Open **Organization settings › People and access › Teams** and select the
   **Assignment rules** tab (`/settings/teams?tab=assignment-rules`).
2. Click **Create rule**. In **Create assignment rule**, fill in:
   - **Name** (2 to 200 characters), for example `Critical findings to
     Security`, and an optional **Description**.
   - **Priority** (0 by default).
   - **Target team**: an active team of your organization.
   - **Conditions (optional)**: the **Asset type** and **Severity** values to
     match. Every condition you set must match; within one condition any value
     matches. With no conditions the rule takes every new finding.
   The form opens with a **Suggested** list on top: critical and high findings,
   and findings on the asset types you have. **Use** fills the form and you pick
   the team; nothing is saved until you save it. A rule an existing rule already
   covers is left out.
3. Click **Create rule**. You see **Assignment rule "..." created**, and the
   rule is listed as **Active**.
4. To check it, open the rule's menu and click **Test rule**. The test runs
   against up to 500 recent findings and changes nothing; you see **Rule
   matched 14 findings** (the number it matched).

How rules apply:

- Rules run on new findings only, from scans, imports and findings created by
  hand. Existing findings are not routed again when you add or change a rule.
- Every active rule that matches adds its team, so one finding can go to
  several teams. The order of rules matters only for the finding priority a
  rule can set (an API-only option): the server applies the highest
  **Priority** number first.
- The API offers more conditions than the dialog: finding type, finding
  source, asset tags and a file path glob (`file_path_pattern`), at most 50
  values per condition. See `POST /api/v1/assignment-rules`.

To change a rule, click it: the detail panel edits the name, description,
priority, team and **Active**. A rule turned off shows **This rule is
inactive** and routes nothing until you turn it on. The conditions cannot be
edited in the console; create a new rule instead. To delete a rule (owner
only), click **Delete** and confirm **Delete the assignment rule "..."?**: new
findings are no longer routed by it, and findings it already assigned keep
their team.

## Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| **Failed to add owner** with `Invalid ownership_type. Must be one of: ...` | **Regulatory** was chosen; the server does not accept it | Choose another type |
| `A primary or secondary owner can see the asset and its findings; naming one requires team:groups:write` | You lack `team:groups:write` | Choose **Stakeholder** or **Informed**, or ask an admin |
| `Adding a group as owner gives its members access to the asset; it requires team:groups:write` | Team owners change who sees the asset | Ask an admin |
| `You cannot make yourself a primary or secondary owner` | Self-promotion is blocked for non-admins | Ask an admin to name you |
| **{name} is already an owner of this asset** (`This owner is already assigned to the asset`, 409) | The member or team is already an owner | Edit the existing owner's type instead |
| `User not found` or `Group not found` | The member or team is not in this organization, or is inactive | Pick an active member or team |
| `You cannot grant asset access to yourself` | Self-grants are blocked | Ask another admin |
| `This user already has an access grant for the asset` | The grant exists | Nothing to do |
| **Select a target team** or **Enter a rule name** | A required field is empty | Fill it in |
| `target group not found` or `target group is inactive` | The team was deleted or turned off | Choose an active team |
| `Owner access required` when deleting a rule | Only the organization owner deletes rules | Ask the owner, or turn the rule off instead |
| `Insufficient permissions` | Your role lacks the permission in [Who can do it](#who-can-do-it) | Ask an admin |
| A rule matched nothing on new findings | Rules run only on findings created after the rule; conditions are all required | Use **Test rule** and loosen the conditions |

## Security notes

- **Owners can widen access.** Primary and secondary user owners and team
  owners see the asset and its findings, so naming or removing them needs the
  same permission as managing team access, and each such change is written to
  the audit log as an access grant or revocation. Stakeholder and informed
  owners grant nothing and are not audited as access changes.
- **Direct access grants are audited** ("Asset access granted to a user",
  "Asset access grant revoked") and never expire on their own: review them.
- **Assignment rules route, they do not grant.** A finding sent to a team is
  still shown only to people whose data scope covers its asset. Creating,
  changing and deleting rules is audited.
- **No self-service escalation.** You cannot make yourself a primary or
  secondary owner or grant yourself access; only the owner deletes rules.
- **Answers are audited** ("Owner confirmed an asset", "Owner said an asset is
  not theirs"), and changing the owner confirmation settings is audited too.
- Every owner, grant and rule belongs to one organization; another
  organization's asset, member or team answers "not found".
