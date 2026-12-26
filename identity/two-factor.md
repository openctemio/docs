---
title: Two-factor authentication
parent: Identity and access
nav_order: 4
---

# Two-factor authentication and step-up

See how it works: [Two-factor and the two-factor floor](../how-it-works/identity/two-factor.md), [Step-up re-authentication](../how-it-works/identity/step-up.md).

Local accounts (email and password) can protect their sign-in with a time-based one-time password
(TOTP, RFC 6238) from any authenticator app. Organizations can require it. Separately, a few sensitive
actions ask for a fresh proof of identity even inside a signed-in session (step-up).

Accounts that sign in only through SSO have no password in OpenCTEM; their second factor is the
identity provider's. In v0.35.x the backup codes are called recovery codes, and **Sign out other
devices** is **Sign out others**. The platform admin console has its own second step, which is always required (see [Platform administrators](#platform-administrators)).

## Turning on 2FA

In **Account settings > Security**:

1. Next to **Two-factor authentication**, select **Set up**. Scan the QR code (or enter the secret)
   in your authenticator app. The entry is labeled with the host of your installation, for example
   `OpenCTEM (app.example.com)`, so entries of two installations can be told apart. Entries made
   before keep their label; nothing needs re-enrolling.
2. Enter your current password and a code from the app.
3. Save the **10 backup codes** shown. Each works once. They are shown only now.

![The Set up two-factor authentication dialog with the QR code blurred]({{ site.baseurl }}/assets/images/identity/two-factor-setup.png)
*Figure: Setting up an authenticator app (QR code and key blurred).*

Turning 2FA on signs out every other session of your account.

**Turning 2FA off** (Account settings > Security) is refused with `409 MFA_REQUIRED_BY_POLICY` while an
organization you belong to, or the platform's two-factor floor (also during its grace period),
requires it; the page names who requires it. The refusal is audited and never spends a backup
code. When it is allowed, turning off signs out every other session of your account.

**Replace authenticator** moves 2FA to a new phone (`POST /api/v1/me/2fa/replacement/start`, then
`/complete`): confirm with your password and a current or backup code, scan the new QR code and
enter its code. The old app works until the new one is confirmed. Every backup code is replaced
and every other session is signed out.

From then on, sign-in asks for a code after the password. **Use a backup code instead** switches to
a backup code; using one is audited and emailed to you.

### Entering a code

Every screen that asks for a code (sign-in, set-up, step-up, the platform console)
uses the same field:

- The six digits show in separate boxes, but it is one field: paste the whole code (spaces or dashes
  are ignored, so `123-456` works), or let your phone or password manager fill it in.
- When the code is the last thing the screen asks for, it is sent as soon as the sixth digit is in;
  otherwise select the button.
- A refused code is cleared so you can type the next one; wait for the app to show a new code rather
  than retyping the same one (a code works once).
- A backup code is typed in one field, with or without its dash (`abcde-fghjk`).

| Action (Account settings > Security) | Needs |
|---|---|
| Turn 2FA on | password and a code |
| Turn 2FA off | password and a code, or **Use a backup code instead**; you are emailed |
| New backup codes (replaces all) | a code from the app |
| Change password | current password; other sessions are signed out and you are emailed |
| See and sign out sessions | signed in; one session or all except the current one |
| Link or unlink Google, GitHub or Microsoft | a code from the app typed for that change (never a backup code or the code used to sign in), or your password if 2FA is off; see [Linking a provider](social-login.md#linking-a-provider-to-your-account) |

A password change, a password reset and **Sign out other devices** also end your MCP connected
applications in every organization (their tokens and any unredeemed authorization code). Tick **Also
revoke API keys (N)** (on by default) to revoke the API keys you own as well.

From v0.36.4 the time of the last password or two-factor change is checked on every request of an
application, and a change of two-factor ends them too. Connect the application again afterwards.

Codes are single-use: a code from a time step that was already used is refused. Wrong codes count
toward the account lockout (`AUTH_MAX_LOGIN_ATTEMPTS`, default 5; `AUTH_LOCKOUT_DURATION`, default
15 minutes, doubled for each further run of failures up to 24 hours), the same counter as wrong
passwords. From v0.36.4 older failures are [forgotten with time](../how-it-works/identity/sign-in.md#the-flow).
From v0.28.0 a wrong authenticator or backup code typed on the account settings (turning two-factor off,
getting new backup codes, moving to a new authenticator) counts too and is audited (`auth.mfa_failed`), and new
backup codes are refused while the account is locked. A sign-in challenge expires after 5 minutes and is
cancelled after 5 wrong codes.

Storage: the TOTP secret is encrypted with `APP_ENCRYPTION_KEY` (AES-256-GCM); backup codes are
stored as bcrypt hashes.

## Requiring 2FA in an organization

An owner turns on **Require for everyone** under **Two-factor authentication** in **Organization settings > Sign-in and oversight > Sign-in**. **Require for owners and administrators** is a narrower switch
(it also covers members who hold a privileged role, directly or through a team) that is on for every
organization created from now on (organizations created before keep it off until
an owner turns it on; it is on and locked while the first switch is on). The creator of a new
organization without 2FA gets the organization but no access token (`403 MFA_ENROLLMENT_REQUIRED`) and
enrols at the next sign-in. Other rules can also demand 2FA: a person outside the organization who
holds a role above member, or whose personal address is allowed only with 2FA, must prove a second
factor every time they open the organization (see
[Sign-up and invitations](sign-up-and-invitations.md#people-outside-the-organization)). With the
switch on:

- A member who has not enrolled is asked to enrol at their next sign-in and gets no session until they
  do.
- An access token for the organization is refused (`403 MFA_ENROLLMENT_REQUIRED`) for a password
  session without 2FA. The console signs the user out and back in, which leads to enrolment. A
  requirement turned on mid-session takes effect within one access-token lifetime (15 minutes by
  default).
- A session from **this organization's own** SSO (OIDC or SAML) passes: the organization's identity
  provider owns the second factor, unless **SSO must prove two-factor** is on (below).
- Any other federated session (social sign-in with Google, GitHub or Microsoft, or another
  organization's SSO) is refused for this organization; the person signs in with password and 2FA, or
  through this organization's SSO.
- Owners and admins see each member's 2FA status in the members list (`enabled`, `disabled`, or
  `idp` for SSO users).
- From v0.36.4 connected AI applications follow the rule too. Those of a covered member without a
  second factor end when the rule is turned on, and cannot be renewed. The settings page shows the
  number before you save, and offers to revoke the API keys of these members as well (kept by
  default).
- Where two-factor was already required before the upgrade, such a connection stops within about 10
  minutes of its next use. The same happens once to a member who has a password but signs in at your
  identity provider, and, with **SSO must prove two-factor** on, to members of the provider who have
  no authenticator here. They set up two-factor and connect the application again.

![The Sign-in tab of the Sign-in settings: two-factor authentication, re-verification, new accounts and network restriction]({{ site.baseurl }}/assets/images/identity/authentication.png)
*Figure: Organization settings, Sign-in.*

### The platform two-factor floor

The platform sets the lowest two-factor requirement every organization is held to (platform setting
`auth.mfa`). An organization can require more, never less:

| Floor | Who must use two-factor |
|---|---|
| `none` | Nobody by platform rule; each organization decides. |
| `admins` | Owners, administrators and members whose roles give more than the built-in member role, directly or through a team (see [Who counts as an administrator](#who-counts-as-an-administrator)). |
| `everyone` | Every member of every organization. |

- **Default.** `admins` on a hosted service (`MANAGED_SERVICE=true`) and on a new self-managed
  install. An installation that already had users when the floor shipped keeps `none`, so an
  upgrade locks nobody out; the console then recommends raising it. The server
  default is `AUTH_MFA_FLOOR`; a value a platform owner stores wins.
- **Who changes it.** A platform owner, in the platform console under **Settings > Organizations > Two-factor** (see
  [Console settings](../console/settings.md#two-factor-floor)).
- **Grace.** People the floor newly covers keep signing in without two-factor for a while: 14 days
  from the floor taking effect for existing members, 7 days from account creation for new accounts,
  whichever ends later (both settable, 0 to 90 days; raising the floor starts a new grace period).
  **Account settings > Security** shows the date (`grace_due_at` in the account's two-factor status). An
  organization's own requirement has no grace.
- **In the organization settings.** **Organization settings > Sign-in and oversight > Sign-in** shows the floor in force
  and locks the switches it raises ("The platform requires two-factor authentication for owners,
  administrators and members with a privileged role. You can require it for everyone, not less.").
  Saving settings below the floor is refused (`422 MFA_BELOW_PLATFORM_FLOOR`).
- **What counts.** The same as for an organization's own requirement: a password sign-in with an
  authenticator, or the organization's own identity provider unless the organization requires the
  provider to prove two-factor. A social sign-in never counts.

### A second factor before creating credentials

Creating an API key, a service account key, a sensor or sensor key, a sensor enrollment token or a
stored secret, and saving an integration, need an enrolled second factor whenever the platform floor
or the organization's own rule covers you, from the first day, grace period or not. Without one the
request is refused with `403 MFA_ENROLLMENT_REQUIRED` and the web console opens two-factor set-up.

### SSO must prove two-factor

By default, a sign-in through the organization's own identity provider counts as two-factor: the
provider is trusted to have asked for a second factor. An owner can turn on **SSO must prove
two-factor** under **Organization settings > Sign-in and oversight > Sign-in > Two-factor authentication** (with step-up). With it
on, a member who must use 2FA and signs in through the organization's SSO gets access only if the
provider says, in its signed response, that a second factor was used:

- OIDC: the id_token's `amr` claim contains `mfa`.
- SAML: the assertion's authentication context is a multi-factor one (for example
  `http://schemas.microsoft.com/claims/multipleauthn` or `https://refeds.org/profile/mfa`).

Otherwise the token is refused (`403 MFA_ENROLLMENT_REQUIRED`), and the person signs in again
through the provider with multi-factor authentication. Turn multi-factor authentication on in the
identity provider before turning this on. Sessions that already exist without that proof end
within one access-token lifetime. Members who do not have to use 2FA are not affected. Turning the
switch off is recorded as a High audit event and the owners and admins are told.

## Recovery

- **Lost device, backup codes available:** sign in with a backup code, then turn 2FA off and on
  again with the new device (or generate new codes).
- **Lost device and codes:** an owner or admin of the organization resets it under
  **Organization settings > People and access > Members**, row menu **Reset 2FA** (step-up required). The reset removes the factor and
  backup codes, signs the person out everywhere, is audited and emailed to them. If the organization
  requires 2FA, they enrol again at the next sign-in.
- **Nobody in the organization can reset it** (for example the person is the only owner): a platform
  owner uses **Reset two-factor** on the account in the platform console (**Users**). It needs a second
  platform owner's approval, ends every session and is audited (see
  [Users](../console/organizations-and-users.md#users)).

Rules for the reset:

- nobody resets their own factor this way (use the self-service flow, which needs the password and a
  code);
- resetting an owner or admin needs an owner;
- because the factor belongs to the account and not to one organization, the caller needs the same
  authority in **every** organization the person belongs to.

## Who counts as an administrator

"Two-factor authentication for owners and administrators" and the platform floor `admins` cover a
member who, through any role (directly or through a team), has:

- the owner or admin role;
- access to all of the organization's data, or its organization dashboards;
- a privileged permission the built-in **Member** role does not have: inviting or managing people,
  teams, roles or API keys, the secret store beyond reading it, integrations, or the organization
  settings.

A plain **Member**, or a custom role with only what the Member role has, is not an administrator for
these rules, so **Require for owners and administrators** never asks every member for it. Use **Require
for everyone** to cover everyone.

## Platform administrators

The admin console has its own sign-in on its own site: email and password (or the platform identity
provider, see [OIDC](sso-oidc.md#platform-administrator-sign-in)), then a second step every time.
There is no way to turn it off.

- **Authenticator app.** Every administrator enrols a TOTP authenticator at first sign-in. A new
  entry is labeled `OpenCTEM Admin (admin.example.com)`, the host of `ADMIN_PUBLIC_URL`.
- **Security keys and passkeys** (**My security keys** in the console, under Security). The console
  offers them before the authenticator code. A key is bound to the console's own origin
  (`ADMIN_PUBLIC_URL`; changing the host makes registered keys unusable). Register at least two keys
  (one as a spare).
- **Backup codes.** Ten one-time codes per administrator, shown once, used at sign-in when no key
  is at hand. They never confirm a sensitive action.
- **Security keys for administrators** (**Settings > Sign-in and sign-up > Admin sign-in** in the platform console, Platform owner): administrators who hold a key
  must use it and the authenticator app is refused for them, after a 7-day grace period for those
  who have none. It turns on only when the administrator enabling it has two keys and backup codes.
  Break-glass administrators keep the authenticator app.
- Sensitive console actions ask for a fresh code or key confirmation. With `ADMIN_ELEVATION=required`
  (the default) a console session is read-only until the administrator presses **Elevate** (a role
  no higher than their own, 15 to 60 minutes, with a reason).

## Step-up re-authentication

Some actions could hand the organization to someone who has stolen a session. For those, the API
asks the person to prove their identity again, recently, in the same session. Since v0.31.2 only a
small core of actions always asks. Everything else that used to ask is a **sensitive action**, which
asks only when the organization turns it on. How often each kind asks is the organization's
[re-verification policy](#re-verification-policy).

These core actions always ask, once per 10 minutes, or every time if the organization chose that:

- deleting the organization;
- transferring ownership, and inviting or accepting an owner;
- changing the organization's security settings (the 2FA requirement, SSO enforcement, the IP
  allowlist, allowed domains and the re-verification policy itself);
- approving an SSO change, and changing a domain's sign-up policy;
- changing SCIM group mappings, and creating or rotating a SCIM token;
- resetting another member's two-factor, offboarding a member or erasing their data, and deleting
  your own account;
- revealing a stored secret;
- creating an API key;
- setting up trust between organizations, and granting support access;
- making someone an administrator or owner, and every other grant of a privileged role;
- changing a proxy pool: creating, editing or deleting one, its proxies or credentials, turning the
  organization default on or off, and setting a sensor's network path (since v0.33.3).

Every other action that used to ask is now a sensitive action. This covers invitations and created
users, member, team and role changes, integrations and their secrets, sensors and enrollment
tokens, the secret store, content sources, storage settings, CI and code host settings, connected
apps, scope, scan and retest approvals, audit export, deleting a service account or a key, and
leaving an organization. It also covers the actions that were already sensitive: governance
settings, finding approvals and closing several findings at once. Approving a new sensor's pairing
is the exception: it always takes your code or password in its own form. From v0.36.1 that proof
also counts as a re-verification of your session for 10 minutes. See the
[re-verification policy](#re-verification-policy) below for when they ask.

### Re-verification policy

Owners choose how often people confirm their identity again. The setting is under
**Organization settings > Sign-in and oversight > Sign-in**, in **Re-verification**. Each tier has its own
rule:

| Tier | Actions | Choices | Default for a new organization |
|---|---|---|---|
| Critical (the core) | The core actions listed above | Every time, or once per 10 minutes. It cannot be turned off. | Once per 10 minutes |
| Sensitive | Every other action that asks, as listed above, including governance settings, finding approvals and closing several findings at once | Every time, once per 10 minutes, 1 hour, 4 hours, 8 hours, once per sign-in, or off | Off |
| Routine | Closing or changing the status of one finding | The same | Off |

Notes on how the rules work:

- **Sensitive actions are off unless you turn them on.** They are off for a new organization, for an
  organization that never saved a re-verification policy, and for one still on the default it was
  created with (critical 10 minutes, sensitive 1 hour) that nobody changed. A policy an owner saved
  stays exactly as saved. To ask again, an owner sets **Sensitive actions** to every time or one of
  the windows and saves.
- **One confirmation covers every tier.** Each tier keeps its own time limit, so confirming for a
  core action also covers sensitive actions for their time.
- **"Every time".** Each action needs its own confirmation, given in the last 5 minutes. The action
  uses it up.
- **API keys and connected apps.** They are never asked for routine actions. They are still refused
  on every core and sensitive action, even when the tier is set to off.
- **Sign-in two-factor is separate.** The setting does not change signing in or the organization's
  two-factor requirement.
- **Changing the policy.** Only the owner can change it, and they must confirm their identity to
  do so. The change is recorded as `tenant.step_up_policy_changed`. Asking less often is recorded
  at high severity, and owners and administrators are told.
- **Audit of each action.** Every action is still audited, with the rule that applied (`step_up`:
  tier, mode and window). An action allowed with the tier off records the mode `off`.

When needed, the console shows one dialog and retries the action:

| Account | Proof |
|---|---|
| Has an authenticator | a current TOTP code (a password or backup code is not accepted) |
| Local account without an authenticator | the password |
| SSO account without an authenticator | "Sign in again" at the identity provider, which is asked for a fresh authentication (`prompt=login` and `max_age=0` for OIDC, `ForceAuthn` for SAML). The provider's signed authentication time (`auth_time` or `AuthnInstant`) must be under 5 minutes old. For Entra ID, add the `auth_time` optional claim. |

Self-approvals (an owner approving their own request) and the scan window override need no separate
authenticator code. They use the same dialog and accept the proof in the table above.

The window is stored on the server for that one session and is not extended by use. A session created
by the organization's SSO counts the identity provider's authentication time, not the session's
creation, so a silent sign-in from a remembered provider session opens no window. Wrong proofs count
toward the account lockout; the step-up endpoint is limited to 5 attempts per minute per IP.

API: `GET /api/v1/auth/step-up` tells which proof the account needs; `POST /api/v1/auth/step-up` with
`{"totp": "123456"}` or `{"password": "..."}` opens the window. Protected routes answer
`403 STEP_UP_REQUIRED` (with `tier`, `mode`, `window` and `window_seconds`) outside the window, and `403 STEP_UP_UNAVAILABLE` for
callers that cannot step up, such as API keys. The policy is the `step_up` field of
`PATCH /api/v1/tenants/{tenant}/settings/security`. A core rule other than every time or
10 minutes answers `422 STEP_UP_POLICY_BELOW_FLOOR`. A wrong code or password answers `403 STEP_UP_FAILED`.
A code from a time step that was already used answers `403 STEP_UP_CODE_USED`: it is still refused and
counted towards the lockout, and the next code works. An authenticator secret that cannot be read is
a server error, not a wrong code, and does not count towards the lockout. The confirm dialog sends
each code once and words a wrong code, a used code and too many attempts differently.

Every failed step-up is audited as `auth.step_up_failed` with the reason (`invalid_code`,
`replayed_code`, `invalid_password`, `account_locked`, `no_totp_factor`, `decrypt_error` or
`rate_limited`), never the code. A rate-limited step-up is audited once a minute per person.

The engineering reference is
[step-up-reauth.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/step-up-reauth.md).
