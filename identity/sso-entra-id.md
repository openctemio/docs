---
title: Microsoft Entra ID
parent: Identity and access
nav_order: 5
---

# Single sign-on with Microsoft Entra ID
{: .no_toc }

See how it works: [Single sign-on with SAML](../how-it-works/identity/sso-saml.md) and
[Single sign-on with OIDC](../how-it-works/identity/sso-oidc.md).

This page walks through connecting one organization to its Microsoft Entra ID directory from the
platform console, the way the console does it today. You can connect Entra ID with **SAML 2.0**
(recommended: OpenCTEM keeps only Entra's public signing certificate, no secret) or with
**OpenID Connect (OIDC)** (an app registration and a client secret). Both give the same result:
members of that organization sign in through Entra ID, and the organization can then require it.

1. TOC
{:toc}

## Before you start

**Who does it.** Organization single sign-on is set up by a **platform administrator** in the
platform console, never by the organization's own admins. Changing it needs the
`platform.tenants.sso.write` permission, which only the **Platform owner** role holds. Any console
role can open the tab and read the setup.

**What else you need:**

- An Entra ID administrator who can create enterprise applications (SAML) or app registrations
  (OIDC) in the organization's directory.
- Access to the DNS of the organization's email domain, to publish one TXT record.
- `APP_URL` set on the API to the public address people open in the browser, over HTTPS. The SAML
  addresses and the OIDC redirect URI are built from it. The Compose bundle, the Helm chart and the
  Ansible kit set it for you from the public URL. `<app>` below means that address (for example
  `https://app.example.com`); it is not the platform console's own site.
- `APP_ENCRYPTION_KEY` set on the API (it encrypts the OIDC client secret).
- If the organization already has an **owner**, that owner must approve every SAML or identity
  provider change in the organization's own app (step 6). Tell them it is coming.

**Who signs in this way.** Organization SSO is different from the installation-wide "Sign in with
Microsoft" button. They do not share configuration:

| | Organization SSO (this page) | Social "Sign in with Microsoft" |
|---|---|---|
| Purpose | Members of one organization sign in through that organization's Entra directory | A generic button on the login page for the whole installation |
| Configured by | Platform administrator in the console, approved by the organization owner | Operator, see [Social login with Microsoft](social-microsoft.md) |
| Directory | The organization's own directory only | Any Entra directory (`/common`) |
| Joins people to an organization | Yes, just in time for DNS-verified domains, if turned on | No |
| Counts as the organization's SSO (SSO enforcement, 2FA requirement) | Yes | No |

## Step 1: Open the organization and elevate

1. Sign in to the platform console and open **Customers > Organizations**, then the organization.
2. Open the **Single sign-on** tab. It asks **Which identity provider does the organization use?**
   with five choices: **Microsoft Entra ID** (marked **Recommended**: SAML, no secret to store),
   **Okta**, **Google Workspace**, **Other SAML** and **OIDC (advanced)**. Choose **Microsoft Entra
   ID** for SAML, or **OIDC (advanced)** for step 7. An organization that already has SSO opens on
   the provider it uses (marked **In use**). The choice opens **Set up Microsoft Entra ID**, seven
   numbered steps, each with a tick when it is done: **Create the sign-in address**, **Download the
   metadata file and upload it in Entra**, **Paste Entra's federation metadata URL**, **Turn on
   sign-in and save**, **Verify the email domain**, **Test sign-in** and **Require single sign-on**
   (optional). A **Waiting for an owner's approval** notice is above it when changes are pending.
3. If the tab says "You can view this organization's single sign-on setup. Each step says who can
   change it." and the steps say "You are acting as read-only. Elevate to do this." (or "Needs a
   Platform owner."), your session is acting read-only: the steps show the saved values as text. With the default
   `ADMIN_ELEVATION=required`, every administrator acts read-only after sign-in:
   - Click **Elevate** in the header row. The **Elevate for a while** dialog opens.
   - **Role**: **Platform owner**. **For**: 15, 30 or 60 minutes. **Reason**: at least 10
     characters, for example `Entra ID SSO for example.com, ticket 1234`. Type the **Code from your
     authenticator app** (or leave it empty and confirm with your security key when you have one).
   - Click **Elevate**. The header shows **Platform owner until** the end time, and **End now**
     returns to read-only.

   If **Elevate** is missing, or **Platform owner** is not in the **Role** list, you do not hold the
   Platform owner role: ask a platform owner to do this, or to give you the role under **Roles**
   (see [Roles and elevation](../console/index.md#roles-and-elevation)).
4. Each change on this tab changes who can sign in, so the console asks **Confirm it is you** with
   a fresh authenticator code or your security key. The code you typed to elevate covers the next
   five minutes; after that one confirmation covers five more minutes of changes.

Every change is written to the admin activity log (the organization's **Activity** tab) and to the
organization's own audit log.

## Step 2: Prove the email domain

Single sign-on admits new people only from email domains the organization has proven with DNS.
Do this first: DNS can take a while.

1. In the step **Verify the email domain**, click **Add domain**. The **Add a verified domain**
   dialog opens.
2. **Domain**: the organization's email domain, for example `example.com`. Click **Add**.
3. The dialog shows **Verify example.com** with the record to publish (copy buttons on each line):

   | Host / Name | Type | Value |
   |---|---|---|
   | `_openctem-verify.example.com` | `TXT` | `openctem-domain-verification=<token>` |

4. Click **Done**. Publish the record at the DNS provider, then click **Verify now** on the
   domain's row (row actions).
   When it is found the row shows **Verified** with the date and the step gets its tick. "Still
   pending. The TXT record for example.com was not found yet." means DNS has not caught up: try
   again later. While a domain is not verified, the step shows its record (**TXT record for
   example.com**, with copy buttons).

Adding and verifying a domain applies at once; no owner approval is needed. A domain can be
verified for SSO by one organization only. Public email providers (like `gmail.com`), disposable
domains and public suffixes are refused. OpenCTEM checks the record every day: if it disappears,
the domain stops admitting new people and the owners and admins are alerted.

Each verified domain has a **New people...** action: **Admit new people** (on or off) and the **Role**
they join with (**Identity provider default**, **Viewer** or **Member**). Admitting more people or
with a higher role waits for an owner's approval; lowering applies at once. Administrators are
never added this way.

## Step 3 (SAML): Create the sign-in address

The SAML addresses carry a random id of the organization's SAML connection, not its name, so they
never change when the organization is renamed. They are created once:

1. In the step **Create the sign-in address**, click **Create the sign-in address** (an audited
   action; choosing the provider creates nothing by itself).
2. The next step, **Download the metadata file and upload it in Entra**, now lists, each with a
   copy button:

   | Console label | Example | Entra ID field |
   |---|---|---|
   | **Metadata / Entity ID** | `https://app.example.com/api/v1/auth/saml/<connection-id>/metadata` | **Identifier (Entity ID)** |
   | **ACS (reply) URL** | `https://app.example.com/api/v1/auth/saml/<connection-id>/acs` | **Reply URL (Assertion Consumer Service URL)** |
   | **Login URL (SP-initiated)** | `https://app.example.com/api/v1/auth/saml/<connection-id>/login` | **Sign on URL** |

   and **Download the metadata file**, a file with the same values. Below them the step repeats the
   Entra settings of step 4, with `user.objectid` as a copy field.

If the step says "The public address of the app is not set. Set APP_URL on the API to see the
addresses to register.", set `APP_URL` on the API, restart it and reload the page.

## Step 4 (SAML): Create the application in Entra ID

In the Microsoft Entra admin center:

1. **Enterprise applications > New application > Create your own application.** Name it (for
   example `OpenCTEM`), choose **Integrate any other application you don't find in the gallery
   (Non-gallery)** and click **Create**.
2. In the new application, **Single sign-on > SAML**.
3. **Basic SAML Configuration**: click **Upload metadata file** and choose the file from **Download
   the metadata file**, or click **Edit** and paste the values from the table in step 3:
   - **Identifier (Entity ID)**: the **Metadata / Entity ID** address. Make it the default.
   - **Reply URL (Assertion Consumer Service URL)**: the **ACS (reply) URL**.
   - **Sign on URL**: the **Login URL (SP-initiated)**. Set it: it makes the application's tile in
     My Apps start the sign-in from OpenCTEM, which is the only way OpenCTEM accepts (see
     [Test the sign-in](#step-8-test-the-sign-in)).
   - **Relay State** and **Logout Url**: leave empty. OpenCTEM does not use them.

   Save.
4. **Attributes & Claims > Edit**:
   - **Unique User Identifier (Name ID)**: source attribute `user.objectid`, name identifier format
     **Persistent**. Do not use the email or the user principal name as the identifier: both can be
     renamed and reused in the directory.
   - Keep the `emailaddress` claim (source `user.mail`): OpenCTEM reads the email from it when the
     Name ID is not an address. Every person who signs in needs a mail address in Entra.
   - Keep the claims Entra adds by default, `http://schemas.microsoft.com/identity/claims/tenantid`
     and `.../objectidentifier`: OpenCTEM binds the account to the Entra object id and directory id
     from these, never to the email.
   - Group claims are not read. To set roles from Entra groups, use [SCIM](scim.md#roles-from-groups).
5. **SAML Certificates**: keep **Signing Option** at **Sign SAML assertion** (or **Sign SAML
   response and assertion**) and **Signing Algorithm** at **SHA-256**. OpenCTEM refuses a response
   whose assertion is not signed, and refuses SHA-1. Copy the **App Federation Metadata Url**.
6. **Users and groups > Add user/group**: assign the people or groups who may sign in. Entra refuses
   everyone else (`AADSTS50105`).

What OpenCTEM reads from the assertion:

| OpenCTEM field | Read from |
|---|---|
| Email (required) | The Name ID when it contains `@`; otherwise the first attribute whose name contains `emailaddress`, `email`, `mail` or `urn:oid:0.9.2342.19200300.100.1.3` |
| Name shown in the app | The first attribute whose name contains `displayname`, `name`, `cn` or `urn:oid:2.16.840.1.113730.3.1.241`. It is only a label. |
| The account it signs in | Entra's `tenantid` and `objectidentifier` claims (when the issuer is that directory), else a Persistent Name ID, else the email |
| Proof of a second factor | The authentication context `http://schemas.microsoft.com/claims/multipleauthn`, which Entra sends after MFA (enforce MFA with Conditional Access) |
| Groups and roles | Nothing: use SCIM |

## Step 5 (SAML): Import Entra's metadata and save

Back in the console:

1. Step **Paste Entra's federation metadata URL**: paste the **App Federation Metadata Url** and click **Import** (or click
   **Upload file** and choose the Federation Metadata XML you downloaded from Entra). The toast says
   "Filled in from the metadata. Check the values, then save in the next step." The step shows
   **Entity ID (issuer)**, **Sign-in URL** and **Signing certificates** (how many, and "the first
   expires on &lt;date&gt; (in N days)"), and "Not saved yet: save in the next step." For an identity
   provider without metadata, **Enter details by hand** (folded) has the three fields:

   | Field | Value from Entra (SAML Certificates and Set up section) |
   |---|---|
   | **IdP entity ID (issuer)** | **Microsoft Entra Identifier**, `https://sts.windows.net/<directory-id>/` |
   | **IdP SSO URL** | **Login URL**, `https://login.microsoftonline.com/<directory-id>/saml2` |
   | **IdP signing certificates (PEM, one or more)** | **Certificate (Base64)**, pasted as `-----BEGIN CERTIFICATE-----` ... `-----END CERTIFICATE-----`. Up to five, for example the current and the next one during a rollover. |

2. Step **Turn on sign-in and save**:

   | Field | Value |
   |---|---|
   | **Allowed email domains** | Optional, comma-separated, for example `example.com`. Blank allows any of the organization's verified domains. |
   | **Default role for new users** | **Viewer** (default) or **Member**: the role of people who join on their first sign-in. SSO never makes anyone an admin or owner. |
   | **Auto-provision users** | On to let people with an address on a verified domain join on their first sign-in. Off: only existing members can sign in. |
   | **Enable SAML login** | On. While off, the configuration is kept but sign-in is refused. |

3. Click **Save changes** (and confirm it is you if asked).
   - If the organization has no owner yet, the toast says "SAML configuration saved".
   - If it has an owner, the toast says "Submitted for approval: an owner of the organization must
     approve this change before it takes effect." and **Waiting for an owner's approval** appears at
     the top of the tab and next to the step. The steps show the live configuration until the owner
     approves.

**Reset** discards your unsaved edits. **Remove SAML** deletes the configuration and retires its
addresses (you type the organization's short name to confirm); a new configuration gets new
addresses that must be registered in Entra again.

## Step 6: The owner approves the change

When the organization has an owner, every SAML or identity provider change waits for them. The
owners are notified in the app and by email. An owner:

1. Opens the organization's app, **Organization settings > Sign-in and oversight > Sign-in**, tab **Joining**.
2. Under **SSO changes**, checks the **Proposed configuration** (for SAML, compares the new
   certificate's SHA-256 fingerprint with the one shown in Entra ID) and clicks **Approve**, then
   confirms their identity (step-up). **Reject** discards it.

A pending change expires after 7 days; a newer change replaces an older one. Deleting a
configuration, verifying domains and requiring SSO do not wait for approval.

![The Single sign-on tab of an organization in the admin console with a change waiting for the owner's approval]({{ site.baseurl }}/assets/images/identity/admin-organization-sso.png)
*Figure: Platform console, organization, Single sign-on.*

![The Joining tab of the Sign-in settings, ending with the SSO changes section]({{ site.baseurl }}/assets/images/identity/sso-approvals.png)
*Figure: The owner approves the change under Settings, Sign-in, Joining, SSO changes.*

## Step 7 (OIDC instead of SAML)

Use this instead of steps 3 to 5 when you prefer OpenID Connect: choose **OIDC (advanced)** on the
**Single sign-on** tab. Its first step, **Register the app at the provider and connect it**, lists
the providers; the steps that follow (verify the domain, test, require SSO) are the same.

### Register the application in Entra ID

In the Microsoft Entra admin center, **App registrations > New registration**:

1. **Name**: for example `OpenCTEM`.
2. **Supported account types**: **Accounts in this organizational directory only**.
3. **Redirect URI**, platform **Web**: `https://<app>/auth/sso/callback/entra_id`, exactly (scheme,
   host, port and path). The console shows it, with a copy button, when you open **Microsoft Entra
   ID** in that step (**Set up in Microsoft Entra ID**, **Redirect URI (type: Web)**), with the
   `xms_edov` and `auth_time` claims as copy fields. A mismatch gives `AADSTS50011`.
4. **Certificates & secrets > New client secret.** Copy the secret **Value** (not the Secret ID)
   and note its expiry date: sign-in stops when it expires.
5. **Overview**: copy the **Application (client) ID** and the **Directory (tenant) ID**.
6. **API permissions**: delegated Microsoft Graph `openid`, `email`, `profile` and `User.Read`.
   Grant admin consent if your directory requires it. No application permissions are needed.
7. **Token configuration > Add optional claim > ID**, and add:
   - `xms_edov` (required): "email domain owner verified". OpenCTEM trusts the email address of an
     Entra sign-in only when this claim is `true`. Without it, every sign-in is refused. Accept the
     prompt to turn on the Microsoft Graph email permission.
   - `auth_time` (recommended): needed for [step-up re-authentication](two-factor.md#step-up-re-authentication)
     of SSO users who have no authenticator.
8. Do not enter an OpenCTEM address as the **Front-channel logout URL**: OpenCTEM does not support
   it.

OpenCTEM reads the email from the ID token (only with `xms_edov` true) and binds the account to the
token's `oid` in your directory (`tid`), so a later email change in Entra follows the same account.

### Add the provider in the console

In the step **Register the app at the provider and connect it**, click **Microsoft Entra ID** to
open it and fill in:

| Field | Value |
|---|---|
| **Display name** | The button label, for example `Sign in with Example Corp` |
| **Directory (Tenant) ID** | The Directory (tenant) ID GUID. Required: `common`, `organizations`, `consumers` and domain names are refused. |
| **Client ID** | The Application (client) ID |
| **Client secret** | The secret value. Stored encrypted; on a later edit leave it empty to keep it. |
| **Allowed email domains** | Optional, comma-separated. Narrows which verified domains may sign in. |
| **Auto-provision users** | On to let people on a verified domain join on their first sign-in |
| **Default role** | **Viewer** or **Member** for people who join that way |
| **Status** | **Active** to offer the provider (shown when editing) |

Click **Configure** (a new provider) or **Save changes**. The toast says "Microsoft Entra ID
configured", or "Submitted for approval: ..." when an owner must approve (step 6). A provider saved
without a GUID shows **Needs directory ID** and is not offered.

The scopes are `openid email profile User.Read`. Because the token's `tid` must equal the Directory
(tenant) ID, accounts of other directories and personal Microsoft accounts are refused.

## Step 8: Test the sign-in

Use a private browser window and a test account that is assigned to the application.

**SAML.** In the step **Test sign-in**, click **Open the SAML sign-in** (the **Login URL
(SP-initiated)**, also with a copy button), or open the
application's tile in My Apps (it goes to the **Sign on URL**). You are sent to Microsoft, sign in,
and land in the organization. The sign-in page `https://<app>/login?org=<slug>` lists only OIDC
providers, so give SAML users the Login URL (or the My Apps tile). OpenCTEM accepts only sign-ins it
started, within 5 minutes: a response that Entra sends on its own (IdP-initiated, for example the
tile without a Sign on URL) is refused.

**OIDC.** In the step **Test sign-in**, click **Open the sign-in page**
(`https://<app>/login?org=<organization-slug>`) and choose the provider's button. Once
a domain is verified for the organization, typing an email at that domain on `https://<app>/login`
also offers the button.

When it worked, the person is in the organization; the organization's audit log records the
sign-in, and a person who joined on first sign-in appears under **Organization settings > People and access >
Members** with the default role.

### Who is admitted

- An **existing member** signs in when their account is already bound to this Entra user, or when
  their account has no password yet (for example invited or SCIM-provisioned), the Entra email
  matches it and the email domain is verified for the organization.
- A member who has a **password** signs in with it once and links Entra under **Account > Security
  > Organization sign-in**, confirming with their authenticator code (or password when two-factor
  authentication is off) and signing in at Entra again. SSO never takes over a password account by
  itself. See [Link your organization's sign-in](sign-in-methods.md#link-your-organizations-sign-in-to-a-password-account).
- A **new person** joins on first sign-in only when auto-provision is on, their email domain is
  verified for the organization (and admits new people), it is in the provider's allowed domains
  (if set) and in the organization's allowed email domains (if set). They get the default role.
  Otherwise they must be [invited](sign-up-and-invitations.md).
- When the owner turned on **Approve new SSO members**, a person who joins this way waits with no
  access until an administrator approves them under **Organization settings > People and access > Members**.

## Step 9: Require single sign-on

When sign-in works, you can make it mandatory. The step **Require single sign-on** (optional) lists
its preconditions as checks; the switch turns on only when all hold:

- a working provider exists (SAML or OIDC; otherwise "Configure SAML or an OIDC provider first.");
- at least one domain is verified for SSO;
- "An owner or admin has signed in through the identity provider." (otherwise "Waiting for an owner
  or admin to sign in through the identity provider once."; an owner who signed up with a password
  does this by linking Entra under **Account > Security**);
- "An owner has two-factor authentication, so emergency sign-in for owners works." (otherwise
  "Waiting for an owner to turn on two-factor authentication.").

Turn the switch on. By default this also revokes the user API keys and AI (MCP) connections that
exist now (the step shows their counts); clear **Revoke the N API keys and N AI connections that
exist now** to keep them. Keys and connections made later from an SSO sign-in keep working. The
toast says "SSO sign-in is now required". Turning it off asks **Allow password sign-in for
&lt;organization&gt;?**; the SSO configuration is kept.

While it is required, members must sign in through the organization's identity provider; a password
session, a social sign-in or another organization's SSO is refused for this organization
(`SSO_REQUIRED`, "Your organization requires single sign-on. Sign in through your identity
provider."). An **owner** can still sign in with a password **and their second factor**
(break-glass): each such sign-in is written to the audit log as `sso.break_glass_used` and announced
to the other owners and admins. If a verified domain later fails its daily DNS check, SSO stays
required and the owners are alerted.

The owner can grant time-limited exceptions to named members (at most 90 days, two-factor
required) under **Organization settings > Sign-in and oversight > Sign-in**, **Personal accounts and SSO
exceptions**.

## Step 10: When someone leaves

Microsoft Entra ID does not send OpenID Connect back-channel logout, and does not tell OpenCTEM when
a user is disabled or deleted. Disabling the user in Entra does **not** end their OpenCTEM sessions.
To remove access as soon as someone is removed in Entra:

- turn on [SCIM provisioning](scim.md#microsoft-entra-id): unassigning or deleting the user in Entra
  offboards their membership, effective on their next request;
- or remove the member in OpenCTEM (**Organization settings > People and access > Members**), or revoke their
  sessions.

Otherwise a session ends when it expires (`AUTH_SESSION_DURATION`, 30 days by default) or its refresh
token is not used for `AUTH_REFRESH_TOKEN_DURATION` (7 days by default).

## Certificates and secrets expire

- **SAML signing certificate.** The owners get an in-app alert and an email 30, 7 and 1 day(s)
  before it expires, and when it has expired. The step **Paste Entra's federation metadata URL**
  shows "N, the first expires on &lt;date&gt; (in N days)" under **Signing certificates**. When Entra
  rolls its key, click **Import** there again, save, and have
  the owner approve. During a rollover keep both certificates (the import does this when Entra
  publishes both). See [Certificate expiry](sso-saml.md#certificate-expiry).
- **OIDC client secret.** Create a new secret in Entra before the old one expires, paste it into
  **Client secret** and save (the owner approves).

## Optional: one shared Entra app for selected organizations

An operator can run one Entra app registration (OIDC) for several organizations with environment
variables. The fallback applies only to organizations listed in `SSO_ENTRA_ALLOWED_TENANTS` that have
no Entra provider of their own, and the same admission rules apply.

| Variable | Default | Meaning |
|---|---|---|
| `SSO_ENTRA_ENABLED` | `false` | Turns the fallback on |
| `SSO_ENTRA_CLIENT_ID`, `SSO_ENTRA_CLIENT_SECRET` | | App registration credentials |
| `SSO_ENTRA_TENANT_ID` | `common` | Directory id. With `common`, `organizations` or `consumers`, `SSO_ENTRA_ALLOWED_DOMAINS` is required and auto-provisioning is turned off |
| `SSO_ENTRA_ALLOWED_DOMAINS` | empty | Comma-separated email domains |
| `SSO_ENTRA_DEFAULT_ROLE` | `viewer` | `viewer` or `member` |
| `SSO_ENTRA_AUTO_PROVISION` | `true` | Just-in-time provisioning |
| `SSO_ENTRA_DISPLAY_NAME` | `Microsoft Entra ID` | Button label |
| `SSO_ENTRA_ALLOWED_TENANTS` | empty (fallback off) | Comma-separated organization slugs allowed to use the fallback |

## Redirect URI allow-list (OIDC)

The API accepts only redirect URIs on an exact-match allow-list, `SSO_ALLOWED_REDIRECT_URIS`. When
unset, it is derived from `CORS_ALLOWED_ORIGINS`, `OAUTH_FRONTEND_CALLBACK_URL` and `SMTP_BASE_URL`,
which is right when the web app is at `APP_URL`. Set it explicitly only for another origin:

```bash
SSO_ALLOWED_REDIRECT_URIS=https://app.example.com/auth/sso/callback/entra_id
```

## Security notes

- Only a platform owner, elevated for a limited time with a reason and a fresh second factor, can
  change an organization's SSO; every change is audited in the admin activity log and the
  organization's audit log, and changes to an organization with an owner apply only after that
  owner approves them.
- SAML keeps no Entra secret: the stored signing certificates are the only trust anchor. Assertions
  must be signed (SHA-256 or stronger), carry this connection's audience, answer a request OpenCTEM
  started and are accepted once (replay is refused; Redis is required).
- The OIDC client secret is stored encrypted with `APP_ENCRYPTION_KEY` and never shown again.
- Accounts are bound to the Entra object id, never to the email; an SSO sign-in never takes over an
  account that signs in another way.
- SSO never provisions admins or owners; admin roles from the directory need an owner-configured
  SCIM group mapping.

## Troubleshooting

The sign-in page shows the message for the `?error=` value; the exact reason of a SAML refusal is
only in the API log, on the line `saml assertion validation failed` (field `error`) or `saml login
failed`.

| What you see | Cause and fix |
|---|---|
| The tab says "You are acting as read-only. Elevate to do this." (or "Needs a Platform owner.") and the fields are greyed out | Your session is read-only. **Elevate** as **Platform owner** (step 1). Without that role, ask a platform owner. |
| "Your console role cannot do this. Ask a platform owner." | The session is not acting as Platform owner, or the elevation ended. Elevate again. |
| "Enter a fresh code from your authenticator." (`STEP_UP_REQUIRED`) | The five-minute confirmation window ended or the code was already used. Type a new code. |
| **Service provider details** says the public address is not set | `APP_URL` is not set on the API. Set it and restart. |
| Save fails with "invalid SAML configuration" | A required field is empty, the IdP SSO URL is not a URL, the certificate is not PEM, every certificate has expired, or there are more than five. Import the metadata again. |
| Import says "This address is not allowed: it points to a private or internal network, or redirects there or to plain http." | Upload the Federation Metadata XML file instead. |
| Import says "The metadata has no signing certificate." or "Every signing certificate in the metadata has expired." | Create or activate a signing certificate under **SAML Certificates** in Entra. |
| "Failed to add domain": "This is a shared/public email domain and cannot be verified" | Use the organization's own domain. |
| "This domain is verified by another organization. ..." (409) | Another organization holds the claim; it can move only 7 days after that organization's DNS proof lapses. |
| "Still pending. The TXT record for ... was not found yet." | DNS has not propagated, or the record is on the wrong host. The host is `_openctem-verify.<domain>`. |
| The save is not live yet | It is waiting for the owner (**Waiting for an owner's approval**). Pending changes expire after 7 days. |
| Back on the sign-in page with "Single sign-on could not be completed." (`?error=saml_failed`) | Check the API log. `assertion is not signed`: set **Sign SAML assertion** in Entra. `weak algorithm`: set SHA-256. `cannot validate signature`: the stored certificate is not Entra's current one; import the metadata again. `an audience restriction does not name this service provider`: the **Identifier (Entity ID)** in Entra differs from **Metadata / Entity ID**. `InResponseTo` or `expired`: the sign-in was not started from OpenCTEM, took more than 5 minutes, or the clocks differ by more than 3 minutes. `assertion already used`: the response was posted twice. `assertion has no email address`: the user has no mail in Entra, or the `emailaddress` claim was removed. `SAML login is not enabled`: turn on **Enable SAML login** and save. A response that comes back to a plain-http address also fails: SAML needs HTTPS. |
| `AADSTS50105` | The user is not assigned to the enterprise application. Assign them under **Users and groups**. |
| `AADSTS700016` | The **Identifier (Entity ID)** in Entra differs from the SP metadata. Upload it again. |
| `AADSTS50011` | OIDC: the redirect URI in Entra does not exactly match `https://<app>/auth/sso/callback/entra_id`. |
| "Your email domain is not allowed for this organization." (`domain_not_allowed`) | The email domain is not verified for the organization, or not in the allowed email domains. |
| "You do not have access to this organization. Contact your administrator." (`not_member`) | Not a member and joining on first sign-in is not allowed: verify the domain, turn on **Auto-provision users** and **Admit new people** on the domain, or invite the person. |
| "Your access is waiting for an administrator's approval." (`awaiting_approval`) | **Approve new SSO members** is on. An administrator approves them under Members. |
| "An account with this email already exists. Sign in with your password, then link this sign-in under Account > Security." (`link_required`) | The address belongs to a password account. The person signs in with it and links the organization's sign-in. |
| "This email is registered with a different sign-in method." (`different_method`) | The account is bound to another sign-in method or another Entra user. This is the account-takeover guard. |
| "Your identity provider has not verified your email address." (`email_unverified_at_idp`) | OIDC: add the `xms_edov` optional claim; personal accounts and guests whose domain is not verified in the directory are refused. |
| `404` "SSO provider not configured" (`SSO_NOT_CONFIGURED`) | Wrong `?org=` slug, no active `entra_id` provider, a change still waiting for the owner, or a provider without a Directory (tenant) ID GUID (**Needs directory ID**). |
| "Invalid redirect URI." (`SSO_INVALID_REDIRECT`) | The callback is not in `SSO_ALLOWED_REDIRECT_URIS`. |
| "Your organization requires single sign-on." (`SSO_REQUIRED`) | SSO is required: sign in through the identity provider. Owners can use password and second factor. |
| "This organization requires your identity provider to confirm a second factor." (`MFA_IDP_EVIDENCE_REQUIRED`) | The organization turned on **SSO must prove two-factor**. Enforce MFA for the application with Conditional Access and sign in again. |
| Protected actions say "sign in again" and then fail | OIDC: add the `auth_time` optional claim, or have the user enrol an authenticator. |
| A person disabled in Entra can still use OpenCTEM | Entra sends no logout. Turn on SCIM, or remove the member (step 10). |
| "cannot enforce SSO ..." when turning on **Require single sign-on** | A precondition in step 9 is not met; the step lists which. |

The engineering reference is
[configure-entraid.md](https://github.com/openctemio/openctem/blob/develop/server/docs/how-to/configure-entraid.md).
