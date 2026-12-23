---
title: Email (SMTP)
parent: Configuration
nav_order: 2
---

# Email (SMTP)
{: .no_toc }

OpenCTEM sends email through an SMTP relay you provide. Without one, the
platform works, but invitations, email verification, password resets and
set-password links are not delivered.

1. TOC
{:toc}

---

## Two levels of SMTP

| Level | Configured by | Used for |
|---|---|---|
| Platform SMTP | A platform administrator, in the platform console: **Settings > Email** | All account security email (account setup and set-password links, first owner and owner recovery links, email verification, password reset, two-factor and sign-in notices), the set-password link `bootstrap-admin` sends, and every organization's business mail unless its own relay carries it. |
| Organization SMTP | An organization administrator, as an **Email** notification channel (see [Notification channels](notifications.md#email)) | That organization's email notifications, and its business mail (invitation notices, member notices, scheduled reports) when **Also send my organization's business mail through this server** is ticked and the platform allows it. |

Account security email always goes through the platform SMTP, never through an
organization's relay. Without a platform SMTP it is skipped and a warning is
logged.

### Organization relays: platform setting

Whether an organization's relay may carry its business mail is the platform
setting `email.tenant_relay` (console **Settings > Email > Organization mail
servers**, API `/api/v1/admin/settings/email-relay`; changing it needs a platform
owner, a fresh step-up and a reason, is audited as critical and every
administrator is told). The console offers **Never**, **Only from a verified
domain** and **Always, as configured**:

| Value | Meaning |
|---|---|
| `off` | Organization relays carry only the organization's notifications. |
| `verified_sender` | Business mail may use the organization's relay when its sender address is on a DNS-verified domain of the organization. Default with `MANAGED_SERVICE=true`. |
| `on` | Business mail may use the organization's relay. Default on a self-managed install. |

Until a platform owner stores a value, `ORG_EMAIL_RELAY_MODE` sets the
default. The tick box is off on every channel until an owner or administrator
ticks it. When an organization's relay cannot be used, invitation notices fall
back to the platform SMTP and scheduled reports are not sent.

On a hosted service (`MANAGED_SERVICE=true`) an organization's relay must use
port 465, 587 or 2525 with a username, a password and TLS or STARTTLS; port 25 is
refused when the channel is saved, tested and before every send. A channel that
breaks the rule shows `INTEGRATION_EMAIL_RELAY_POLICY` with the reason and stops
sending; its owners get a notice. Self-managed installs are not affected.

{: .warning }
> On a hosted service, an e-mail channel saved before this rule that does not meet
> it stops sending at its next delivery. Every owner of the organization gets an
> in-app notice and an e-mail from the platform. Edit the channel to port 465, 587
> or 2525 with a login and TLS, then test it, and delivery resumes.

### How mail is formatted

Transactional mail (verification, password reset, welcome, invitations, security notices) is
written in English or Vietnamese: the recipient account's language, else the default language of
the organization the mail is for, else English.

Platform and organization mail go through the same sender. Every message carries a
`Date`, a `Message-ID` on the sender's domain and `Auto-Submitted: auto-generated`.
Subjects and sender names with non-ASCII text (for example Vietnamese organization
names) are encoded as RFC 2047. HTML mail is sent as `multipart/alternative` with a
generated plain-text part, quoted-printable encoded and wrapped at 76 characters.
Line breaks in any header value are removed, so a value cannot inject a header.

## Configure platform SMTP

Open the platform console (its own address, not a path of the main application) as a platform administrator, go to
**Settings > Email**, enter the relay (host, port, user, password, sender
address and name, STARTTLS) and save. Saving needs a platform owner and a
fresh authenticator code. Pointing platform email at another relay (a different
host, port, connection security or SMTP username) also needs a second platform
owner's approval, because the relay receives every set-password and
password-reset link; rotating the password of the same login, changing the sender,
sending a test and turning email off do not. **Send a test email** sends a message to your own address (5 a minute per administrator).
The setting applies to the next message, without a restart. The password is
stored encrypted with `APP_ENCRYPTION_KEY`.

The connection uses TLS 1.2 or later and always verifies the relay's
certificate. A relay whose certificate comes from your own certificate authority
is trusted by pasting that CA certificate in **Internal CA certificate** (write-only,
used only for this server, changing it needs the same second approval as a new
relay). **Send a test email** names the cause of a failure. No mail provider
online? See [Send mail without an online provider](mail-without-online-smtp.md).

{: .warning }
The `SMTP_*` environment variables of earlier releases (`SMTP_ENABLED`,
`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`,
`SMTP_FROM_NAME`, `SMTP_TLS`, `SMTP_SKIP_VERIFY`, `SMTP_TIMEOUT`) are gone. The
API refuses to start while one of them is set, and says so: remove them from
`.env`, `docker-compose.override.yml`, the all-in-one env file or the Helm
values, and enter the relay in the console instead.

### Headless installs

To have email working before anyone signs in, pass the relay to
`bootstrap-admin` (see [First administrator](../install/first-admin.md)). It
stores these as the platform setting when none is stored yet. Change them later
in the console. With the Helm chart, set them in
`api.bootstrapAdmin.extraEnv` (see [Kubernetes](../install/kubernetes.md)).

| Variable | Meaning |
|---|---|
| `BOOTSTRAP_SMTP_HOST` | Relay host name. |
| `BOOTSTRAP_SMTP_PORT` | Relay port (default 587). |
| `BOOTSTRAP_SMTP_USER` / `BOOTSTRAP_SMTP_PASSWORD` | Credentials, if the relay requires authentication. |
| `BOOTSTRAP_SMTP_FROM` | Sender address, for example `openctem@example.com`. |
| `BOOTSTRAP_SMTP_FROM_NAME` | Sender display name (default `OpenCTEM`). |
| `BOOTSTRAP_SMTP_STARTTLS` | `false` turns STARTTLS off (default on). |
| `BOOTSTRAP_SMTP_CA_FILE` | Path of a PEM file with the internal CA certificate that signed the relay's certificate (certificates only). |

Links in email use the platform's public origin (`APP_URL`, which the Compose
stack sets from `OPENCTEM_PUBLIC_URL`). Set `SMTP_BASE_URL` only when the
console is served at a different origin.

## Which mail servers work

From v0.36.0 OpenCTEM signs in with a user name and a password by **AUTH PLAIN**
or **AUTH LOGIN**, so a Microsoft 365 mailbox (`smtp.office365.com`, port 587) and
Exchange servers that offer only LOGIN work while password sign-in is on for them.
Up to v0.35.2 only PLAIN works. The user name and password are sent only over TLS,
and a server that does not list its sign-in methods gets neither. Microsoft also turns password sign-in for SMTP off by default
for existing tenants at the
[end of December 2026](https://techcommunity.microsoft.com/blog/exchange/updated-exchange-online-smtp-auth-basic-authentication-deprecation-timeline/4489835).

| Works | Settings |
|---|---|
| A mail server or service that offers PLAIN or LOGIN, for example Amazon SES | Its server name, port 587, user and password |
| A server that accepts OpenCTEM by its address | Leave the user and the password empty |
| Microsoft 365 through an [inbound connector](https://learn.microsoft.com/en-us/exchange/mail-flow-best-practices/how-to-set-up-a-multifunction-device-or-application-to-send-email-using-microsoft-365-or-office-365) for your fixed public address | The server name of your domain's MX record, **port 25**, STARTTLS on, user and password empty |

To see what a server offers, run this, type `EHLO example.com` and look for the
line that starts with `250-AUTH` or `250 AUTH`. It must contain `PLAIN` or `LOGIN`
(before v0.36.0, `PLAIN`):

```bash
openssl s_client -starttls smtp -crlf -quiet -connect mail.example.com:587
```

## Relays on a private network

The API refuses to connect to an SMTP host that resolves to a private address
(RFC 1918 or IPv6 ULA) unless that range is listed in
`OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS`, and never connects to loopback or
link-local addresses. For a relay on a private address, list the smallest range
that holds it, for example `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS=10.20.30.0/24`.
The list applies to every outbound connection of the API, for every
organization: webhook and integration URLs in that range become reachable too. A relay on the Docker host itself must be reached through
an address other than `127.0.0.1`.

E-mail never goes through the proxy set under
[Outbound connections](../console/settings.md#outbound-connections): the API connects to the relay directly.

## Check that it works

Use **Send a test email** on **Settings > Email**. To check account email end to end,
invite a user to an organization (or use **Forgot password** on the sign-in
page) and watch the API log:

```bash
docker compose logs -f api | grep -i -E "email|smtp"
```

## Troubleshooting

| The API log contains | Cause |
|---|---|
| `email service not configured, skipping ...` | No platform SMTP is saved in **Settings > Email** and the organization has no Email channel. |
| `smtp host rejected: ...` | The host resolves to a private, loopback or link-local address. See [Relays on a private network](#relays-on-a-private-network). |
| `failed to connect: ...` | Wrong host or port, or outbound SMTP blocked by a firewall. |
| `authentication failed: ...` | Wrong user or password, or the server offers no method OpenCTEM knows: see [Which mail servers work](#which-mail-servers-work). |
| `failed to start TLS: ... certificate signed by unknown authority` | The relay's certificate is from your own authority: paste its CA certificate in **Internal CA certificate**. |
| `failed to start TLS: ...` | The relay does not offer STARTTLS on that port, or its certificate does not match the host name. |

The [test e-mail](mail-without-online-smtp.md#send-a-test-e-mail-and-read-the-result) result in the console lists every cause and fix.

If links in email show `localhost`, set `OPENCTEM_PUBLIC_URL` (Compose) or
`APP_URL` to the public origin.
