---
title: Sign-in configuration reference
parent: Identity and access
nav_order: 11
---

# Sign-in configuration reference
{: .no_toc }

Every setting that controls how people sign in, with the way to set it in Docker Compose, Helm and the
Ansible kit. The complete variable list of the API is in the
[environment variables reference](../configuration/environment-variables.md); this page covers the
sign-in subset. Guides: [Sign-in methods](sign-in-methods.md), [Social login](social-login.md),
[Google Workspace](sso-google.md), [Entra ID](sso-entra-id.md), [SAML](sso-saml.md).

1. TOC
{:toc}

## Rate limits of the sign-in routes

Each public sign-in surface has its own budget per client address (v0.28.0 and later), so one never spends another's:

| Routes | Budget |
|---|---|
| Password sign-in | 5 a minute |
| Sign-in discovery | 20 a minute |
| Each single sign-on step (provider list, authorize, callbacks for OIDC, OAuth and SAML, SAML login and ACS), counted on its own | 60 a minute |
| Back-channel logout from an identity provider | 120 a minute |
| SAML metadata | the general API limit |

An office signing in through single sign-on from one address no longer gets `429` after a few people, and an
identity provider that sends many logouts a minute no longer has them refused. The budgets are shared by every API
replica, with a per-replica fallback when Redis is down.

## Social login (platform-wide)

All are API variables.

| Variable | Default | Meaning |
|---|---|---|
| `OAUTH_ENABLED` | `true` | Master switch for social login. A provider is offered only when its own `*_ENABLED`, client ID and client secret are all set. |
| `OAUTH_FRONTEND_CALLBACK_URL` | `APP_URL/auth/callback`, else `http://localhost:3000/auth/callback` | Where the web app is. The redirect URI of a social sign-in must have the same scheme and host (with port) as this URL. Set it only when the web app is not at `APP_URL`. |
| `OAUTH_STATE_SECRET` | derived from the session secret | Secret that signs the `state` handle. Optional: unset, a separate key is derived from `AUTH_JWT_SECRET` (or `APP_ENCRYPTION_KEY`). It is never a console setting. Set it only to share one value across replicas of an older setup. |
| `OAUTH_STATE_DURATION` | `10m` | Lifetime of a `state` (and the sign-in attempt). The state is a handle to a single-use server-side record bound to the starting browser. |
| `OAUTH_GOOGLE_ENABLED` | `false` | Offer Google. |
| `OAUTH_GOOGLE_CLIENT_ID` | empty | Google OAuth client ID. |
| `OAUTH_GOOGLE_CLIENT_SECRET` | empty | Google OAuth client secret (secret). |
| `OAUTH_GOOGLE_SCOPES` | `openid,email,profile` | Requested scopes; keep `openid`. |
| `OAUTH_GITHUB_ENABLED` | `false` | Offer GitHub. |
| `OAUTH_GITHUB_CLIENT_ID` | empty | GitHub OAuth App client ID. |
| `OAUTH_GITHUB_CLIENT_SECRET` | empty | GitHub OAuth App client secret (secret). |
| `OAUTH_GITHUB_SCOPES` | `read:user,user:email` | Requested scopes. |
| `OAUTH_MICROSOFT_ENABLED` | `false` | Offer Microsoft. |
| `OAUTH_MICROSOFT_CLIENT_ID` | empty | Application (client) ID. |
| `OAUTH_MICROSOFT_CLIENT_SECRET` | empty | Client secret value (secret). |
| `OAUTH_MICROSOFT_SCOPES` | `openid,email,profile,User.Read` | Requested scopes; keep `openid`. |

The redirect URIs to register are `https://<app>/auth/callback/google`, `/github` and `/microsoft`.
From v0.16.0 the same values can be entered in the platform console under **Settings > Sign-in and sign-up > Social login**
(setting key `auth.social_login`; secrets write-only and encrypted, applied live). While
`OAUTH_<PROVIDER>_CLIENT_SECRET` is set, that provider is pinned to the environment and read-only in
the console; `OAUTH_ENABLED=false` switches every provider off whatever the console says.

## Organization SSO (per organization)

Provider settings (issuer, client ID and secret, allowed domains, auto-provision, default role) and
SSO enforcement are stored per organization and edited in the console; they are not
environment variables. These variables support them:

| Variable | Default | Meaning |
|---|---|---|
| `APP_URL` | empty | The public origin. The default of the three variables below is built from it, and SAML needs it: the service-provider URLs and the audience of an assertion are built on it only, never on a request header. From v0.24.0 a production server with SAML enabled for an organization does not start without it. Set it in every deployment. |
| `SSO_ALLOWED_REDIRECT_URIS` | derived | Exact-match allow-list of the redirect URIs of the SSO flow: origins, or origin plus a path prefix ending in `/`. Unset: derived from `CORS_ALLOWED_ORIGINS`, `OAUTH_FRONTEND_CALLBACK_URL` and `SMTP_BASE_URL`. |
| `CORS_ALLOWED_ORIGINS` | `APP_URL` origin | Browser origins allowed to call the API. |
| `SMTP_BASE_URL` | `APP_URL` | Base of the links in e-mails. |
| `APP_ENCRYPTION_KEY` | none (required in production) | Encrypts stored identity-provider secrets and the social login client secrets kept in the console. |

### Microsoft Entra ID

Microsoft Entra ID is set up per organization in the console, as an identity provider of that
organization (**Organizations**, the organization, **Single sign-on**). There is no platform-wide Entra app and no
environment variable for it. From v0.34.0 the `SSO_ENTRA_*` variables are removed: the API does not
start while any of them is set, so unset them before you upgrade. `GET /api/v1/auth/providers` no
longer returns `sso_env_entra_enabled`. Steps: [Entra ID](sso-entra-id.md).

