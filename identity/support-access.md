---
title: Support access
parent: Identity and access
nav_order: 12
---

# Give platform support read-only access
{: .no_toc }

When you ask the people who run your installation for help, an organization owner can let one named
platform support administrator read the organization's assets and findings, read-only and for a
limited time. Nobody from the platform can read your data without such a grant.

1. TOC
{:toc}

## Who can do it

| Action | Who |
|---|---|
| Grant access | An organization **owner**, with step-up re-authentication |
| See the grants and the history, revoke access | Owners and administrators (`settings:read` to see, `settings:write` to revoke) |
| See that support has access | Every member: a banner shows while a grant is active |
| Use a grant | The named platform administrator, in the platform console, when their platform roles hold support access (**Platform owner**, **Platform admin** or **Support**) |

## Before you start

- Ask support for the **email address of the platform administrator** who will help you. Only an
  active, unlocked platform administrator can be named.
- Decide what they need to see (**Assets**, **Findings** or both) and for how long.

## Grant access

1. Open **Organization settings > Sign-in and oversight > Support access** (`/settings/support-access`).
2. Click **Grant access**. The **Grant support access** dialog opens.
3. Fill in:

   | Field | Value |
   |---|---|
   | **Support administrator's email** | The address support gave you |
   | **Data they can read** | **Assets**, **Findings**, or both (at least one) |
   | **For** | 1, 4 (default), 8, 24 or 72 hours |
   | **Reason** | What support should look at, 10 to 500 characters. Kept in the audit log. |
   | **Case reference (optional)** | Your support ticket number |

4. Click **Grant access** and confirm your identity.

What you see when it worked: the toast "Support access granted", the grant under **Active access**
("Can read assets and findings until &lt;time&gt;"), and a banner for every member: "Platform support
(&lt;name&gt;) can view your assets and findings, read-only, until &lt;time&gt;." The owners are emailed.

## While support is looking

- The administrator opens a support session from the platform console (**Support access > Open
  support session**). Members then see "Platform support (&lt;name&gt;) is viewing your ... now,
  read-only, until &lt;time&gt;." and **Active access** shows **Viewing now**.
- Every page support opens is written to the organization's audit log; **View support activity in
  the audit log** on the page filters it.
- Owners are emailed when access is granted or revoked and when a session starts or ends.
- Support can only read: nothing can be changed through a support session.
- A session ends when the administrator ends it or signs out of the console, when their console
  session expires, after 30 minutes without use, when the grant expires, or when you revoke it.

## Revoke access

On **Support access**, click **Revoke** on the grant and confirm (**Revoke support access?**, then
**Revoke access**). The administrator loses access at once and a session in progress ends. The toast
says "Support access revoked". Access also ends on its own when the time runs out.

**History** lists every grant with the administrator, the data, the end time, the number of
sessions, the last access and the status (**Active**, **Not started**, **Expired**, **Revoked**).

## Security notes

- Access is off by default, granted per person, per organization, for at most 72 hours, read-only,
  and limited to the data types you choose.
- Granting needs a recent re-authentication of an owner; the owner role is checked again in the
  database when the grant is created.
- The grant is written to the audit log before it exists: when the audit log cannot be written, no
  grant is created.
- Members always see a banner while access is active, and the owners get an email for every grant,
  revocation and session.

## Troubleshooting

| What you see | Cause and fix |
|---|---|
| "No platform support administrator has this email" | The address is not an active platform administrator, or that administrator is locked. Ask support for the right address. |
| "This administrator already holds active access here; revoke it first" | One active grant per administrator. Revoke the current one, then grant again. |
| "Only an owner of the organization grants support access" (or **Grant access** is missing, with "Only an owner can grant access.") | You are an administrator, not an owner. |
| "Only owners and admins can see support access." | Members cannot open the page; they see only the banner. |
| "The grant was not created: it could not be audited" (503) | The audit log could not be written. Try again; if it persists, the operator checks the API and the database. |
| A validation message about the reason or the duration | The reason must be 10 to 500 characters and the duration 1 to 72 hours. |
| Support says they cannot open a session | The grant expired or was revoked, or their platform roles do not include support access. |

The platform console side is described in
[Organizations and users, Support access](../console/organizations-and-users.md#support-access).
