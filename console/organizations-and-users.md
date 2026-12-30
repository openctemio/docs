---
title: Organizations and users
parent: Platform console
nav_order: 1
---

# Organizations and users
{: .no_toc }

See how it works: [Organization suspension and deletion](../how-it-works/identity/organization-suspension-deletion.md).

The **Customers** group of the [platform console](index.md): the organizations on
the installation, the people who sign in, the requests for an organization and the
sign-up activity.

1. TOC
{:toc}

---

## Organizations

**Organizations** lists every organization with its status, owners, limits,
members, single sign-on setup, the latest sign-in of any member and creation date. The list does not carry owners'
email addresses: operations admins and above see the owners' domains, a read-only
administrator sees the owner count. Search by name or slug and filter
by owner (**With an owner**, **Without an owner**) or by **Status**. The Status column
shows **Active**, **Suspended** or **Deletion scheduled**. **Last member sign-in** is the
latest sign-in of any active member; sign-in times are kept per account, so a member's
sign-in to another organization counts.

![The Organizations page: New organization, search, Status and Owner filters and the list of organizations]({{ site.baseurl }}/assets/images/console/organizations.png)
*Figure: Platform console, Organizations.*

### Create an organization

Operations admin or above, with a confirmation:

1. Click **New organization**.
2. Enter the **Name**, the **Short name** (used in URLs; from v0.24.2 the SAML sign-in
   addresses no longer contain it), the **Owner email** and, optionally, the owner name and a
   description.
