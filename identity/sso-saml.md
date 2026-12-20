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
  start at the connection's **Login URL (SP-initiated)**. The sign-in page
  `https://<app>/login?org=<slug>` lists only the organization's OIDC providers, not SAML, so give
  people the Login URL, or set it as the application's sign-on URL in the IdP so its portal tile
  starts there.
- **Redis**: each assertion is accepted once, and its id is remembered in Redis. If Redis cannot be
  reached, SAML sign-in is refused.
- **`OAUTH_FRONTEND_CALLBACK_URL`** is where the browser lands after a successful SAML sign-in. It
  defaults to `APP_URL/auth/callback`; change it only when the web app is at another origin.

## Service Provider values

In the console: **Customers > Organizations >** the organization **> Single sign-on**. Choose the
identity provider (**Microsoft Entra ID**, **Okta**, **Google Workspace** or **Other SAML**); the tab
shows numbered setup steps with that provider's instructions. In step 1, **Create the sign-in
address** (audited; choosing a provider creates nothing by itself). Step 2 then lists, each with a
copy button:

| Console label | Value | Typical IdP field |
|---|---|---|
| **Metadata / Entity ID** | `<APP_URL>/api/v1/auth/saml/<key>/metadata` (public; the SP metadata) | Entity ID, Identifier, Audience URI |
| **ACS (reply) URL** | `<APP_URL>/api/v1/auth/saml/<key>/acs` (HTTP-POST binding) | ACS URL, Reply URL, Single sign-on URL |
| **Login URL (SP-initiated)** | `<APP_URL>/api/v1/auth/saml/<key>/login` | Sign on URL, Initiate login URI, Start URL |

