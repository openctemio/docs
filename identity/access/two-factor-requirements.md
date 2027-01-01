---
title: Two-factor requirements
parent: Who can see and do what
grand_parent: Identity and access
nav_order: 3
---

# Two-factor requirements

See how it works: [Two-factor and the two-factor floor](../../how-it-works/identity/two-factor.md).

Several independent rules can ask a person for a second factor before they can open an organization.
They add up: one satisfied rule does not switch off another.

## The rules

| Rule | Who it applies to | Set by |
|---|---|---|
| **Require for everyone**, under **Two-factor authentication** (`mfa_required`) | Every member who signs in with a password | Owner, **Settings > Security > Sign-in** |
| **Require for owners and administrators**, under **Two-factor authentication** (`mfa_required_for_admins`) | Owners and administrators. On for every organization created recently; older organizations keep it off until an owner turns it on. It is on and locked while the first switch is on. | Owner, **Settings > Security > Sign-in** |
| **Personal accounts: Allowed with two-factor** (`allowed_with_mfa`) | Members with a personal address. The default for new organizations. The other values are **Allowed** and **Blocked**. | Owner, **Settings > Security > Sign-in** |
| **SSO must prove two-factor** | Members who must use two-factor and sign in through the organization's own identity provider | Owner, **Settings > Security > Sign-in** |
| **Platform two-factor floor** (`auth.mfa`: `none`, `admins` or `everyone`) | With `admins`: owners, administrators and members whose roles give more than the built-in Member role ([who counts](../two-factor.md#who-counts-as-an-administrator)). With `everyone`: every member. After a grace period (14 days for existing members, 7 for new accounts). | The platform owner ([details](../two-factor.md#the-platform-two-factor-floor)). An organization can require more, never less. |
| **Always on: a privileged outside member** | An [outside member](outside-members.md) who holds a privileged role (owner or admin, full data access, or a privileged permission), directly or through a team. There is no setting to turn this off. | The platform |

A second factor counts when the person signed in with a password and has an authenticator app turned
on, or when their identity provider proved one in the sign-in. Creating credentials (API keys, sensor keys and enrollment tokens,
stored secrets, integrations) needs an enrolled second factor whenever one of these rules covers the
person, even during the platform floor's grace period. Two-factor belongs to the account,
not to one organization: a person who already turned it on in another organization has it here too.

The always-on rule is checked every time an access token is issued for the organization, so it also
applies to sessions that were already open and to the refresh of an access token. On routes that name the organization in
the URL (`/api/v1/tenants/{tenant}/...`), the organization's two-factor rule, personal-account policy
and SSO-exception factor are applied to the caller's session on every request too, whatever
organization the token was issued for. It fails closed: if
the platform cannot read the person's roles or factor, it refuses.

## Before you turn a rule on

Saving a stricter two-factor rule under **Settings > Security > Sign-in**
asks one question first. Nothing is stored before you answer. It says:

- **Have to set it up**: how many of the people the rule covers would be refused as they sign in
  today. **See the people** opens exactly those people in **Members**, in a new tab.
- **Nothing changes**: how many sign in through the organization's own identity provider.
- **Cannot set it up here**: how many have no password here and sign in only through another
  organization. That organization has to confirm their two-factor.
- How many AI connections of members without two-factor end, and whether to revoke the API keys of
  the same members too.

If the people cannot be counted, the question says so and you can still save.

**You need your own second factor first.** A rule that would refuse your own session is not saved:
choose **Set up now** in the same question, finish the set-up, then save. The API answers
`409 TWO_FACTOR_SET_UP_YOURS_FIRST` and changes nothing, so a script that turns the rule on has to
use a session that already meets it.

If the same save also makes sign-in weaker, for example an emptied IP allowlist, the question lists
both parts.

Owners and administrators can filter **Members** by **Two-factor: not set up** at any time.

## What the person sees

- Without a second factor, the person signs in to their account but cannot open the organization.
  The token request is refused with `403 MFA_ENROLLMENT_REQUIRED` and the console takes them to
  two-factor set-up when it can.
- The invitation dialog tells the inviter beforehand ("They must use two-factor authentication to
  open the organization") and the invitation list shows **Two-factor required**. The invitation page
  tells the invitee: "You will set up two-factor authentication before you can open the organization:
  your roles are privileged and you are outside the organization".
- A person who already has two-factor turned on is asked for a code at every sign-in and notices
  nothing else.
- Choosing an organization that asks for two-factor in the organization switcher opens
  the set-up page for that organization. Going back returns to the current organization, still signed
  in.

## Recovering a blocked person

A person whose session is refused for two-factor stays signed in and is taken to a set-up page, which
names the organization that requires it. After the set-up they return to the page they were on. After
accepting an invitation that needs two-factor, the set-up step comes right away. This works for a
sign-in with a password and for a social sign-in, within 15 minutes of signing in; after that they
sign in again.

If it does not work:

- **They signed in through an organization's identity provider.** With two-factor already
  on, they type their own code in place. Without it, they sign in once with their own password and set
  it up. An account without a password gets `MFA_NO_OWN_SIGN_IN`: an
  administrator has to help.
- **They lost their device and backup codes.** An owner or administrator resets their two-factor
  under **Members > Reset 2FA** ([Recovery](../two-factor.md#recovery)).

Never weaken an organization-wide switch to let one person in.
