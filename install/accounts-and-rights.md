---
title: Accounts and rights to request
parent: Install
nav_order: 1
description: What to ask other teams for before you install OpenCTEM, with the smallest rights and a text to send for each request.
---

# Accounts and rights to request before you install
{: .no_toc }

Most of the waiting in an installation is for other teams. This page lists what
to ask, from whom, and the smallest rights that work. Send the requests early
and install in the meantime.

1. TOC
{:toc}

## The minimum for a first working installation

You need only these four:

1. **A server** of the right [size](index.md#sizing).
2. **A name or a fixed IP address** for it, and a certificate. For a test, the
   gateway makes its own certificate and you ask nobody.
3. **A way to get the images**: outbound HTTPS to `ghcr.io` and
   `pkg-containers.githubusercontent.com`, or
   [your own registry](air-gapped.md).
4. **Two people** who will be platform administrators, each with an
   authenticator app.

Without e-mail, invitations are not delivered and the console shows the
set-password link for you to pass on. Everything else on this page can be added
later without installing again.

## All requests at a glance

| What | Ask | For | When | Smallest rights | You get back |
|---|---|---|---|---|---|
| [DNS name and certificate](#dns-name-and-certificate) | Network or DNS team | The address people and sensors use | Day one | One name, better two | The names, the certificate chain and its key |
| [Account to send mail (SMTP)](#account-to-send-mail-smtp) | Mail team | Invitations, password links, notices | First week | Send as one address, read nothing | Server, port, user, password, sender address |
| [Outbound network or proxy](#outbound-network-or-proxy) | Firewall or proxy team | Images, vulnerability data, the services below | Day one | HTTPS to the listed names only | Rules in place, or the proxy address |
| [Backup storage](#backup-storage) | Storage team | Copies off the server | Before production | One bucket or one SFTP folder | Address and key |
| [Sign-in](#sign-in-entra-id-or-another-provider) | Identity team | People sign in with their work account | Before you invite people | One application, no directory rights | Metadata address, or client ID and secret |
| [Jira](#jira) | Jira administrator | Tickets | Later | Browse and create in one project | Account, token, project key |
| [Teams, Slack, Telegram](#teams-slack-and-telegram) | Channel owner | Alerts in a chat | Later | Post to one channel | An address or a bot token |
| [GitLab, GitHub](#gitlab-and-github) | Group or organization owner | Repository list, gate on merge requests | Later | Read; write only for the gate | A token, or the App installed |
| [Tenable.sc](#scanner-accounts-such-as-tenablesc) | Scanner administrator | Bring in scan results | Later | View chosen repositories | Address and two API keys |
| [Splunk](#splunk) | Splunk administrator | Send events to the SOC | Later | One collector token, one index | Address and token |
| [AI model](#ai-model-connection) | AI platform owner | Triage suggestions | Later, optional | A key for one project with a spending limit | Address, model name, key |

For every account: use one that belongs to no person, write down its owner and
its end date, and send secrets through a password manager, never by e-mail or
chat. OpenCTEM stores the secrets you enter in its consoles encrypted and does
not show them again.

## DNS name and certificate

Ask for one name for the platform and, for production, a second one for the
platform console. Browsers and sensors use the same platform name. The
certificate must cover both names and come with its full chain. With a public
name, the gateway can get certificates from Let's Encrypt itself, and you need
only the DNS records.

**Do not give:** a wildcard certificate and key that other systems use.

Steps: [TLS and the gateway](tls-and-gateway.md).

```text
Please create two DNS names that point to <SERVER ADDRESS>:
  <ctem.example.com> and <ctem-admin.example.com>
and a TLS certificate valid for both. We need the full chain and the private
key as PEM files. Browsers and sensors connect to port 443. The second name is
for administrators only and must not be reachable from the internet.
```

## Account to send mail (SMTP)

OpenCTEM sends its own mail: invitations, password links and notices. Ask for:

- **an account that can only send**, or a mail server that accepts the OpenCTEM
  server by its address;
- **the sender address**, for example `openctem@example.com`, which that account
  may use;
- **an open connection** from the OpenCTEM server to the mail server, usually
  **port 587** with STARTTLS. Mail never goes through the web proxy;
- **the CA certificate**, if the mail server's certificate is from your own
  authority.

**A Microsoft 365 mailbox with a password does not work.** Ask for an inbound
connector (port 25) or another mail server:
[Which mail servers work](../configuration/email.md#which-mail-servers-work).

A mail server on a private address must be
[allowed first](../configuration/email.md#relays-on-a-private-network).

**Do not give:** a mailbox that people use, the right to read mail, or relaying
for a whole network.

Steps: [Email](../configuration/email.md), or
[mail without an online provider](../configuration/mail-without-online-smtp.md).

```text
Please let our OpenCTEM server <SERVER ADDRESS> send mail to our staff.
 - Sender address: <openctem@example.com>
 - A send-only account for it, with no right to read mail. The mail server must
   offer the sign-in method AUTH PLAIN. If it does not, please accept our server
   by its address instead, without a user.
 - Network: from <SERVER ADDRESS> to the mail server, TCP port 587 with STARTTLS
   (port 25 for a Microsoft 365 connector)
Please send us: server name, port, user, password, and the CA certificate if the
server's certificate is from our own authority.
```

## Outbound network or proxy

The platform only calls out. Nothing on the internet has to call in, unless you
want changes from Jira Cloud or GitHub, or sensors outside your network. The
names depend on what you use: see
[Outbound](index.md#outbound-from-the-api). From v0.35.0 one HTTPS proxy can
carry all of it except e-mail; set it in the platform console under
[Outbound connections](../console/settings.md#outbound-connections).

**Do not give:** open internet access. If your proxy inspects TLS, OpenCTEM
needs the proxy's CA certificate, never its key.

No internet at all? See [Air-gapped](air-gapped.md).

```text
Please allow the server <SERVER ADDRESS> to open HTTPS (port 443) connections to:
  ghcr.io, pkg-containers.githubusercontent.com          (software images)
  github.com, release-assets.githubusercontent.com,
  objects.githubusercontent.com                          (vulnerability data)
  <only the services we connect: Jira, chat, sign-in, AI>
If this has to go through a proxy, please send its address, a user for it, and
the CA certificate if the proxy inspects TLS.
```

## Sign-in: Entra ID or another provider

OpenCTEM needs one application in your directory. It reads no users and no
groups from it.

| Way | What the identity team creates | Entra role that can do it |
|---|---|---|
| **SAML** | An enterprise application. No secret to keep | **Cloud Application Administrator** or **Application Administrator** |
| **OpenID Connect** | An app registration with a client secret | At least **Application Developer**. If the directory lets users register applications, any user can |

If your directory does not let people consent to an application, one of the two
administrator roles above also grants the consent for the OpenID Connect
application. Choose OpenID Connect when many people already have an OpenCTEM password: SAML
cannot be linked to such an account yet.

You also need one TXT record in the DNS of your e-mail domain.

**Do not give:** an Entra role to OpenCTEM or its administrators, or application
permissions in Microsoft Graph.

Steps: [Microsoft Entra ID](../identity/sso-entra-id.md),
[Okta and OpenID Connect](../identity/sso-oidc.md),
[SAML for any provider](../identity/sso-saml.md).

```text
Please create an enterprise application (SAML, non-gallery) named "OpenCTEM".
We will send you its Identifier and Reply URL.
 - Unique User Identifier: user.objectid, format Persistent
 - Keep the emailaddress claim (user.mail)
 - Assign the group <GROUP> that may sign in
Please send back the App Federation Metadata Url. It is not a secret.
Please also publish this TXT record for our e-mail domain: <RECORD WE SEND YOU>
OpenCTEM needs no role and no Microsoft Graph application permission.
```

## Jira

An ordinary Jira user that belongs to no person, with **Browse spaces** and
**Create work items** in one project. It needs more only when tickets follow the
finding.

**Do not give:** Administer Jira, Administer spaces, edit, delete or other
projects.

The rights one by one, the traps and the text to send:
[The Jira account for OpenCTEM](../user-guide/connect-jira.md#the-jira-account-for-openctem).

## Teams, Slack and Telegram

| Chat | Ask for | Good to know |
|---|---|---|
| **Teams** | The **e-mail address of the channel**. Add it as a recipient of an **Email** notification channel | See below |
| **Slack** | An **incoming webhook** for one channel, from a Slack app of your workspace | It can post to that channel only. An administrator may have to approve the app |
| **Telegram** | A bot from `@BotFather`, its token, and the chat ID | Add the bot to the group. In a channel, make it an administrator that may only post messages |

**Teams webhooks.** Microsoft switched off the old Office 365 connector webhooks
in May 2026. The new ones, made with the **Workflows** app, answer with code
202. OpenCTEM v0.35.0 takes only 200 as delivered, so a message can appear in
Teams while the channel shows an error, and it is then sent again. Use the
channel's e-mail address with this release.

**Do not give:** a bot or an app that can read messages, or a webhook to a
channel that people outside the team can read.

Steps: [Notification channels](../configuration/notifications.md).

```text
OpenCTEM will post security alerts to the channel <CHANNEL>. Please send:
 - Teams: the channel's e-mail address (More options > Get email address), and
   allow mail from <openctem@example.com> to it
 - Slack: an incoming webhook URL for this channel
 - Telegram: a bot token, with the bot added to the group, and the chat ID
OpenCTEM only posts. It does not need to read messages.
```

## GitLab and GitHub

There are two separate jobs. Ask only for the one you use.

| Job | GitLab | GitHub |
|---|---|---|
| **List repositories** ([Source control](../user-guide/10-settings-and-integrations.md#source-control)) | An access token with the scope `read_api`. A group access token with the **Reporter** role is best; a personal token is accepted | A fine-grained token with **Metadata** and **Contents**, read only. Add **Issues**, read and write, only if OpenCTEM opens GitHub issues |
| **Gate on merge and pull requests** ([Connect GitHub and GitLab](../scanning/ci-integration.md#connect-github-and-gitlab)) | A **group access token** with the scope `api` and the **Developer** role. A personal token and a project token are refused | The OpenCTEM **GitHub App**, installed by an owner of the organization. No token |

On GitLab.com, group access tokens need a paid plan. GitLab creates one only for
an **Owner** of the group. A CI job that only reports its results needs no token
at all: it signs in with the short-lived identity of the job.

**Do not give:** administrator scopes (`sudo`, `admin:org`), the Owner or
Maintainer role, or a person's token for the gate.

```text
Please create a group access token in GitLab for the group <GROUP>:
 - to list repositories: role Reporter, scope read_api
 - for the merge request gate: role Developer, scope api
   (a second token, only if we use the gate)
with an end date, and send it through the password manager.
OpenCTEM sets a commit status and writes one comment. It does not push code.
```

## Scanner accounts such as Tenable.sc

A Tenable.sc user of its own, with a role that only views vulnerability data and
only the repositories you choose. API key sign-in must be turned on in
Tenable.sc. If OpenCTEM may also start scans, add the right to create scans and
share only the policies it may use.

**Do not give:** the Administrator or Security Manager role, or repositories of
other teams. Whoever holds the key can read everything the user can see.

Steps: [Tenable.sc connector](../sensors/connector-tenable.md). For another
scanner, import its report files and ask for no account.

```text
Please create a Tenable.sc user "openctem" with a role that can only view
vulnerability data, limited to the repositories <LIST>. Please turn on API key
authentication, create the user's API keys, and send the access key and the
secret key through the password manager, with the address of Tenable.sc and the
CA certificate if it uses our own authority.
```

## Splunk

One **HTTP Event Collector** token that may write to one index. OpenCTEM only
sends events; it does not read from Splunk. Leave **indexer acknowledgment** off
for this token: OpenCTEM does not send the channel identifier it asks for.

**Do not give:** a Splunk user, or a token that may write to every index.

Steps: [Event forwarding](../user-guide/10-settings-and-integrations.md#event-forwarding).

```text
Please create an HTTP Event Collector token for OpenCTEM that may write only to
the index <INDEX>, with indexer acknowledgment off. Please send the collector
address (often port 8088) and the token, and allow HTTPS from <SERVER ADDRESS>.
```

## AI model connection

Optional, and off until you turn it on. You need the address, the name of a
model and a key from Anthropic, OpenAI, Google Gemini or a server that speaks
the OpenAI API, for example one in your own network.

Decide first which findings may be sent to it: see
[AI data masking](../user-guide/ai-data-masking.md).

**Do not give:** an administrator key of your AI account, or a key other systems
share.

Steps: [AI provider](../console/settings.md#ai-provider) for the whole
installation, [AI](../user-guide/10-settings-and-integrations.md#ai) for one
organization.

```text
Please give our OpenCTEM server access to an AI model: the address, the model
name, and an API key of its own that can only call models, with a monthly
spending limit. OpenCTEM sends the text of findings, with secrets masked. Please
confirm that the provider may process this data and does not train on it.
```

## Backup storage

A bucket on S3-compatible storage, or a folder on an SFTP server, away from the
OpenCTEM server. The key needs to list, read, write and delete in that one place
only. The backups are encrypted before they leave the server when you set it up
as described.

**Do not give:** a key for other buckets. Do not store the decryption key or the
recovery kit's passphrase next to the backups.

Steps: [Backup and restore](../operations/backup-restore.md).

```text
Please create a private bucket (or an SFTP folder) for the backups of OpenCTEM,
about <SIZE> GB, with an access key that can list, read, write and delete only
there. Public access must be off. If possible, keep deleted files for <DAYS>
days. Please send the address, the region and the key.
```

## Next

When the first four things are ready, [choose a deployment](index.md#choose-a-deployment)
and install. For production, follow the [go-live runbook](production-go-live.md).