3. Click **Create organization**.
   - **A new person** (no account yet): an account is created and becomes the
     owner. The owner receives a one-time link to set a password by email, or,
     when the platform [e-mail](settings.md#e-mail) is off, the link is shown to
     you once to hand over (see [Without e-mail](#without-e-mail)).
   - **Someone who already has an account**: the dialog says "This person already
     has an account. They'll get an invitation to become the owner." (Without
     e-mail it says "Not sent: this server cannot send email" instead.) The
     organization is created with no owner, and that person gets an
     [ownership invitation](#ownership-invitations). Use this to give one person
     several organizations.

An organization created here is stamped with the deployment region (if one is
set) and has no limits until you set some.

### Ownership invitations

Nobody becomes the owner of an organization without accepting. When you create
an organization for an existing account (or change who is invited, below):

- The organization waits with **no owner and no member**: nobody can open it
  until the invitation is accepted. Its limits and settings apply as for any new
  organization, and you manage it from the console as usual.
- The person is emailed (when e-mail is on). After signing in they see a
  banner with **Review invitation** wherever they land, and **Organizations
  waiting for you** on **My account**. **Accept and become
  owner** asks them to confirm their identity (password, and their authenticator
  code when they use two-factor authentication) and needs a verified email
  address; then they own the organization. **Decline** leaves it to you.
- Only that account can accept: the invitation is tied to the account, not to the
  address, and it cannot be passed to someone else.
- It expires after 7 days. The organization list and Overview show **Waiting for
  owner to accept** (or expired, declined, canceled).

On the organization's **Members** tab, operations admins and above can:

- **Send again**: emails the invitation again and renews the 7 days (at most 5
  sends per invitation, 10 minutes apart).
- **Change invitee**: invites another existing account (the current invitation is
  canceled and that person told), or creates the owner's account for a new person.
- **Cancel invitation**: the person is told by email; the organization stays
  without an owner.

Each step needs a confirmation and is written to the admin activity log and to
the organization's audit log. Once someone has accepted, or anyone is in the
organization, the console can no longer invite an existing account into it.

**The owner's address was typed wrong** (from v0.35.0). While the owner has never
set a password or signed in, use **Change email** on the owner's row in the
**Members** tab. The new address must not have an account. Every earlier link and
invitation stops working, and a new one-time link is sent, or shown once when the
platform cannot send e-mail. It needs a reason and your authenticator code. Both
audit logs record the two addresses masked, and the other platform administrators
are told.

### Without e-mail

When the platform cannot send e-mail, nothing is sent and the console says so.
You hand things over yourself.

- **An existing account**: the **Owners** card, the dialogs and the **Members**
  tab show "Not sent: this server cannot send email" and the address where the
  person accepts (`https://<your app>/ownership-invitations`) with a **Copy
  address** button. That address is not a secret: only the invited account sees
  the invitation there, after signing in. Ask the person to sign in and open it.
  **Send again**, **Last sent** and **Sends left** are hidden. To give an
  expired invitation seven more days, use **Change invitee** with the same
  address.
- **A new person**: the one-time set-password link is shown once when the owner
  is created (24 hours, works once). If it is lost or expires, use **New setup
  link** on the owner's row in the **Members** tab (operations admins and above,
  with a reason and your authenticator code). It shows a new link once; the
  earlier one stops working. It is offered only for an owner who has not set a
  password and is in no other organization, and only while e-mail is off.

```mermaid
flowchart LR
    A[New organization<br/>owner email] --> B{Account exists?}
    B -- no --> C[Account created<br/>set-password link<br/>owner at once]
    B -- yes --> D[Organization with no owner<br/>invitation to that account]
    D --> E{Person in the app}
    E -- accept + confirm identity --> F[Owner]
    E -- decline --> G[No owner<br/>admin decides]
    D -- send again / change invitee / cancel --> D
```

### One organization

Open an organization for its tabs:

- **Overview**: owners and active members, limits and usage, sign-in (single
  sign-on and verified domains), slug, ID, creation date and recent administrator
  actions on it. Operations admins and above see the owners' addresses here; each
  view is written to the admin activity log (`organization.view`). A read-only
  administrator does not see the free-text suspension reason. **Dashboard data**
  shows the state of the figures behind the organization's dashboards;
  **Rebuild dashboard data** recomputes them, at most once per hour.
- **Members**: the organization's members (a read-only admin sees only the
  count). While an organization has no owner, **Create first owner** adds one
  (or, for an organization waiting for an ownership invitation, the invitation
  with **Send again**, **Change invitee** and **Cancel invitation**).
  When no owner can act (every owner's membership is suspended, or their account
  is blocked or erased), the Overview raises "without owner" and a super admin can
  use **Recover ownership**: it creates a new owner account and the set-password
  link goes to that person by email only. For 7 days after an owner was blocked in
  the console, another platform owner must approve this, one who already was a
  platform owner before the block. Unblocking the owner is quicker. Other members are added by the organization's owners and
  administrators, not from the console.
- **Limits**: caps for this organization, such as (from v0.36.3) monthly AI tokens, seats, assets, findings,
  sensors, API keys, platform scans a day and storage (`storage_mb`, which
  overrides the default storage quota). No limit applies unless one is set, except
  **Open invitations** (from v0.36.1): an organization can have at most 500
  invitations waiting for an answer, unless you set another number here. A
  lower limit never removes anything: additions over it are refused. Changing a
  limit needs an operations admin or the Billing role and a confirmation, and is audited. From
  v0.21.0 the number of SSO connections (SAML plus OIDC) is the limit
  `sso_connections`: at the limit only adding another connection is refused;
  changing or deleting one, signing in and requiring SSO keep working. Signing in
  through SSO and requiring it are security controls and are never denied.
  Features can also be denied to an organization: besides modules, the sign-in
  features `scim` (the SCIM API) and `sso.group_links` (SCIM group to role
  mappings); a control plane that still sends `sso.connections` or
  `sso.enforcement` is refused as an unknown feature. A denied feature refuses new
  configuration with `403 FEATURE_NOT_INCLUDED`. Nothing is taken away at once:
  sign-in through configured connections keeps working, SCIM keeps working for
  the 30-day grace, and SSO enforcement is switched off after that grace (the
  owners are told), so members are never locked out. Two-factor, session and
  audit controls are never features.
- **Single sign-on**: **Which identity provider does the organization use?** (**Microsoft Entra ID**,
  recommended, **Okta**, **Google Workspace** and **Other SAML**, all SAML with no secret to store,
  and **OIDC (advanced)**; an organization with SSO opens on the one it uses). SAML is set up on one
  page in four steps: add OpenCTEM to the provider, import the provider's metadata, **Test sign-in**
  and **Turn on**. The test runs every check of a real sign-in without saving anything, and
  **Turn on** works after a test passes; **Turn on without testing** is under **More**
  ([SAML 2.0](../identity/sso-saml.md#test-sign-in)). OIDC:
  the providers Microsoft Entra ID, Okta and Google
  Workspace, each with the redirect URI to register, built from `APP_URL`, and for Entra ID the ID
  token claims as copy fields. SAML and OIDC both have **Verify the email domain** (a DNS TXT record shown with
  copy buttons; automatic joining through SSO admits only addresses on verified domains), **Test
  sign-in** and, optional, **Require single sign-on**. Any role can read the tab: without the
  permission the steps show the saved values as text and, in place of each action, the role that
  can do it. Changes need the **Platform owner** role, acting as it
  ([Elevate](index.md#roles-and-elevation)), and a step-up confirmation. **Require
  single sign-on** is available once a provider is set up, a domain is verified for SSO, an owner or
  admin has signed in through the provider once and an owner has two-factor on; turning it on
  revokes the existing user API keys and AI connections unless you keep them; an owner can still
  sign in with a password and their second factor, audited. SAML and identity provider changes to
  an organization that has an owner apply only after that owner approves them in the organization's
  app under **Organization settings > Sign-in and security > Sign-in**, tab **Joining**, **SSO changes**; the tab
  shows **Waiting for an owner's approval** meanwhile. Step-by-step:
  [Microsoft Entra ID](../identity/sso-entra-id.md), [SAML 2.0](../identity/sso-saml.md),
  [Okta](../identity/sso-oidc.md#organization-sso-with-okta),
  [Google Workspace](../identity/sso-google.md).
- **Scope**: the organization's scan approval policy and its modules. Modules are
  available unless denied here; the organization then switches on or off what is
  available. Core modules are always on.
- **Activity**: administrator actions on this organization. It opens on **Changes** (writes, sign-ins, elevations and refused attempts); page views and the record written before each change are under **All events**.
- **Audit chain**: checks the integrity of the organization's audit log.
  **Re-check** verifies the chain and lists entries that do not verify. A super
  admin can re-sign (rebaseline) the chain when every break is explained; this is
  irreversible, asks you to type the organization's name and needs a second super
  admin's approval ([Approvals](security.md#approvals)).

### Limits with an end date

A limit can have an end date. From v0.38.2, when it ends, the limit it replaced applies again. Before, no limit set here
applied afterwards. Removing such a limit early also brings the earlier one back.

- **To choose what applies afterwards**, send `limit_after` with
  `PUT /api/v1/admin/tenants/{tenantId}/limits/{key}` (-1 means no limit).
- **Set before the upgrade to v0.38.2?** The limit it replaced is not known. `GET /api/v1/admin/limits/without-previous` lists
  these limits with their organization and end date (the first 500, and the total). For each, set a limit without an end date,
  or set it again with `limit_after`.

### Suspend an organization

In the **Danger zone** at the end of the **Overview** tab, **Suspend organization**
(operations admin, operator or platform owner, a fresh confirmation and a reason) closes the organization to every credential from the next request on:
sign-in and session refresh, API keys, MCP tokens, sensor keys, SCIM tokens, CI
run tokens and inbound Jira and GitHub webhooks answer
`403 ORGANIZATION_SUSPENDED` ("This organization is suspended — contact
support"). Its live connections close and its scheduled work (scheduled scans,
reports, retests, syncs, sweeps, sensor commands) is skipped. Nothing is deleted.

**Lift suspension** makes every credential work again; schedules that came due run
on their next tick. Both actions ask for a new code each time; one entered for an
earlier action does not count (from v0.35.1). Both write a critical row in the admin activity log.
Use suspension for abuse, an unpaid invoice or a security incident; use deletion
when the data must go.

### Delete an organization

There are two ways to delete an organization, and both delete everything in it:
assets, findings, scans, memberships, roles, settings and files. Member accounts
are kept (people may belong to other organizations). The rows of its audit log
are kept without a link to the organization.

- **The owner deletes it, with a 14-day grace period.** In the organization app,
  an owner uses **Organization settings › Organization › General**, **Delete organization**.
  The organization is closed to everyone at once (the same gate as a suspension)
  and the console shows **Deletion scheduled** with the date. Until that date any
  active owner can open the sign-in page, sign in (from v0.36.3 with any sign-in method) and choose **Cancel deletion**;
  everything works again as before. When the 14 days end, the
  `organization-delete` background job deletes it.
- **A super admin deletes it now.** **Delete now** in the **Danger zone** of the organization's Overview tab (any
  status) needs a super admin, a reason and a fresh code. It cannot be undone.
  When a second super admin exists, the console first asks for their approval
  (action `organization.purge`, the exact organization as target): the request
  appears under [Approvals](security.md#approvals), and you repeat **Delete now**
  within 24 hours once it is approved. The critical `organization.purge_requested`
  row (with the reason) is written before anything is deleted: when it cannot be
  written the request answers 503, nothing is deleted and the approval is handed
  back. `organization.purged` follows the deletion.

![The Another platform owner must approve dialog for deleting Example Corp now, over the organization page, with the reason for the request]({{ site.baseurl }}/assets/images/console/second-approval.png)
*Figure: Delete now asks for a second platform owner's approval.*

Data handling and erasure: [Data handling](../security/data-handling.md).

## Users

**Users** (roles that hold `platform.users.read`: platform owner, platform admin
and support) lists every account of the installation,
newest first. The **State** filter narrows it to **All**, **Active**, **Not
verified**, **Locked**, **Blocked**, **Two-factor off** or **Console administrators**. Search by
email, name or user ID (at least three characters). The list shows account facts
only, never what an organization holds, and every list view is recorded in the
admin activity log. Reads are limited to 120 a minute per administrator. Accounts
linked to a platform administrator are listed (and readable) only for a platform
owner; for other roles they are left out of the rows and the counts.

![The Users page: search, the State filter and every account with its state, sign-in method, organizations and last sign-in]({{ site.baseurl }}/assets/images/console/users.png)
*Figure: Platform console, Users.*

Open an account for its organizations, linked identities, active sessions and the
administrator actions on it.

### Why somebody cannot sign in

The sign-in page answers "Invalid email or password" for a wrong password, a locked
account and an unknown address alike, so the person cannot tell you which it was. The
console can: search **Users** for the whole email address, and a box says why
this address cannot sign in and what to do next. The same box is on the account's page.

| The box says | Do this |
|---|---|
| No account with this address | Check the spelling with the person, or invite them |
| Signs in with a provider, or through its organization | The person uses that sign-in button; the account has no password here |
| No password has been set | Give the person a reset link |
| The address is not verified | **Resend verification**, or **Mark email verified** while the server cannot send email |
| This account is blocked | The reason is on the account's page; **Unblock account** ends it |
| Locked until a time | Wait, **Unlock**, or give the person a reset link. Until then the right password is refused too |
| Another sign-in was refused | The person signs in with the password, then links the other sign-in under **Account > Security** |
| Wrong password or wrong code | A reset link; for a code, check the clock of the phone or use a backup code |
| Nothing stops this account | Compare the address the person types with this one |

Beside it are the tries that were refused in the last 30 days without leaving a trace on
an account, with how, how often, and first and last: a password for an address without a
password here, a refused Google, Microsoft or GitHub sign-in, and "Forgot password" without
a link. They stay after a restart or an upgrade. Refusals by an organization's own single
sign-on are not in it yet, and neither is "Forgot password" while the server cannot send email.

- There is no list to browse: the address is stored only as a keyed hash, for 30 days,
  also after the account is erased.
- Anybody can cause such tries, so the number kept a day is limited. The box says when
  some were not recorded; the cause does not depend on them.
- The person who signs in gets the same answer as before, and organizations see nothing
  of this. An administrator who may not see the accounts of platform administrators is
  told that the address may belong to one.

### Actions on an account

Each action asks for a reason, which goes to the admin activity log. **Sign out everywhere**, **Reset two-factor** and **Block account** are in a
**Danger zone** at the end of the page; the everyday actions stay under the name:

| Action | Effect |
|---|---|
| **Send password reset** | Emails the person a reset link, as "Forgot password" does. You never see the link. |
| **Resend verification** | Emails a new verification link; the previous one stops working. |
| **Unlock** | Clears the lockout after failed sign-ins. From v0.36.4 the page shows the failures that still count, and when and why the last counted one happened. |
| **Sign out everywhere** | Ends every session of the account, in every organization and on every device. |
| **Block account** / **Unblock account** | Blocks the account platform-wide: it cannot sign in, its sessions end now, and its API keys and MCP tokens stop working. Nothing it made is removed. Needs a fresh confirmation; a profile save cannot lift a block. Unblocking lets the person sign in again; old sessions stay ended. |
| **Copy reset link** (platform owner, only while the server cannot send email) | Creates a one-hour password reset link and shows it once, for you to hand over on a channel you trust. Any earlier link stops working. Refused for 7 days after email was turned off. It is stored only as a hash and never logged or written to the audit row. The person still needs their second factor. |
| **Mark email verified** (platform owner, only while the server cannot send email) | Marks the address verified. Do it only once you have confirmed the address is theirs. |
| **Reset two-factor** (platform owner) | Turns off two-factor authentication and ends every session, for someone who lost their device and backup codes and has no organization administrator above them. Another super admin must approve first ([Approvals](security.md#approvals)). |

**Send password reset** and **Resend verification** are offered while the server can
send email; the two link actions replace them while it cannot. The three platform
owner actions need the `platform.users.credentials` permission.

Platform administrator accounts are managed under
[Administrators](security.md#administrators), not here.

## Access requests

When sign-up is closed and **Let people request access** is on
([Sign-up](settings.md#sign-up)), people who cannot sign in may ask for an
organization. **Access requests** lists them with the company, requester, note and
status (**Pending**, **Email not confirmed**, **Approved**, **Rejected**). An
operations admin approves a pending request with a confirmation, which creates the
organization (name and slug editable) with the requester as its owner, or rejects
it. An existing account becomes the owner only when the requester confirmed the
address by email (refused with 409 otherwise), and is emailed that the request
was approved. Nobody decides a request made by their own account or with their
own email (403). A read-only administrator sees the requesters' addresses masked
and no notes. The Overview lists requests waiting.

## Sign-ups

**Sign-ups** shows accounts created, organizations created and access requests
submitted as they arrive, with the counts for today, the last 7 days and the last
30 days, and a list filterable by **Event**. Each event keeps only the email
domain and the client network (`/24` for IPv4, `/48` for IPv6), never the address,
a name or a browser; events are kept 90 days. Any console role can read the feed.

![The Sign-ups page: the events with their path, email domain and network, the counts of accounts, organizations and access requests, and the burst alert settings]({{ site.baseurl }}/assets/images/console/signups.png)
*Figure: Platform console, Sign-ups.*

**Sign-up burst alerts**: when sign-ups of one kind from one network or one email
domain reach a threshold within a window (default 10 per network, 20 per domain,
in 60 minutes), the API raises one alert: an email to every administrator, a
high entry `platform.signup_burst` in the admin activity log, a warning log line
`alert=signup_burst` and the metric `openctem_signup_burst_alerts_total`
(monitoring rule `SignupBurst`). A super admin changes the thresholds, the window
and the **Ignored email domains** with a reason and a fresh code. Burst alerts
need Redis; without it events are still recorded.

## Support access

**Support access** (roles that hold `platform.support.access`: platform owner,
platform admin, support) lists the organizations whose owner granted you read-only
access to help them (an owner grants it under **Organization settings > Sign-in and security > Support
access**, naming any active platform administrator, for a case and a limited time;
only an administrator whose roles hold support access can use it). **Open support session** reads that organization's assets and
findings read-only: the owners are emailed, every member sees a banner and every
page you open is recorded in the organization's audit log. **End session** ends it.
It also ends when you sign out of the console, when your console session expires or
goes idle, when the owner revokes the access or the grant expires, and after 30
minutes without use (a session unused that long is refused at its next use). A
background sweep (`support-session-sweep`, every minute) closes them. Each ended
session writes `support.session_ended` to both audit logs and emails the owners with
the cause; the members' "support is viewing now" banner drops at once.