### SAML

A SAML connection finds a returning person by a permanent user ID, scoped to the organization, and
never by the e-mail address alone:

- Microsoft Entra ID: the object id the assertion carries (Entra sends it whatever NameID the
  application uses). Nothing to change.
- Any other identity provider: a NameID in the persistent format,
  `urn:oasis:names:tc:SAML:2.0:nameid-format:persistent`. The service provider metadata asks for it, and the
  sign-in request names no NameID format.

An assertion without a permanent user ID is refused with "set the SAML NameID format to Persistent". The
first sign-in that carries one records it on the account; from then on that ID finds the account. There is
no e-mail re-match by default, and this holds for connections saved before v0.34.0 too. Owners keep
break-glass sign-in (password plus second factor) in an organization that requires SSO.

To link existing users once from an identity provider that cannot send a persistent NameID, an operator can
set `legacy_email_match` to `true` on that connection (column `saml_providers.legacy_email_match`, default
`false`; there is no console control for it). While it is on, an assertion without a permanent user ID
finds the account by e-mail, and the API logs a warning. Even then the e-mail never opens an account that
already has a permanent ID recorded in the organization. Saving the connection in the console sets it
back to `false`. Set the NameID format to Persistent at the identity provider, then save the connection.

## Accounts and sign-up

| Variable | Default | Meaning |
|---|---|---|
| `SIGNUP_MODE` | `disabled` | Sign-up ceiling: `disabled`, `domain` or `open`. Decides whether a social sign-in can create an account. See [Sign-up and invitations](sign-up-and-invitations.md#creating-organizations). |
| `AUTH_PROVIDER` | `local` | `local` (built-in password), `oidc` (external Keycloak realm) or `hybrid`. |
| `AUTH_REQUIRE_EMAIL_VERIFICATION` | `true` | Require a verified e-mail address (production refuses `false` with `local` or `hybrid`). Social and SSO sign-ins are verified by the provider where it proves the address. See [Passwords and email verification](sign-up-and-invitations.md#passwords-and-email-verification). |
| `AUTH_MFA_FLOOR` | `admins` (see note) | Default of the platform [two-factor floor](two-factor.md#the-platform-two-factor-floor) until a platform owner stores a value in the console: `none`, `admins` or `everyone`. An installation that already had users when the floor shipped keeps `none` until its operator raises it. |
| `AUTH_REFRESH_TOKEN_DURATION` | `168h` | Lifetime of a refresh token and of the refresh cookie, also after a SAML sign-in. |
| `ADMIN_PUBLIC_URL` | origin of `APP_URL` | Origin of the platform console, used for its security keys. The platform administrators' identity provider is set in the console, not here. |

## Setting the variables

### Docker Compose

The stack does not pass the `OAUTH_*` variables by default. Put them in a
`docker-compose.override.yml` next to `docker-compose.yml`, which Compose reads automatically, and keep
the secret in `.env` (mode 600):

```yaml
services:
  api:
    environment:
      OAUTH_GOOGLE_ENABLED: "true"
      OAUTH_GOOGLE_CLIENT_ID: "<client-id>.apps.googleusercontent.com"
      OAUTH_GOOGLE_CLIENT_SECRET: ${OAUTH_GOOGLE_CLIENT_SECRET}
```

```bash
# .env
OAUTH_GOOGLE_CLIENT_SECRET=<client-secret>
```

Apply with `docker compose up -d api`. `APP_URL` comes from `OPENCTEM_PUBLIC_URL` (else
`https://<OPENCTEM_HOSTNAME>`); the stack derives `OAUTH_FRONTEND_CALLBACK_URL` and
`NEXT_PUBLIC_APP_URL` from it, so you do not set them unless the web app is on another origin.

### Helm

Set non-secret values in `api.extraEnv` and the secrets from a Kubernetes Secret with
`api.extraEnvFrom`:

```yaml
api:
  extraEnv:
    - name: OAUTH_GOOGLE_ENABLED
      value: "true"
    - name: OAUTH_GOOGLE_CLIENT_ID
      value: "<client-id>.apps.googleusercontent.com"
  extraEnvFrom:
    - secretRef:
        name: openctem-oauth   # holds OAUTH_GOOGLE_CLIENT_SECRET
```

```bash
kubectl -n openctem create secret generic openctem-oauth \
  --from-literal=OAUTH_GOOGLE_CLIENT_SECRET='<client-secret>'
helm upgrade openctem openctem/openctem -n openctem -f values.yaml
```

The chart sets `APP_URL` and the web app's `NEXT_PUBLIC_APP_URL` from the gateway's public URL
(`gateway.publicUrl`), so the redirect URIs follow your public host name.

### Ansible kit

`openctem_api_env` passes non-secret settings to the API. The kit **refuses names that contain
`PASSWORD`, `SECRET`, `TOKEN` or end in `KEY`**, and generates the secrets on the host, so
`OAUTH_*_CLIENT_SECRET` cannot be set through the inventory. What you can set there:

```yaml
openctem_api_env:
  OAUTH_GOOGLE_ENABLED: "true"
  OAUTH_GOOGLE_CLIENT_ID: "<client-id>.apps.googleusercontent.com"
```

`OAUTH_STATE_SECRET` is not needed (it is derived). For the client secret, use the platform console's
**Settings > Sign-in and sign-up > Social login** (from v0.16.0). `APP_URL` is set by the kit from the
host name and is not passed through `openctem_api_env`. Organization SSO needs no variable in the kit;
it is configured in the console.

### Binary installs and the all-in-one image

Write the variables into the API's environment file (`openctem.env` for the all-in-one image, `server.env`
for binaries) and restart the service. The all-in-one image sets
`NEXT_PUBLIC_APP_URL` from `APP_URL`.
