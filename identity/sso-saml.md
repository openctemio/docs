---
title: SAML 2.0
parent: Identity and access
nav_order: 8
---

# Single sign-on with SAML 2.0
{: .no_toc }

See how it works: [Single sign-on with SAML](../how-it-works/identity/sso-saml.md).

OpenCTEM acts as a SAML 2.0 service provider (SP) for one organization at a time. Any SAML identity
provider works, for example Microsoft Entra ID, Okta, Google Workspace, ADFS or Keycloak. Each
organization has at most one SAML configuration.

An account that already has a password cannot use SAML sign-in yet: it cannot be linked. If many
members have a password, connect the provider with [OpenID Connect](sso-oidc.md) instead.

Step-by-step guides per provider: [Microsoft Entra ID](sso-entra-id.md), [Okta](#okta),
[Google Workspace](#google-workspace). This page is the reference for every SAML provider.

1. TOC
{:toc}

## Who can set it up

A **platform administrator** with the **Platform owner** role (permission
`platform.tenants.sso.write`), in the platform console. With the default `ADMIN_ELEVATION=required`
the console session acts read-only until you click **Elevate** and choose **Platform owner**, with
a reason and your authenticator code; each change then asks you to **Confirm it is you** at most
every five minutes. The details, with what you see, are in
[Entra ID step 1](sso-entra-id.md#step-1-open-the-organization-and-elevate). If the organization
has an owner, every saved change waits for that owner's approval.

## Requirements

- **`APP_URL` set on the API**, to the public HTTPS address of the installation. The SP addresses
  and the audience an assertion must carry are built from it only; nothing of a request (not the
  `Host` header, not `X-Forwarded-Host`) takes part. Without it:
  - SAML sign-in ends on the sign-in page with "Single sign-on could not be completed." and the SP
    metadata address answers `409 SAML_PUBLIC_URL_UNSET`;
  - the console says "The public address of the app is not set. Set APP_URL on the API to see the
    addresses to register.";
  - a production server does not start when SAML is enabled for an organization (the log names
    `APP_URL` and the number of organizations). Outside production (`APP_ENV=development`) it falls
    back to `http://localhost:<SERVER_PORT>` with a warning.

  The Compose bundle, the Helm chart and the Ansible kit set `APP_URL` from the public URL you give
  them.
- **HTTPS.** The request-tracking cookie must survive the cross-site POST back from the IdP, which
  browsers allow only for `Secure` cookies.
- **SP-initiated sign-in only.** Every response must answer a request OpenCTEM sent in the last 5
  minutes (`InResponseTo`); responses the IdP sends on its own (IdP-initiated) are refused. People
  start at the organization's sign-in page or at the connection's **Login URL**. Set the Login URL as
  the application's sign-on URL in the IdP so its portal tile starts there.
- **Redis**: each assertion is accepted once, and its id is remembered in Redis. If Redis cannot be
  reached, SAML sign-in is refused.
- **`OAUTH_FRONTEND_CALLBACK_URL`** is where the browser lands after a successful SAML sign-in. It
  defaults to `APP_URL/auth/callback`; change it only when the web app is at another origin.

## Set it up in the console

In the console: **Customers > Organizations >** the organization **> Single sign-on**. Everything is on this one
page.

![The Single sign-on tab with Microsoft Entra ID chosen: the numbered steps to add OpenCTEM to Entra, paste the metadata URL, test sign-in and turn on]({{ site.baseurl }}/assets/images/identity/saml-setup.png)
*Figure: Platform console, organization, Single sign-on with SAML.*

1. Pick the provider: **Microsoft Entra ID**, **Okta**, **Google Workspace** or **Other SAML**.
   Picking it creates the organization's sign-in address (audited).
2. Work through the four steps below.

The sign-in address has this form, where `<key>` is a random id of the SAML connection, not the
organization's name:

| What | Value |
|---|---|
| Entity ID | `<APP_URL>/api/v1/auth/saml/<key>/metadata` (public; this is the SP metadata) |
| ACS (reply) URL | `<APP_URL>/api/v1/auth/saml/<key>/acs` (HTTP-POST binding) |
| Login URL (**Sign-on URL** in the console, under **Details**) | `<APP_URL>/api/v1/auth/saml/<key>/login` |

The addresses never change when the organization is renamed, and one organization's slug never
addresses another organization's connection. Deleting the configuration retires its addresses: a new
configuration gets new ones.

**Configurations from before v0.24.2** keep their old address, built on the slug the organization had
when it was upgraded, so nothing changes at the identity provider. The page says "This connection
uses an older address. It keeps working." To move to a permanent address, delete and recreate the
configuration, then register the new address at the identity provider. Before upgrading, check
whether an organization that uses SAML gave up its slug and another organization took it; see
[Upgrade](../operations/upgrade.md#from-v0240-or-v0241-to-v0242).

### Step 1: Add OpenCTEM to your provider

Copy two values into the provider. Each provider uses its own names for them:

| Provider | Entity ID is called | ACS (reply) URL is called |
|---|---|---|
| Microsoft Entra ID | **Identifier** | **Reply URL** |
| Okta | **Audience URI** | **Single sign-on URL** |
| Google Workspace | **Entity ID** | **ACS URL** |

The console also offers a metadata file with the same values. The service provider asks for the NameID
format `persistent`. Set it at your identity provider: a sign-in without a permanent user ID is
refused (see [Attributes](#attributes)).

Provider by provider:

- **Microsoft Entra ID**: **Enterprise applications > New application > Create your own**, then
  **Single sign-on > SAML > Upload metadata file**. In **Attributes & Claims**, set the unique user
  identifier to `user.objectid` with the format **Persistent**. In **Users and groups**, assign who may
  sign in. The full walk-through is in [Microsoft Entra ID](sso-entra-id.md).
- **Okta**: see [Okta](#okta).
- **Google Workspace**: see [Google Workspace](#google-workspace).
- **Other SAML**: create a SAML 2.0 app, set the name identifier to **Persistent** and send the
  e-mail as `email`.

### Step 2: Import the provider's metadata

Paste the metadata URL and click **Import**, or upload the file.

| Provider | Where to find it |
|---|---|
| Microsoft Entra ID | **Single sign-on > SAML Certificates > App Federation Metadata Url** |
| Okta | **Sign On > Metadata URL** |
| Google Workspace | A file: **Download metadata** (Google offers no URL). Upload it. |

The console shows the host it found and the certificate's expiry. For a provider without metadata,
**Enter details by hand** (folded) has the fields:

| Field | Value |
|---|---|
| **IdP entity ID (issuer)** | The issuer of your IdP |
| **IdP SSO URL** | The IdP single sign-on endpoint (redirect binding) |
| **Signing certificates (one or more)** | One to five IdP signing certificates, each `-----BEGIN CERTIFICATE-----` ... `-----END CERTIFICATE-----` (for example the current and the next key during a rollover). An assertion signed with any of them verifies. Expired certificates are refused when all of them are expired. |

The import only fills the form; nothing is saved until the next step. It fetches the URL over https
only through the platform's outbound address guard (no private or internal addresses, no redirect to
them or to plain http), reads at most 1 MB, refuses a document that declares a DOCTYPE or entities,
and takes certificates only from the signing keys of the SAML identity provider description. It does
not refresh the certificate later on its own: when the IdP rolls its key, import again and save.

### Step 3: Test sign-in

See [Test sign-in](#test-sign-in).

### Step 4: Turn on

The **Turn on** button works after a test passes on the same values. Changing the entity ID, the
sign-in URL or the certificate asks for a new test. **Turn on without testing** is under **More**.

If the organization has an owner, a save waits for that owner: "Submitted for approval: an owner of
the organization must approve this change before it takes effect." The owner approves it in the
organization's app under **Organization settings > Sign-in and security > Sign-in**, tab **Joining**,
**SSO changes** (with step-up), after comparing the new certificate's SHA-256 fingerprint with the
one in the identity provider. Pending changes expire after 7 days.

### Who can join

This section is folded. **Let people from verified domains join** gives them an account on their first sign-in. The default
role is **Viewer**; **Member** and, from v0.36.1, **Remediator** are the other choices. Admins and owners are never provisioned by SSO.
**Allowed email domains** is optional and comma-separated; blank allows any verified domain of the
organization.

The page also has **Verify the email domain** and **Require single sign-on**. Verify the domain
first, because DNS can take a while: **Add domain**, enter the organization's e-mail domain, publish the TXT record
shown (host `_openctem-verify.example.com`, value `openctem-domain-verification=<token>`), then
**Verify now**. New people are admitted only from verified domains.

**Remove SAML** deletes the configuration after you type the organization's short name; it applies at
once and people can no longer sign in through the IdP. While single sign-on is required, the last working connection cannot be
removed or turned off: turn **Require single sign-on** off first.

## The sign-in page

An organization's SAML connection shows as the button **Continue with your organization**
on its sign-in page, `https://<app>/login?org=<slug>`, next to the OIDC providers. Typing an email
at a verified domain of the organization on `https://<app>/login` offers it too. People can start there, or at the
connection's **Login URL**. A SAML-only organization can therefore turn on **Require single sign-on**.
People who join through SAML on a verified domain get the **Viewer** role unless you chose another
default.

## Test sign-in

A platform administrator can test a SAML connection before turning it on.

- Nothing is saved, no owner approval is needed, and nobody is signed in.
- The test runs every check of a real sign-in: signature, issuer, audience, destination, expiry,
  replay and, for Entra ID, the directory match.
- The provider opens in a pop-up window. Sign in with an account assigned to the app. Pop-ups must be
  allowed for the console.
- The console needs the public address of the app in its own `NEXT_PUBLIC_APP_URL`, the same value as
  the API's `APP_URL`. The Compose bundle sets it. With Helm, set it in `console.extraEnv` when the
  chart does not use `gateway.*`. Without it the test says so; the rest of the setup works.
- When the app is on https, the provider's sign-in URL must be https too. For a provider that only has
  http, use **More** > **Turn on without testing**.
- When the pop-up says the test is finished, close it. The result is in the console.
- The result says who signed in: the e-mail, the domain, whether that domain is verified for the
  organization, and whether the provider sends a permanent user ID. Or it says which check refused
  the response.

The one-time test token is valid for 10 minutes, is used once and is never put in a URL. Only the
administrator who started a test can read its result, and results expire after 30 minutes. Starting a
test is audited and needs the platform permission to manage organization SSO
(`platform.tenants.sso.write`).

The same test is available over the API:

- `POST /api/v1/admin/tenants/{tenantId}/sso/saml-tests` starts a test.
- `GET /api/v1/admin/tenants/{tenantId}/sso/saml-tests/{test_id}` reads its result.

### Test results and fixes

| Result | Fix |
|---|---|
| Different Identifier or Reply URL (audience or destination) | Copy both values again from step 1. |
| Not signed with the metadata certificate | Import the metadata again. |
| Different issuer | Import the metadata again. |
| Arrived too late, or clocks differ | Check time sync on the API host and at the provider. |
| Test link used twice or expired | Test again. |
| No e-mail address | Add the e-mail claim. |
| No permanent user ID | Set the name identifier format to Persistent (Entra ID: `user.objectid`). |
| Directory does not match (Entra ID) | Import this directory's metadata again. |
| No answer in 10 minutes | Test again. |

## Attributes

The mapping is fixed:

| OpenCTEM field | Taken from |
|---|---|
| Email (required) | the NameID when it contains `@`; otherwise the first attribute whose name contains `emailaddress`, `email`, `mail`, or `urn:oid:0.9.2342.19200300.100.1.3` |
| Display name | the first attribute whose name contains `displayname`, `name`, `cn`, or `urn:oid:2.16.840.1.113730.3.1.241` |
| The account it signs in | Entra ID's `tenantid` and `objectidentifier` claims when the issuer is that Entra directory; otherwise a `persistent` NameID. An assertion with neither is refused |

Groups and roles are not read from SAML assertions. Use [SCIM](scim.md) group mappings to drive roles
from the identity provider.

The NameID format must be `persistent` (`urn:oasis:names:tc:SAML:2.0:nameid-format:persistent`), except for Entra ID. A sign-in without a permanent user ID is refused with "set the SAML NameID format to Persistent"; there is no e-mail re-match unless an operator turns on `legacy_email_match` for the connection (see [Sign-in configuration](sign-in-configuration.md#saml)). The account is bound to the pair (IdP entity id, NameID) for
this organization, so a later email change at the IdP follows the same account. Then send the email
in an attribute (for example `email`).

## What OpenCTEM checks

Signature validation, conditions and replay checks are done by an established SAML library; the
stored certificates are the only trust anchor. On top of it:

- The IdP must **sign the assertion** itself. Signing only the whole response is not enough. A
  response must carry exactly one assertion, and encrypted assertions are not accepted.
- **SHA-1 is refused.** Sign with RSA-SHA256 (or stronger) and a SHA-256 digest.
- The assertion's audience must be this connection's Entity ID, its recipient the
  ACS (reply) URL, and the clocks may differ by at most 3 minutes.
- Each assertion is accepted **once**.
- Only the HTTP-POST binding is accepted (no artifact binding).

## Okta

In the Okta Admin Console:

1. **Applications > Create App Integration > SAML 2.0 > Next.** Name it (for example `OpenCTEM`).
2. **Configure SAML**: enter the two values from step 1. **Single sign-on URL** is the ACS (reply) URL
   and **Audience URI (SP Entity ID)** is the Entity ID. Keep **Use this for Recipient URL and
   Destination URL** checked.
3. Set the **Name ID format** to **Persistent**, and add the attribute `email` with the value
   `user.email`. Optionally add `displayName` = `user.displayName`.
4. **Show Advanced Settings**: **Response** and **Assertion Signature** `Signed`, **Signature
   Algorithm** `RSA-SHA256`, **Assertion Encryption** `Unencrypted`.
5. **Finish.** On the **Sign On** tab, copy the **Metadata URL** and import it in step 2.
6. Under **Assignments**, assign the people or groups who may sign in.

The app's tile on the Okta dashboard starts an IdP-initiated sign-in, which OpenCTEM refuses. Hide it
(**General > Application visibility > Do not display application icon to users**) and give people the
sign-in page or the **Login URL**, for example as an Okta bookmark app.

OIDC with Okta is described in [OpenID Connect](sso-oidc.md#organization-sso-with-okta).

## Google Workspace

In the Google Admin console:

1. **Apps > Web and mobile apps > Add app > Add custom SAML app.** Name it, **Continue**.
2. **Google Identity Provider details**: click **Download metadata**. **Continue**.
3. **Service provider details**: **ACS URL** is the ACS (reply) URL, **Entity ID** is the Entity ID,
   **Start URL** is the **Login URL**. Leave **Signed response** unchecked (Google then signs the
   assertion, which OpenCTEM requires). Set the **Name ID format** to **Persistent** and the **Name ID**
   to **Basic Information > Primary email**. **Continue**.
4. **Attribute mapping**: map **Primary email** to `email`. **Finish.**
5. **User access**: turn the app **ON** for everyone, or for the organizational units or groups who
   may sign in. It can take a few minutes to apply.
6. In the console, upload the downloaded file in step 2.

OIDC with Google Workspace is described in [Google Workspace](sso-google.md).

## Certificate expiry

Sign-in stops working when the IdP signing certificate expires. The organization's owners get an
in-app alert and an email 30, 7 and 1 day(s) before it expires, and again when it has expired. Import
the IdP's metadata again (or paste the new certificate) and save it (as a pending change if the
organization has an owner). During a rollover, keep both the old and the new certificate until the
IdP signs with the new one. Each alert is sent once per certificate; saving a new certificate starts
over.

## Who is admitted

- An **existing account** signs in only if it is already a member of the organization **and** its
  email domain is DNS-verified for the organization. Membership alone is not enough, because one
  account may belong to several organizations.
- An account that has a password is refused, also when it is a member with the same email. It keeps
  signing in with the password; when the organization requires SSO, only an owner can still do that,
  or a member the owner gave a [time-limited exception](sso-entra-id.md#step-9-require-single-sign-on).
- A **new person** is provisioned just in time only when **Let people from verified domains join** is on, their email domain is
  DNS-verified for the organization (and admits new people), it is in the allowed email domains of
  the SAML configuration and of the organization (if set).
- A refusal redirects to `/login?error=<code>`: a refusal of the assertion itself is always
  `saml_failed` ("Single sign-on could not be completed. Try again, or contact your
  administrator."), with the reason only in the API log; an admission refusal has its own code
  (table below).

A session from the organization's SAML IdP counts as the organization's SSO: it satisfies SSO
enforcement and the organization's 2FA requirement, for this organization only (when the organization
turned on [SSO must prove two-factor](two-factor.md#sso-must-prove-two-factor), only if the assertion
states a multi-factor authentication context). For
[step-up re-authentication](two-factor.md#step-up-re-authentication), OpenCTEM sends
`ForceAuthn="true"` and requires an `AuthnInstant` no older than 5 minutes.

## Security notes

- Only a platform owner, elevated with a reason and a fresh second factor, can change SAML; every
  change is audited and, for an organization with an owner, applies only after the owner approves
  it.
- No IdP secret is stored: the IdP's public signing certificates are the trust anchor. Compare the
  certificate fingerprint before approving a change.
- The audience comes from `APP_URL`, never from a request header, so an assertion issued to another
  service provider at the same IdP cannot be replayed here.
- The metadata import cannot reach private or internal addresses.

## Troubleshooting

For `saml_failed`, find the line `saml assertion validation failed` (or `saml login failed`) in the
API log; its `error` field names the reason.

| What you see, or the log says | Cause and fix |
|---|---|
| "Single sign-on could not be completed." (`?error=saml_failed`), log `assertion is not signed` | The IdP signs only the response. Sign the assertion. |
| log `weak algorithm` | SHA-1 signing. Use RSA-SHA256. |
| log `cannot validate signature` | The stored certificate is not the IdP's current one. Import the metadata again and save. |
| log `an audience restriction does not name this service provider` or `assertion has no audience restriction` | The entity ID at the IdP differs from Entity ID, or `APP_URL` changed after you registered the addresses. Register them again. |
| log `` `InResponseTo` does not match `` | The sign-in did not start at OpenCTEM (IdP-initiated, a portal tile without a sign-on URL), took more than 5 minutes, or the browser dropped the cookie (plain http). Start from the sign-in page or the **Login URL**. |
| log `expired`, `not yet valid` or `issued in the future` | Clock skew over 3 minutes between the IdP and the API host. Fix the time. |
| log `assertion already used` | The response was posted twice (back button, reload). Sign in again. |
| log `encrypted assertions are not accepted` | Turn off assertion encryption at the IdP. |
| log `replay store unavailable` | Redis cannot be reached. |
| "Set the SAML NameID format to Persistent" (`saml_no_stable_id`) | The assertion has no permanent user ID. Set the NameID format of the application to Persistent at the identity provider. |
| log `assertion has no email address` | Neither the NameID nor an email attribute carries an address. |
| log `SAML login is not enabled` | Turn the connection on (step 4; an owner approves). |
| log `the public URL of the API is not configured (set APP_URL)` | Set `APP_URL` and restart the API. |
| "Your email domain is not allowed for this organization." (`domain_not_allowed`) | The domain is not in the allowed email domains. |
| "This sign-in could not be completed. If you have a password here, sign in with it. Otherwise ask your administrator." (`saml_ask_admin`) | One answer for several reasons; the API log names the reason in the line "organization sign-in refused". Not a member: verify the domain and allow joining, or invite the person. An account with a password: SAML cannot be linked to it yet, sign in with the password. |
| "Your access is waiting for an administrator's approval." (`awaiting_approval`) | **Approve new SSO members** is on; an administrator approves them under Members. |
| Sign-in works but lands on `localhost:3000` | `APP_URL` is not set. Set it (or `OAUTH_FRONTEND_CALLBACK_URL`) to the web app origin. |
| The API does not start and the log says `APP_URL is required: SAML sign-in is enabled for N organization(s)` | A production server with SAML enabled needs `APP_URL` (from v0.24.0). Set it to the public origin of the installation, the one in the SP metadata your IdP has, and start again. |
| Saving says "invalid SAML configuration" | An empty entity ID or SSO URL, a certificate that is not PEM, more than five certificates, or only expired ones. |
| Import says "This address is not allowed: ..." | The URL points to a private or internal address, redirects there, or uses plain http. Upload the metadata file instead. |
| Import says "The address did not answer with a document. ..." | The URL is wrong or unreachable from the API. Upload the file. |
| Import says "The metadata describes no SAML identity provider. ..." | You used a service provider file. Use the IdP's metadata. |
| The sign-in page `?org=<slug>` shows no SAML button | SAML is not turned on for the organization, or the connection has no sign-in address yet. Turn it on, or use the **Login URL**. |
