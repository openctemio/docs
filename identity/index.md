---
title: Identity and access
nav_order: 8
has_children: true
permalink: /identity/
---

# Identity and access

This section explains how people get an account, how they get into an organization, and what they
can do there.

## Accounts and organizations

- An **account** (a user) is global to the installation and identified by its email address. One
  account can belong to several organizations.
- An **organization** (a tenant) holds assets, findings, scans, sensors and settings. Everything an
  organization owns is isolated from every other organization.
- A **membership** links an account to an organization with a role (owner, admin, member, viewer, Remediator or Remediation lead,
  plus optional custom roles). See [Roles, groups and permissions](roles-and-permissions.md).

Signing in proves who you are and gives you a session for your account. The session is then
exchanged for an access token **for one organization** at a time; the organization's policies (2FA
requirement, SSO enforcement, IP allowlist, allowed email domains) are checked at that point and
again on later requests. Routes that name an organization in the URL (`/api/v1/tenants/{tenant}/...`:
members, invitations, settings, modules, SSO approvals) apply that organization's requirements to the
caller's session on every request, and refuse a token that is bound to no organization
(`ACCOUNT_TOKEN_NOT_ALLOWED`): exchange the sign-in token for an organization token first.

The platform sets a lowest two-factor requirement for every organization (the
[two-factor floor](two-factor.md#the-platform-two-factor-floor)); an organization can require more,
never less.

## Ways to sign in

| Method | Who configures it | Scope | Page |
|---|---|---|---|
| Email and password (local account), with optional TOTP 2FA | users themselves; organizations can require 2FA | any organization the account belongs to | [Two-factor authentication](two-factor.md) |
| Organization SSO with OpenID Connect: Microsoft Entra ID, Okta, Google Workspace | platform administrator, approved by the organization owner | one organization | [Entra ID](sso-entra-id.md), [Google](sso-google.md), [OIDC and Okta](sso-oidc.md) |
| Your own Microsoft Entra ID or Google Workspace sign-in | an owner or administrator of the organization, when the platform administrator allows it | one organization | [Set up your organization's own sign-in](organization-prepares-its-sign-in.md) |
| Organization SSO with SAML 2.0 | platform administrator, approved by the organization owner | one organization | [SAML 2.0](sso-saml.md) |
| Social sign-in: Google, GitHub, Microsoft | operator, in the platform console or with environment variables | the installation (does not join anyone to an organization) | [Social login](social-login.md): [Google](social-google.md), [GitHub](social-github.md), [Microsoft](social-microsoft.md) |

### Organization SSO sign-in, step by step

The organization is chosen by the sign-in link (`/login?org=<organization-slug>`), or, once a
domain is verified for the organization, by typing an email at that domain on `/login`: the page then
offers that organization's sign-in options: its OIDC providers and its SAML connection, as a button
each. A SAML connection can also be started at its own **Login URL**,
`/api/v1/auth/saml/<connection key>/login`, and the assertion is posted to
`/api/v1/auth/saml/<connection key>/acs`; see
[SAML 2.0](sso-saml.md). The diagram shows OpenID Connect; SAML follows the same
admission checks.

```mermaid
sequenceDiagram
    autonumber
    actor U as User (browser)
    participant W as Web console
    participant API as API
    participant IdP as Organization's identity provider
    U->>W: /login?org=example-corp, choose the provider
    W->>API: GET /api/v1/auth/sso/{provider}/authorize?org=...
    API-->>W: IdP authorization URL (state handle, nonce, PKCE) and a one-time browser binding
    W-->>U: redirect to the IdP (the binding stays in an HttpOnly cookie)
    U->>IdP: sign in
    IdP-->>W: redirect with an authorization code
    W->>API: POST /api/v1/auth/sso/{provider}/callback (code, state, browser binding)
    API->>API: consume the single-use state record (replay or another browser: refused)
    API->>IdP: exchange the code (PKCE)
    IdP-->>API: ID token
    API->>API: verify signature, issuer (Entra: pinned tid), audience, nonce,<br/>verified email, allowed domains
    alt known identity or existing member
        API->>API: sign in the existing account
    else new person, JIT conditions hold
        Note over API: auto-provision on, email domain verified for SSO<br/>by this organization, inside the allowed domains
        API->>API: create the account and the membership<br/>(provider default role)
    else otherwise
        API-->>W: refused (not a member: invite the person)
    end
    API-->>W: session tokens (kept in HttpOnly cookies)
    W->>API: POST /api/v1/auth/token (refresh token, organization)
    API->>API: membership, SSO enforcement and 2FA policy of the organization
    API-->>W: access token for this organization
```

An existing password account is never taken over by an SSO sign-in with the
same email: the sign-in is refused. SSO never grants the owner or admin role. The `state` of an SSO or
social sign-in is an opaque handle to a server-side record (nonce, PKCE verifier and a hash of the
browser binding) that the first callback consumes, so a replayed callback, a callback finished in
another browser or a forged state is refused. Details:
[Verified domains and just-in-time provisioning](sign-up-and-invitations.md#verified-domains-and-just-in-time-provisioning).

## Ways into an organization

| Way | Configured by |
|---|---|
| Invitation by email | organization owners and admins |
| Account created by an organization admin (with a one-time set-password link) | organization owners and admins |
| Just-in-time provisioning at the first SSO sign-in, for email domains the organization has proven with DNS | platform administrator (SSO) and organization owner (approval) |
| SCIM 2.0 provisioning from the identity provider | organization owner (token), identity provider admin |
| Signing up and creating your own organization, when the installation allows it (`SIGNUP_MODE`: `disabled`, `domain` or `open`) | operator (`SIGNUP_MODE`) and platform administrator (platform console, **Settings > Sign-up**) |

See [Sign-up and invitations](sign-up-and-invitations.md) and [SCIM provisioning](scim.md).

## Platform administrators and organization users

OpenCTEM separates two kinds of administrator:

| | Platform administrator | Organization owner or admin |
|---|---|---|
| Purpose | Runs the installation: creates organizations and their first owner, configures organization SSO, verified SSO domains, sign-up policy, limits, platform sensors, threat-intel feeds | Runs one organization: members, roles, teams, scope, scans, integrations, organization security settings |
| Account | A normal account linked to a platform admin record with platform roles (owner, admin or read-only, plus operator, support, security auditor or billing). The same account may also be an ordinary member of organizations; the platform roles count only in the console | A member of the organization with the owner or admin role |
| Sign-in | The console's own sign-in page, on the console's own site (its own port or host name, not a path of the main app), with a second step every time: an authenticator code, a backup code or a registered security key. Optionally through a platform identity provider (generic OIDC; the second step still follows). An organization's SSO can never sign in a platform administrator. | Any method the organization allows |
| API | `/api/v1/admin/*` on the console site with the console session only; no API keys | `/api/v1/*` with an access token or an organization API key |

The first platform administrator is created with the `bootstrap-admin` command during installation
(see [First administrator](../install/first-admin.md)). Further administrators are invited by a
platform owner in the console: the new administrator gets a single-use set-password link by e-mail
and nobody else ever sees a password (see [Administrators](../console/security.md#administrators)).

A platform administrator's account may also be an ordinary member of organizations and sign in on
the main site, where it acts with its organization role only. A **break-glass** administrator account
stays console-only: it cannot join an organization, and every main-site sign-in with it (password,
refresh, token exchange, social and SSO) gets the same answer as a wrong password.

Organization tokens never work on admin routes, and console sessions never work on organization
routes. Platform roles are separate from organization roles: they are never listed among an
organization's roles or members, and an organization administrator can neither see nor give them.

## In this section

- [Sign-in methods overview](sign-in-methods.md)
- [Social login](social-login.md) (Google, GitHub, Microsoft)
- [Sign-in configuration reference](sign-in-configuration.md)
- [Which sign-in should I use?](choose-sign-in.md) and [How organization sign-in works](organization-sign-in-flows.md)
- [Microsoft Entra ID](sso-entra-id.md), and [Sign in with Microsoft, step by step](sso-entra-id-oidc.md)
- [Google Workspace](sso-google.md)
- [Generic OIDC and Okta](sso-oidc.md)
- [SAML 2.0](sso-saml.md)
- [SCIM provisioning](scim.md)
- [Sign-up and invitations](sign-up-and-invitations.md)
- [Roles, groups and permissions](roles-and-permissions.md)
- [Two-factor authentication](two-factor.md)
- [Organization sign-in security and the IP allowlist](organization-security.md)
- [Support access](support-access.md): let platform support read your data for a limited time
- [Who can see and do what](access/index.md): roles, teams, outside members, two-factor requirements, refusals and AI assistants

For the security model behind these controls, see [Security](../security/index.md).
