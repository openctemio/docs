---
title: Settings
parent: Platform console
nav_order: 3
---

# Console settings
{: .no_toc }

The **Settings** entry of the [platform console](index.md) opens the settings rail:
instance-wide behaviour that applies to every organization. Settings made here apply at once, on every API
replica, without a restart.

Common rules:

- A settings form has no Save button of its own: a bar appears at the bottom while there
  are unsaved changes, with **Discard** and **Save changes** (Ctrl or Cmd+S), and the page
  asks before you leave with unsaved changes.
- Reading needs any console role; changing a setting needs a **super admin**
  (acting as one, see [Roles and elevation](index.md#roles-and-elevation)), a fresh
  confirmation and, for most settings, a reason. The sign-up policy, platform
  e-mail and social login take a fresh authenticator code on every change; the
  five-minute step-up window does not count.
- Every change writes a row in the admin activity log (never a secret) and is
  emailed to the other administrators.
- Secrets (SMTP password, CAPTCHA secret, webhook address and secret, social login
  client secrets, AI key) are write-only: encrypted with `APP_ENCRYPTION_KEY` and
  never shown again; the page shows only whether one is set. Key rotation (`rekey`)
  re-encrypts all of them.
- Where an environment variable still sets a value, the console shows the setting
  as **Locked by the server**: change it on the server and restart, or remove the
  variable to manage it here.

1. TOC
{:toc}

---

## All settings
{: #configuration }

**All settings** lists every operator setting of the installation in groups
(Instance, Sign-up and sign-in, E-mail, Scanning, Storage, AI, Platform console,
Audit, Alerts, Software updates). For each one it shows:

- where it is managed: **In this console** (applied at once) or **On the server**
  (**Restart to change**);
- where the value comes from: **Set in this console**, **Set on the server** or
  **Default**, and who last changed a console setting;
- **Change**, a link to the page that changes it.

Secrets show only **Set** or **Not set**. Filter with **All**, **In this console**,
**On the server**, **Needs a restart** and **Moving to the console**.

![The Configuration page: the Deployment region section above the setting list, with each setting's source and whether a restart is needed]({{ site.baseurl }}/assets/images/console/configuration.png)
*Figure: Settings, Configuration.*

**Deployment region** (top of the page) is the data region every new organization
is stamped with and shown to its people. It can be set **once, while no
organization exists**, and never changes afterwards; set it before you create the
first organization if you run in more than one region. `DEPLOYMENT_REGION` on the
server locks it.

## Keys and certificates
{: #keys-and-trust }

**Keys and certificates** lists the installation's keys,
certificates and signature roots in one place, read-only: the job signer's keys and root, the
sensor CA, the platform CA, the pairing, content and template signing keys, the organizations'
SAML certificates, the encryption and fingerprint keys and the keys derived from the encryption
key. For each one the page shows what it is for, where it comes from (generated, set on the
server, set in an organization's settings or derived), its public key id or certificate
fingerprint, its expiry, a status (**healthy**, **expires soon**, **expired** or **unknown**) and
how many sensors follow it. Keys that must never be rotated (the encryption and fingerprint keys)
show a lock and the reason.

The page never shows key material or a secret value; a secret only shows whether it is set.
Every console role can read it (`platform.settings.read`, `GET /api/v1/admin/keys`); there is
nothing to change here. Before you rotate `APP_ENCRYPTION_KEY`, read
[Rotating the encryption key](../operations/backup-restore.md#rotating-the-encryption-key): the
content and template signing keys follow it unless they are set on the server.

## Private networks

**Private networks** (in the **General** group) lists the private address ranges the
platform's outbound requests may reach: webhooks, integrations, CI identity issuers, mail
relays and the vulnerability feed mirrors. Everything else on 10.0.0.0/8, 172.16.0.0/12,
192.168.0.0/16 and fc00::/7 stays blocked. Use it for hosts on your own network, for example
a self-managed GitLab or a mail relay. Every organization's webhooks, integrations and CI
connections can reach a range opened here, so open only the hosts the platform needs. A bug-bounty program's scope file and researcher API never use these ranges: they are
read from public addresses only.
With several organizations, read
[when not to open a range](../overview/traffic.md#several-organizations-on-one-platform) first.

- **Set on the server** shows the ranges of `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS`, read
  only ("Changed only in the server's environment ... and a restart").
- **Opened here** lists the console's ranges, each with an optional **Note** (plain text,
  at most 100 characters). **Add range** adds one; at most 32 ranges, each inside one of the
  private ranges above, IPv6 /48 or narrower. A wide range shows a warning: prefer the
  host's own /32 or its /24.
- **Save private networks** needs the Platform owner role (`platform.settings.network`), a
  fresh authenticator code and a reason. "Private networks saved"; the server that answered applies
  the list at once and every other API server within 15 seconds. The change is recorded in the admin audit log with the old
  and new lists and every administrator is told.
- **Test a destination** resolves a **Host name** (or reads an IP address) and says for each
  address whether the platform may reach it: **Reachable**, **Reachable, opened** (and by
  which range), **Blocked** (with the range that would open it, and **Add *range***) or
  **Never reachable**. It only resolves the name; nothing is sent to the host.

Some addresses are never reachable, whatever is listed: loopback, link-local and cloud
metadata addresses, carrier network address space, multicast, broadcast, reserved
addresses, and the platform's own services (database, cache, gateway and the API).

While `SIGNUP_MODE=open` ("Closed while sign-up is open"), no range can be opened here;
ranges can only be removed. When the server runs with the development switch that opens
every private range, the page says so and the list adds nothing until it is turned off.

## Outbound connections

**Outbound connections** (in the **General** group) sets how the platform reaches
outside services: code hosts (GitHub, GitLab, Bitbucket, Azure DevOps), AI providers, Jira,
scanner and import APIs, webhooks and chat, sign-in providers, and the vulnerability feeds and
updates. E-mail is not affected: it goes directly to the mail server. Sensors have their own
proxies ([Sensor proxies](../sensors/proxies.md)).
See [How traffic flows](../overview/traffic.md).

![The Outbound connections page with Through a proxy chosen: the proxy address and sign-in, Advanced, and the status of each type of connection with Test]({{ site.baseurl }}/assets/images/console/outbound-connections.png)
*Figure: Settings, Outbound connections.*

**How this server reaches the internet** offers three choices:

- **Server settings** (the default) uses the proxy set on the server:
  `OPENCTEM_EGRESS_PROXY` (with `OPENCTEM_EGRESS_NO_PROXY`), or the standard `HTTPS_PROXY`
  (with `NO_PROXY`) when that is unset. The page shows what the server uses, for example
  "Directly (no proxy is set)".
- **Directly** sends every request without a proxy, whatever the server sets.
- **Through a proxy** takes a **Proxy address** (`http://`, `https://` or `socks5://`, for
  example `http://proxy.example.com:3128`), an optional **User** and a **Password**. A saved
  password is never shown again ("Set. Type to replace."); **Remove** deletes it.

**Advanced** holds the rest; most installations need none of it:

- **Route per type**: each type of destination follows the main choice (**Same as above**),
  goes **Directly**, or uses another proxy.
- **More proxies**: up to four proxies in all, to send some types another way.
- **Reach directly**: hosts, `.example.com` suffixes, addresses or ranges that never use the
  proxy, such as an internal mirror. Addresses on a private range opened in
  [Private networks](#private-networks) always go directly.
- **Names the proxy may look up**: names this server cannot resolve itself, such as a
  self-hosted service only the proxy can find (a host or `*.example.com`). Well-known public
  services of each type are already allowed.
- **Proxy CA certificate**: only for a proxy that inspects TLS. Paste its CA certificate (PEM).
  It is trusted only on connections through a proxy, never on direct ones.

**Status** lists each type with the route in force and its recent requests on the server that
answered (last success, failures in 24 hours). **Test** sends one request through that type's
route, with your unsaved changes too, and says what to fix: the name does not resolve, the
proxy cannot be reached, the proxy asks for a sign-in, the proxy refused the destination, or
the certificate is not trusted. Tests are rate limited. A test uses a saved password only
while the proxy keeps its saved address: after you change the address, type the password
again to test it.

Saving (**Save changes**, then **Save**) needs the Platform owner role
(`platform.settings.network`), a fresh authenticator code and a reason. The server that
answered applies the change at once and every other API server within 15 seconds; no restart
is needed. The change is recorded in the admin audit log (passwords only as changed or not)
and every administrator is told. Passwords are encrypted with `APP_ENCRYPTION_KEY` and
re-encrypted when you [rotate the key](../operations/backup-restore.md#rotating-the-encryption-key).
If a saved value can no longer be used (for example the key changed), the server settings
apply and the page asks you to save again.

What the proxy must allow:

- **CONNECT** to port 443 of the services you use (and to any other port a destination uses).
  Every request through the proxy is a CONNECT tunnel, plain `http://` destinations too; a
  proxy that allows only plain HTTP requests does not work.
- A proxy sign-in, when needed, is Basic (or SOCKS5 user and password). NTLM and Kerberos
  proxy sign-in are not supported; put an authenticating relay in front if your proxy needs
  them.

The platform checks every destination before the request reaches the proxy: a proxy is never a
way to the platform's own services, loopback, link-local or cloud metadata addresses, or a
private range that is not opened. A name the server resolves is sent to the proxy as the
checked address, so the proxy does not resolve it again; TLS stays end to end. The proxy
itself may be on a private address, but not on this server's own, loopback or link-local
addresses. Have the proxy refuse internal destinations as well, for names it resolves for the
platform.

## Sign-up

**Sign-up** decides who may create an account and an organization. It applies to
email sign-up, Google, Microsoft and GitHub sign-in and creating a team; signing in
to an existing organization through its single sign-on is not affected.

- **Who can create an account?**: **Nobody by public sign-up**, **People on an
  organization's verified domain** (they join that organization and never create
  one) or **Anyone** (disposable addresses are refused; every address is verified
  by email).
- **Who can create an organization?**: **Only platform administrators** or
  **Anyone who signs up** (needs **Anyone** above).
- **Create a personal organization on sign-up**: someone who signs up with no
  invitation and no organization on their e-mail domain gets their own
  organization, with them as owner, once their address is verified (needs
  **Anyone who signs up**; [details](../identity/sign-up-and-invitations.md#personal-organization-on-sign-up)).
- **Let people request access**: when only administrators create organizations,
  people who cannot sign in may ask for one ([Access requests](organizations-and-users.md#access-requests)). While anyone who signs up creates an organization, the switch is disabled with the reason
  (requests are only taken when administrators create organizations); the stored choice is kept.

![The Sign-up page of the platform console with the server setting and the account and organization choices]({{ site.baseurl }}/assets/images/identity/admin-system-signup.png)
*Figure: Settings, Sign-up, on a server with `SIGNUP_MODE=disabled`.*

The server's `SIGNUP_MODE` (`disabled` by default, `domain` or `open`) is a ceiling:
the console can stay at or below it, and options above it are locked. `domain` and
`open` need the platform e-mail. Open sign-up stays closed until a CAPTCHA is set
up ([CAPTCHA](#captcha)), unless the server sets `SIGNUP_CAPTCHA=off-i-understand`.
Opening sign-up needs a second super admin's approval
([Approvals](security.md#approvals)). Existing organizations, users and sessions are
not changed. Organizations created by self-service sign-up start with the
[Limits](#limits) below.

## Sign-in of organizations
{: #organization-sign-in }

**Settings > Sign-in** decides whether organization owners may
[set up their own Microsoft or Google Workspace sign-in](../identity/organization-prepares-its-sign-in.md). After an
upgrade the page asks the question once and nothing changes until you answer. While it is off, owners see their settings
but cannot change them, and a sign-in that is on stays on.

## Social login

**Social login** configures the Google, GitHub and Microsoft buttons
of the organization sign-in page. Per provider: **Client ID**, **Client secret**
(write-only), **Permissions requested** (empty uses the defaults shown), **Offer on the sign-in
page**, the **Redirect URI to register** with a copy button, and **Test
configuration**, which asks the provider whether it accepts the client and whether
the redirect URI is registered. The page also says what the current
[sign-up policy](#sign-up) means for who can sign in with the provider.

- A change applies at once on every server, needs a reason and a fresh code, is
  audited at critical severity (never the secret) and is announced to every
  administrator.
- A new client ID needs its client secret in the same save. A test never pairs a
  new client ID with the stored secret; each test is audited and rate limited.
- A provider whose `OAUTH_<PROVIDER>_CLIENT_SECRET` is set on the server shows
  **Set by the server environment** and is read-only here. `OAUTH_ENABLED=false`
  switches every provider off (**Switched off**).
- No setting links a social sign-in to an existing account by itself. A sign-in
  whose address already has an account is refused (`409 OAUTH_ACCOUNT_EXISTS`), and
  the person links the provider with their own code or password.

Provider guides: [Social login](../identity/social-login.md).

## Limits

**Limits** sets the limits a self-service organization starts with: seats, assets,
findings, sensors, API keys, organizations per person, platform scans and more.
Leave a value empty for no limit. Existing organizations and organizations created
in the console are not changed; one organization's limits are set on its
[Limits tab](organizations-and-users.md#one-organization). Saving needs a fresh
code.

![The Limits page with the starting limits for self-service organizations]({{ site.baseurl }}/assets/images/console/limits.png)
*Figure: Settings, Limits.*

**Default storage quota** is how much uploaded evidence and attachments one
organization may keep, in MiB (`0` means no quota). An organization's own storage
limit (`storage_mb` on its Limits tab) wins. Until a value is saved here,
`STORAGE_TENANT_QUOTA_MB` on the server is the default.

`SELF_SERVICE_START_LIMITS` on the server (a JSON object of limit keys, or
`unlimited`) applies until limits are saved here. Self-service sign-up stays
refused until starting limits exist in one of the two places.

## CAPTCHA

**CAPTCHA** holds the Cloudflare Turnstile **Site key (public)** and **Secret key**.
One CAPTCHA protects registration, the request-access form and every sign-in after
repeated failures, on the organization site and in this console. Without keys only
the rate limits apply. **Check the secret key** asks Turnstile whether it knows the
key. A new secret is also checked before it is saved: an unknown one is
refused, and when Turnstile cannot be reached it is saved only with **Save without
the check**, which the audit log records. Set both keys, or clear both to turn the CAPTCHA off. Changing it needs a
reason.

`CAPTCHA_TURNSTILE_SITE_KEY` and `CAPTCHA_TURNSTILE_SECRET` on the server lock the
setting.

## E-mail

**Email** is the platform SMTP server for sign-up, invitation, verification,
password and administrator e-mails: **Send email**, **SMTP server**, **Port**,
**User name**, **Password**, **Sender address**, **Sender name** and **Use
STARTTLS** (TLS 1.2 or later). With **Send email** off, no e-mail is sent and
set-password links are shown to the administrator instead (never for a new super
admin while approvals are on, see [Administrators](security.md#administrators)).
**Internal CA certificate** takes the PEM certificate of your own authority when it signed
the mail server's certificate (write-only; the page shows its SHA-256 fingerprint; setting,
replacing or removing it needs a second super admin like a new host; see
[Mail without online SMTP](../configuration/mail-without-online-smtp.md#internal-ca-certificate)).
**Send a test email** sends to your own address only, at most 5 a minute per
administrator, and a failure names its cause (untrusted certificate, name mismatch,
login refused, relay denied, cannot connect and so on). Each save asks for a fresh
authenticator code.

The relay receives every set-password, password reset and invitation link, so
saving e-mail turned on with another **SMTP server**, **Port**, connection security
or **User name** than the last relay applied needs a second super admin's approval
(`platform_email.relay`, see [Approvals](security.md#approvals)). Rotating the
password of the same login, changing the sender, sending a test and turning e-mail
off stay one-person.

Account security mail (set-password and owner recovery links, verification,
password reset, two-factor and sign-in notices) always goes through this relay. An
organization's own e-mail channel can carry its business mail (invitation notices,
member notices, scheduled reports) only when the organization ticks **Also send my
organization's business mail through this server** and the platform setting
`email.tenant_relay` allows it: `off`, `verified_sender` (the sender address must be
on a DNS-verified domain of the organization) or `on`. The default is `on` on a
self-managed install and `verified_sender` with `MANAGED_SERVICE=true`
(`ORG_EMAIL_RELAY_MODE` on the server). A super admin changes it under **Organization mail servers** on this page: **Never**
(all mail goes through this deployment's server), **Only from a verified domain**
(the sender must be on a domain the organization has verified, over a secure
connection) or **Always, as configured** (the organization's server is used whenever
it is set). The page says whether the value is **Set in this console** or the server
default. Saving asks for a fresh authenticator code and a reason, applies at once to
every organization, is audited as critical and is sent to every administrator. The
same setting is `GET`/`PUT /api/v1/admin/settings/email-relay`. Sign-in and account
security mail always uses this deployment's server. See
[Email](../configuration/email.md).

There are no `SMTP_*` environment variables (except `SMTP_BASE_URL`); a headless install stores the first setting with `bootstrap-admin` and
`BOOTSTRAP_SMTP_*`.

## Legal and contact
{: #legal }

**Legal and contact** sets what visitors see before they sign in: the terms and privacy links
of the sign-in and sign-up pages, whether the built-in legal pages are served and
their values (organization, service, contact, address, jurisdiction, effective
date), and the `/.well-known/security.txt` contact and policy. Empty fields use the
defaults and the `BRAND_*` settings. Changes show within a minute.

## Two-factor floor

**Settings > Two-factor** sets the lowest two-factor requirement of every
organization: **No minimum** (each organization decides), **Owners and
administrators** (also members with a privileged role) or **Everyone** (every
member of every organization). Organizations can require more, never less.
**Days to set it up** gives **Current members** and **New members** time to enrol
(0 to 90 days). The page shows where the value comes from (**Set in this console**,
or the server default `AUTH_MFA_FLOOR`) and since when it is in force, and
recommends **Owners and administrators** on an upgraded install still on no floor.
**Everyone** stays available: it is the operator's call on a self-managed install,
and members need an authenticator app until organization passkeys exist.

Only a platform owner changes it (permission `platform.settings.mfa`), with a fresh
code and a reason (`GET`/`PUT /api/v1/admin/settings/auth-mfa`). Lowering the floor
asks for confirmation, because organizations that do not require two-factor
themselves stop asking for it at once. Every change applies at once, is audited as
critical and is sent to every administrator. The **All settings** overview links
both this and the organization mail setting to their pages. See
[The platform two-factor floor](../identity/two-factor.md#the-platform-two-factor-floor).

## Leaked credentials

**Leaked credentials** is the platform default for whether the
values of leaked secrets are kept; each organization can choose for itself in its
own Settings. Changing it needs a super admin with a fresh confirmation and a
reason. While it is unset, values are kept on a self-managed install and not kept
on a managed service (`MANAGED_SERVICE`). Turning it off keeps only the masked
form, the type and the fingerprint of new imports; values already kept stay.

## Maintenance notices
{: #announcements }

**Maintenance notices** (in the **Customers** group of the sidebar) publishes a one-line notice (**Information**, **Maintenance** or
**Warning**, with an optional start and end) that every signed-in user sees as a
banner while it is active. Publishing or ending one needs an operations admin, a
confirmation and a reason.

## Alerts

**Alerts** shows whether alerts reach you: low disk space, stale backups, expiring
certificates and changes to these settings. They go to every administrator by
e-mail and, when you set it up, to a chat or paging tool through a webhook.

For e-mail and the webhook the page shows the last alert, the last test and, when
one does not work, since when and why. Press **Send test** and answer **Seen** or
**Not seen**. While no destination works, the console says **Alerts reach nobody**.

![The Alert destinations page: email and webhook with their last alert or test and Send test for each, then the webhook switch, address and optional signing secret]({{ site.baseurl }}/assets/images/console/alerts.png)
*Figure: Settings, Alerts.*

- **Send alerts to the webhook** and **Webhook address**: the address is
  write-only (such addresses often carry a token); internal addresses are refused.
- **Signing secret (optional)**: each request then carries `X-OpenCTEM-Timestamp`
  and `X-OpenCTEM-Signature`, a SHA-256 HMAC of the timestamp, a dot and the body.
  Verify it and reject old timestamps.
- **Send test** sends a test message to that destination.

Changing the receiver needs a reason; the previous receiver is told first. Only
the receiver's scheme and host are kept in the admin activity log. Checks
that must run while the API is down (the API itself not answering, the database
down) belong in your server monitoring: see [Monitoring](../operations/monitoring.md).

## AI provider

**AI provider** is the platform AI provider for organizations that use AI triage
in platform mode, without their own provider. It is a cost and a processor of their
data, so it is off by default.

- **Offer platform AI** (off: organizations in platform mode cannot run AI triage);
- **Provider** (Anthropic Claude, OpenAI or Google Gemini, and the other choices in [A server or gateway of your own](../user-guide/10-settings-and-integrations.md#ai-server-of-your-own)),
  **Model** and **API key**. A server at your own address takes a **Base URL** and its key is optional;
- **Allow private addresses** lets the base URL sit on a private network (10.x,
  172.16-31.x, 192.168.x) and use http, for a self-hosted model. Loopback,
  link-local and cloud-metadata addresses stay refused, and the toggle never
  applies to an organization's own provider;
- a **model allow-list** limits the platform model;
- **Requests at the same time**: how many questions the model gets at once, for all
  organizations (1 to 100). Left empty, the connection starts at 5 for a cloud
  provider and 2 for a server at your own address, and finds a number up to 16 by itself. When the
  key comes from the server's environment, set `AI_PLATFORM_MAX_PARALLEL`;
- under **Advanced**: **Sign-in**, **Requests a minute**, **Requests a minute for each
  organization**, **Time for an answer, in seconds**, **Certificate authority** and **Extra headers**;
- **Test** asks the provider. It tests the values on
  the page before you save them and stores nothing. The saved key and extra headers go only to the
  destination they were entered for: another address, provider, sign-in, certificate authority or
  private-network setting needs them again. A test needs the confirmation of protected actions, once
  for the tests that follow, and each one is in the admin audit log without the key.

**Allow organizations to use their own provider** (on by default) is a policy of
its own: organizations may send their findings to their own AI provider with their
own key (**Settings › AI › AI settings**, see
[AI](../user-guide/10-settings-and-integrations.md#ai)). Turning it off stops every
own provider at its next call; none falls back to the platform key.

Changing the provider, the private-address toggle or the policy needs a reason and
a fresh step-up, and is recorded as a critical audit event. Saving platform AI
turned on with a different destination than the last one applied (provider, base
URL, private-address toggle or API key, including removing the key) needs a second
super admin's approval (`platform_ai.destination`; the console shows **Waiting for a
second administrator**). The approval is bound to the exact destination, with a
keyed fingerprint of the API key. Model and allow-list changes and turning platform
AI off stay one-person.
`ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY` on the server lock the
setting. See [AI triage](../api/ai-triage.md).

A super admin can mark a server at your own address set here as internal and say who
runs it (**Mark as internal**). Nothing is sent because of the mark. Each organization that uses the
platform's model then chooses whether it gets real data, and may choose the data level **Restricted**. Another address or provider, or **Remove
the mark**, ends every organization's choice. Marking needs a reason and a fresh confirmation, and
every administrator is told.

## AI applications

**AI applications** lists every MCP client known to the platform (published
metadata, registered by an organization, or self-registered and unverified) with
its active connections and the number of organizations using it, counts only. An
application that publishes its own metadata appears only after someone approves
it for the first time, so unauthenticated authorization requests cannot fill the
list. Each row shows the host first and the name the application chose as
"Declares itself as {name}". The list pages on the server, with **Search host or
name** and a **Blocked** filter. An operations admin can **Block** an application
everywhere (with a confirmation): it can no longer be authorized, a request already
started is refused at approval, and its tokens stop working. See
[Connect an AI assistant](../user-guide/12-connect-an-ai-assistant.md).