and, for Entra ID and Other SAML, **Download the metadata file**, a file with the same values to
upload in the IdP (Okta and Google take the values from the copy fields). The SP asks
for the NameID format `persistent`. Set it at your identity provider: a sign-in without a permanent user ID is refused (see [Attributes](#attributes)).

`<key>` is a random id of the SAML connection (from v0.24.2), not the organization's name. The
addresses never change when the organization is renamed, and an organization's slug never
addresses another organization's connection. Saving or validating a configuration does not create
the address; **Create the sign-in address** does, and a first save without one creates it. Deleting the
configuration retires its addresses: a new configuration gets new ones.

**Configurations from before v0.24.2** keep their old address, built on the slug the organization had
when it was upgraded, so nothing changes at the identity provider. Step 1 says "This connection
uses an older address. It keeps working." Each sign-in through it logs a warning. To move to a
permanent address, delete and recreate the configuration, then register the new address at the
identity provider. Before upgrading, check whether an organization that uses SAML gave up its slug
and another organization took it; see [Upgrade](../operations/upgrade.md#from-v0240-or-v0241-to-v0242).

## Configure it

Steps 3 to 7 of the tab, in the order that saves time (DNS can take a while):

1. **Verify the email domain** (step 5): **Add domain**, enter the organization's email domain, **Add**,
   publish the TXT record shown (host `_openctem-verify.<domain>`, value
   `openctem-domain-verification=<token>`; the step keeps showing it with copy buttons until the
   domain is verified), **Done**, then **Verify now** on the row. New people are admitted only from
   verified domains.
2. Steps 1 and 2: create the sign-in address, then register the values above at the IdP (or upload
   the metadata file).
3. Step 3, the IdP's metadata: paste its metadata URL and click **Import**, or **Upload file**
   (Google offers a file only). The step shows the entity ID, the sign-in URL and the signing
   certificates with the first expiry. For an IdP without metadata, **Enter details by hand**
   (folded) has the fields:

   | Field | Value |
   |---|---|
   | **IdP entity ID (issuer)** | The issuer of your IdP |
   | **IdP SSO URL** | The IdP single sign-on endpoint (redirect binding) |
   | **IdP signing certificates (PEM, one or more)** | One to five IdP signing certificates, each `-----BEGIN CERTIFICATE-----` ... `-----END CERTIFICATE-----` (for example the current and the next key during a rollover). An assertion signed with any of them verifies. Expired certificates are refused when all of them are expired; the step shows "N, the first expires on &lt;date&gt; (in N days)." |

   The import only fills the form ("Filled in from the metadata. Check the values, then save in the next step.");
   nothing is saved until you save. It fetches the URL over https only through the platform's
   outbound address guard (no private or internal addresses, no redirect to them or to plain http),
   reads at most 1 MB, refuses a document that declares a DOCTYPE or entities, and takes
   certificates only from the signing keys of the SAML identity provider description. It does not
   refresh the certificate later on its own: when the IdP rolls its key, import again and save.
4. Step 4, **Turn on sign-in and save**:

   | Field | Value |
   |---|---|
   | **Allowed email domains** | Optional, comma-separated. Blank allows any of the organization's verified domains. |
   | **Default role for new users** | **Viewer** (default) or **Member** for people who join on first sign-in. Admins and owners are never provisioned by SSO. |
   | **Auto-provision users** | On to let people on a verified domain join on their first sign-in |
   | **Enable SAML login** | Master switch. While off, the login endpoint refuses requests. |

5. Click **Save changes**. Without an owner: "SAML configuration saved". With an owner: "Submitted
   for approval: an owner of the organization must approve this change before it takes effect." An
   owner approves it in the organization's app under **Organization settings > Sign-in and oversight > Sign-in**,
   tab **Joining**, **SSO changes** (with step-up), after comparing the new certificate's SHA-256
   fingerprint with the one in the IdP. Pending changes expire after 7 days.
6. Step 6, **Test sign-in**: **Open the SAML sign-in** (the **Login URL (SP-initiated)**) in a
   private window. The sign-in page `/login?org=<slug>` offers OIDC providers only, so give SAML
   users this address or the app tile at the IdP. Step 7, optional: **Require single sign-on**.

**Remove SAML** (top of the section) deletes the configuration after you type the organization's
short name; it applies at once and people can no longer sign in through the IdP.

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
- The assertion's audience must be this connection's **Metadata / Entity ID**, its recipient the
  **ACS (reply) URL**, and the clocks may differ by at most 3 minutes.
- Each assertion is accepted **once**.
- Only the HTTP-POST binding is accepted (no artifact binding).

## Okta

In the Okta Admin Console:

1. **Applications > Applications > Create App Integration > SAML 2.0 > Next.** Name it (for example
   `OpenCTEM`).
2. **Configure SAML**:
   - **Single sign-on URL**: the **ACS (reply) URL**. Keep **Use this for Recipient URL and
     Destination URL** checked.
   - **Audience URI (SP Entity ID)**: the **Metadata / Entity ID**.
   - **Name ID format**: `EmailAddress`, **Application username**: `Email`.
   - **Attribute Statements**: `email` = `user.email`, `displayName` = `user.displayName`
     (optional).
   - **Show Advanced Settings**: **Response** and **Assertion Signature** `Signed`, **Signature
     Algorithm** `RSA-SHA256`, **Assertion Encryption** `Unencrypted`.
3. **Finish.** On the **Sign On** tab, copy the **Metadata URL** (or download the metadata file).
4. **Assignments**: assign the people or groups who may sign in.
5. In the console, paste the Metadata URL and click **Import**, fill in
   **Provisioning**, turn on **Enable SAML login** and **Save changes**.
6. The app's tile on the Okta dashboard starts an IdP-initiated sign-in, which OpenCTEM refuses.
   Hide it (**General > Application visibility > Do not display application icon to users**) and
   give people the **Login URL (SP-initiated)**, for example as an Okta bookmark app.

OIDC with Okta is described in [OpenID Connect](sso-oidc.md#organization-sso-with-okta).

## Google Workspace

In the Google Admin console:

1. **Apps > Web and mobile apps > Add app > Add custom SAML app.** Name it, **Continue**.
2. **Google Identity Provider details**: click **Download metadata** (Google offers a file, not a
   URL). **Continue**.
3. **Service provider details**: **ACS URL** = the **ACS (reply) URL**, **Entity ID** = the
   **Metadata / Entity ID**, **Start URL** = the **Login URL (SP-initiated)**. Leave **Signed
   response** unchecked (Google then signs the assertion, which OpenCTEM requires). **Name ID
   format** `EMAIL`, **Name ID** `Basic Information > Primary email`. **Continue**.
4. **Attribute mapping** (optional): `Basic Information > First name` to `displayName`. **Finish.**
5. **User access**: turn the app **ON for everyone** or for the organizational units or groups who
   may sign in. It can take a few minutes to apply.
6. In the console, click **Upload file**, choose the downloaded file, fill in
   **Provisioning**, turn on **Enable SAML login** and **Save changes**.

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
- A password account is never taken over by a SAML sign-in with the same email.
- A **new person** is provisioned just in time only when auto-provision is on, their email domain is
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
| log `an audience restriction does not name this service provider` or `assertion has no audience restriction` | The entity ID at the IdP differs from **Metadata / Entity ID**, or `APP_URL` changed after you registered the addresses. Register them again. |
| log `` `InResponseTo` does not match `` | The sign-in did not start at OpenCTEM (IdP-initiated, a portal tile without a sign-on URL), took more than 5 minutes, or the browser dropped the cookie (plain http). Start from the **Login URL (SP-initiated)**. |
| log `expired`, `not yet valid` or `issued in the future` | Clock skew over 3 minutes between the IdP and the API host. Fix the time. |
| log `assertion already used` | The response was posted twice (back button, reload). Sign in again. |
| log `encrypted assertions are not accepted` | Turn off assertion encryption at the IdP. |
| log `replay store unavailable` | Redis cannot be reached. |
| "Set the SAML NameID format to Persistent" (`saml_no_stable_id`) | The assertion has no permanent user ID. Set the NameID format of the application to Persistent at the identity provider. |
| log `assertion has no email address` | Neither the NameID nor an email attribute carries an address. |
| log `SAML login is not enabled` | Turn on **Enable SAML login** and save (an owner approves). |
| log `the public URL of the API is not configured (set APP_URL)` | Set `APP_URL` and restart the API. |
| "Your email domain is not allowed for this organization." (`domain_not_allowed`) | The domain is not verified for the organization, or not in the allowed email domains. |
| "You do not have access to this organization." (`not_member`) | Not a member and joining on first sign-in is off or not allowed for the domain. |
| "Your access is waiting for an administrator's approval." (`awaiting_approval`) | **Approve new SSO members** is on; an administrator approves them under Members. |
| "An account with this email already exists. ..." (`link_required`) | A password account owns the address. Sign in with it and link the organization's sign-in under **Account > Security**. |
| Sign-in works but lands on `localhost:3000` | `APP_URL` is not set. Set it (or `OAUTH_FRONTEND_CALLBACK_URL`) to the web app origin. |
| The API does not start and the log says `APP_URL is required: SAML sign-in is enabled for N organization(s)` | A production server with SAML enabled needs `APP_URL` (from v0.24.0). Set it to the public origin of the installation, the one in the SP metadata your IdP has, and start again. |
| Saving says "invalid SAML configuration" | An empty entity ID or SSO URL, a certificate that is not PEM, more than five certificates, or only expired ones. |
| Import says "This address is not allowed: ..." | The URL points to a private or internal address, redirects there, or uses plain http. Upload the metadata file instead. |
| Import says "The address did not answer with a document. ..." | The URL is wrong or unreachable from the API. Upload the file. |
| Import says "The metadata describes no SAML identity provider. ..." | You used a service provider file. Use the IdP's metadata. |
| The sign-in page `?org=<slug>` shows no SAML button | Expected: it lists OIDC providers only. Use the **Login URL (SP-initiated)**. |
