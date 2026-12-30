---
title: Google Workspace
parent: Identity and access
nav_order: 6
---

# Organization SSO with Google Workspace (OpenID Connect)
{: .no_toc }

See how it works: [Single sign-on with OIDC](../how-it-works/identity/sso-oidc.md).

Lets the members of one organization sign in with their Google Workspace (or Cloud Identity) accounts.
This page covers the OpenID Connect way. In the console, **Google Workspace** in the provider
picker opens the guided SAML steps instead: follow [SAML 2.0](sso-saml.md#google-workspace) for
those. For OIDC, choose **OIDC (advanced)** (step 3 below). It is configured per organization by a platform administrator and is different from the installation-wide
[Sign in with Google button](social-google.md).

| | Organization SSO with Google Workspace | [Social "Sign in with Google"](social-google.md) |
|---|---|---|
| Purpose | Members of one organization sign in with their Workspace accounts | A generic button for the whole installation |
| Configured by | Platform administrator in the platform console, approved by the organization owner | Operator: platform console or `OAUTH_GOOGLE_*` variables |
| Accounts accepted | Only accounts of a Google Workspace or Cloud Identity organization (`hd` claim) | Any Google account with a verified email |
| Joins people to an organization | Yes, just in time for DNS-verified domains, if enabled | No |
| Counts as the organization's SSO (enforcement, 2FA) | Yes | No |
| Redirect URI | `https://<app>/auth/sso/callback/google_workspace` | `https://<app>/auth/callback/google` |

`<app>` is the public origin of OpenCTEM, the address people open in the browser (`APP_URL`; with the
bundled gateway `OPENCTEM_PUBLIC_URL`, by default `https://<OPENCTEM_HOSTNAME>`). It is not the
platform console's own site. Other providers: [Entra ID](sso-entra-id.md), [Okta](sso-oidc.md),
[SAML 2.0](sso-saml.md). Overview: [Sign-in methods](sign-in-methods.md).

1. TOC
{:toc}

## Step 1: Create the OAuth client in Google Cloud

1. In the Google Cloud console, open (or create) a project owned by your Workspace organization.
2. **APIs & Services > OAuth consent screen:** choose **Internal**, so only users of your Workspace
   can authorize. Add the scopes `openid`, `email` and `profile`.
3. **APIs & Services > Credentials > Create credentials > OAuth client ID**, application type
   **Web application**.
4. **Authorized redirect URIs:** add exactly `https://<app>/auth/sso/callback/google_workspace`.
5. Copy the **Client ID** and **Client secret**.

## Step 2: Prove the email domain

Organization SSO admits people only for email domains the organization has proven with DNS. A
platform administrator with the **Platform owner** role opens **Customers > Organizations >** the
organization **> Single sign-on**. With the default `ADMIN_ELEVATION=required`, click **Elevate**
first and choose **Platform owner** (reason and authenticator code); each change then asks you to
**Confirm it is you** at most every five minutes (details in
[Entra ID step 1](sso-entra-id.md#step-1-open-the-organization-and-elevate)).

In the step **Verify the email domain**, click **Add domain**, enter the Workspace domain and click **Add**.
Publish the TXT record shown, click **Done**, then **Verify now** on the domain's row:

| Host / Name | Type | Value |
|---|---|---|
| `_openctem-verify.example.com` | TXT | `openctem-domain-verification=<token>` |

A domain can be verified for SSO by one organization only; public email providers, disposable-email
domains and public suffixes are refused.

## Step 3: Add the identity provider

On the same tab, choose **OIDC (advanced)** in the question **Which identity provider does the
organization use?**. Its step **Register the app at the provider and connect it** lists the
providers: click **Google Workspace** to open it. **Set up at the identity provider** shows the **Redirect URI (type: Web)** to register in step 1. Fill in:

| Field | Value |
|---|---|
| **Display name** | The name in the console. The button on the sign-in page always reads **Continue with Google** |
| **Workspace domain** | Optional: your Workspace domain, for example `example.com`. The domains that may sign in are set by **Allowed email domains** and the verified domains. |
| **Client ID**, **Client secret** | From step 1. The secret is stored encrypted; on a later edit leave it empty to keep it. |
| **Allowed email domains** | Optional. If set, only these Workspace domains may sign in (see [Domain restriction](#domain-restriction)); the first one is also sent to Google as the `hd` hint. |
| **Auto-provision users** | On to create memberships at the first sign-in (just in time) |
| **Default role** | **Viewer** (default), **Member** or (from v0.36.1) **Remediator**. SSO never provisions admins or owners. |

Click **Configure**.

**Scopes.** A provider created in the console asks Google for `openid email profile`. An older
platform also asked for Microsoft's `User.Read`, and Google answered `invalid_scope`. Upgrading the
platform fixes a provider saved before: the platform no longer sends `User.Read` to Google, and you
change nothing.

If the organization already has an owner, the change is **pending** ("Submitted for approval: an
owner of the organization must approve this change before it takes effect.") until an owner approves
it in the organization under **Organization settings > Sign-in and security > Sign-in**, tab **Joining**, **SSO
changes** (with step-up re-authentication). Pending changes expire after 7 days. An organization with
no owner yet gets the change applied directly.

Users then sign in at `https://<app>/login?org=<organization-slug>` and choose the provider.

The API also checks the redirect URI against an exact-match allow-list, `SSO_ALLOWED_REDIRECT_URIS`.
When unset, it is derived from `CORS_ALLOWED_ORIGINS`, `OAUTH_FRONTEND_CALLBACK_URL` and
`SMTP_BASE_URL`, which is right when the web app is at `APP_URL`. `APP_ENCRYPTION_KEY` must be set.

## Domain restriction

Every Workspace sign-in must carry the `hd` (hosted domain) claim in the verified ID token, which
Google sends only for Workspace and Cloud Identity accounts. The sign-in is refused, and no account,
membership or session is created, when:

- `hd` is missing (a consumer Google account, even one registered with a company email address);
- the provider has allowed domains and `hd` is not one of them;
- the provider has no allowed domains and `hd` is not DNS-verified for the organization.

Existing members are held to the same rule as new ones. A new person is also admitted only if their
email domain is in the organization's allowed email domains, when it has any.

## Who is admitted, and just-in-time provisioning

- An **existing member** signs in when the Google account's verified email matches their account, or the
  account is already bound to this Google user.
- A **new person** is provisioned just in time only when auto-provision is on, the domain is DNS-verified
  for the organization, and the allowed-domain rules above hold. They get the provider's default role.
  Otherwise they must be [invited](sign-up-and-invitations.md). The platform administrator can also set,
  per verified domain, whether new people are admitted and in which role.
- An owner can turn on **Approve new SSO members**: first-time people wait with no access until an
  administrator approves them under **Organization settings > People and access > Members**.

## Linking an account that has a password

From v0.37.0 a person with a password can link their organization's Google sign-in under **Account > Security**, also when
Google does not say when they signed in. Their Google address must then be the address of the account. The audit log says
which rule applied.

## Enforcing SSO and break-glass

A platform administrator can turn on **Require single sign-on** (same tab) once a working provider
exists, at least one of the organization's domains is verified, an owner or admin has signed in
through the identity provider once, and an owner has two-factor authentication on. Turning it on
revokes the user API keys and AI connections that exist at that moment unless the administrator keeps
them. Members must then sign in through the organization's identity provider; a password session, a
social login or another organization's SSO is refused for this organization. Details:
[Enforcing SSO](sso-entra-id.md#step-9-require-single-sign-on).

Plan the way back in before you enforce:

- An organization **owner** can still sign in with a password and their second factor, so the
  organization cannot be locked out. Each such sign-in is audited (`sso.break_glass_used`) and
  announced to the other owners and admins. Keep at least one owner with a password and 2FA.
- The owner can grant time-limited exceptions to named members (at most 90 days, 2FA required), for
  example for a service person without a Workspace account.
- If a verified domain later fails its daily DNS check it stops admitting new people, but enforcement
  stays on, so removing the DNS record cannot reopen password sign-in.
- Platform administrators are unaffected: they sign in on the platform console, and keep a break-glass
  administrator ([First administrator](../install/first-admin.md)).

## Existing password accounts

An SSO sign-in never takes over an account that has a password, even when the email matches: it is
refused with "an account with this email already exists". What to do:

- **People who have never signed in** (invited, or created by an admin and no password set yet) are
  claimed by their first SSO sign-in when the email domain is DNS-verified for the organization.
- **People with a password account** sign in with their password and link the organization's sign-in
  under **Account > Security > Organization sign-in** (confirmed with their authenticator code, or
  their password when two-factor authentication is off); see
  [Link your organization's sign-in](sign-in-methods.md#link-your-organizations-sign-in-to-a-password-account).
  Until they do, they keep using the password until SSO enforcement applies; the owner can grant a
  time-limited exception while you plan the move.

## Troubleshooting

| Symptom | Cause |
|---|---|
| `redirect_uri_mismatch` from Google | The authorized redirect URI does not exactly match `https://<app>/auth/sso/callback/google_workspace`. |
| `404 SSO provider not configured` | Wrong or missing `?org=` slug, no active provider, or a pending change not yet approved by the owner. |
| `invalid redirect URI` | The callback is not in `SSO_ALLOWED_REDIRECT_URIS`. |
| `invalid_scope` from Google | The platform is older than the fix described under **Scopes** (step 3) and asks for Microsoft's `User.Read`. Upgrade the platform, or connect Google Workspace with [SAML](sso-saml.md#google-workspace). |
| Sign-in refused with "domain not allowed" | The account is not a Workspace account (`hd` missing), or its domain is not in the allowed domains. |
| "You cannot sign in this way yet. ..." | One answer for several reasons; the API log names the reason in the line "organization sign-in refused". An account with a password: sign in with it and link Google under **Account > Security**. No account or not a member: verify the domain, turn on auto-provision, or invite the user. An account of another sign-in method or another Google user: the account-takeover guard. |
| "waiting for an administrator's approval" | **Approve new SSO members** is on. An administrator approves the person under **Organization settings > People and access > Members**. |
