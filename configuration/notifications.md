---
title: Notification channels
parent: Configuration
nav_order: 3
---

# Notification channels
{: .no_toc }

See how it works: [Notification delivery](../how-it-works/remediation/notifications.md), [Outgoing webhooks](../how-it-works/remediation/outgoing-webhooks.md).

Notification channels send an organization's events (new findings, SLA
breaches, approvals, offline sensors and more) to Slack, Microsoft Teams,
Telegram, email, a Splunk event collector or any HTTPS endpoint. Channels are configured per organization
in the web console; the operator needs no environment variables for them beyond
a working [encryption key](environment-variables.md#encryption-keys).

Users also get in-app notifications in the console; those need no setup.

1. TOC
{:toc}

---

## Add a channel

1. In the console, open **Organization settings**, **Integrations**, **Notification channels**.
2. Add a channel, pick the provider, and fill in its settings (below).
3. Choose the **event types** and **severities** the channel receives, and its **detail level** (see [Detail levels](#detail-levels)).
4. Use **Send test** to check delivery (tests are limited to one every 30
   seconds per channel).

Managing channels needs the `integrations:manage` permission (organization
owners and administrators have it). Channel credentials (webhook URLs, bot
tokens, SMTP passwords) are stored encrypted with `APP_ENCRYPTION_KEY` and never
shown again; to change one, enter a new value.

| Provider | Settings | Message format |
|---|---|---|
| Slack | Incoming webhook URL | Slack blocks with a colour per severity. |
| Microsoft Teams | The URL of a Workflows webhook (from v0.35.1, see [Microsoft Teams](#microsoft-teams)) | Adaptive card. |
| Telegram | Bot token and chat ID (`-1001234567890` for a group, or `@channelname`) | Markdown with link buttons. |
| Email | SMTP relay, sender and recipients (see [Email](#email)) | HTML email. |
| Webhook | Any HTTPS URL | JSON (see [Webhook payload](#webhook-payload)). |

### Microsoft Teams

Microsoft switched off the old Office 365 connector webhooks
(`webhook.office.com`) in May 2026. Make the new kind with the **Workflows** app:

1. In Teams, open **Workflows** and search for the template **Send webhook alerts
   to a channel**. Take exactly this one: the templates "from specific people" and
   "from people in an org" expect a sign-in that OpenCTEM does not send.
2. Choose the team and the channel, and click **Save**.
3. Copy the webhook URL from the details page of the workflow.
4. In OpenCTEM, add a **Microsoft Teams** channel with this URL and use **Send
   test**. Look in Teams too: Teams only confirms that it received the message, not
   that it was posted.

- **The URL is a secret.** Anyone who has it can post to the channel.
- **The workflow belongs to the person who made it.** Add a co-owner, so that it
  keeps running when that person leaves.
- **Firewall or proxy:** allow HTTPS to the host in the URL. Microsoft lists
  `*.api.powerplatform.com` and `*.logic.azure.com`.

{: .note }
> Needs OpenCTEM v0.35.1 or later. Earlier releases show delivered messages as
> failed and send them again: use an **Email** channel to the
> [e-mail address of the Teams channel](https://support.microsoft.com/en-us/teams/teams-channels/send-an-email-to-a-channel-in-microsoft-teams)
> instead. We have not tried the webhook on a real Teams channel yet; if **Send
> test** fails, use the e-mail address too.

Microsoft's own steps:
[Send messages in Teams using incoming webhooks](https://support.microsoft.com/en-us/office/create-incoming-webhooks-with-workflows-for-microsoft-teams-8ae491c7-0394-4861-ba59-055e33f75498).

### Email

An Email channel has its own SMTP settings: host, port, user name and password,
sender address and name, recipients, an optional reply-to address, and the TLS
mode: implicit TLS (usually port 465) or STARTTLS (usually port 587). A
connected Email channel never carries account security email (verification,
password reset, two-factor notices): that always goes through the
[platform SMTP](email.md). It carries the organization's business mail
(invitation notices, member notices, scheduled reports) only when you tick
**Also send my organization's business mail through this server** and the
platform allows it.

### Detail levels

Each channel has a **detail level** that decides what leaves the platform (API field
`detail_level`):

| Content | Minimal | Standard | Full |
|---|---|---|---|
| Headline, severity, organization, the action link | yes | yes | yes |
| Asset name and type; what it is (title, CVE, exposure class), KEV, EPSS; why it matters; the next step | | yes | yes |
| Description (at most 600 characters) | | | yes |
| Secrets, evidence, requests and responses, credentials, owner e-mail, internal IDs | never | never | never |

New channels are **Standard**. Channels created before v0.21.0 became **Full** or **Minimal**;
switch them to **Standard** if that fits better. The level is applied before the
channel's message template, so a template can only use what the channel may send.

Every channel (Slack, Teams, Telegram, e-mail, webhook, Splunk HEC) builds its message from the
same card: the headline once, the severity once, the asset, what it is, why it matters, the next
step, the organization and one action button. Messages are written in the organization's default
language (English or Vietnamese).

**Message templates** use a closed set of variables: `title`, `severity`, `asset`, `asset_type`,
`what`, `why`, `next_step`, `organization`, `count`, `description`. A template with any other
variable is refused on save (400). The channel dialog previews a template live
(`POST /api/v1/integrations/notifications/preview`).

Templates saved by earlier versions may use `{severity_emoji}`, `{body}`, `{url}` or
`{timestamp}`. Messages still use such a template: `{body}` shows the description, and the other
three stay empty because the channel adds the severity marker, the link and the time itself. The
channel list says the template uses old variables; replace `{body}` with `{description}` and remove
the others before you save it again. A stored template that is still not valid (another unknown
variable, a misplaced brace, too long) is not used: messages use the default layout, and the
channel list and edit dialog say why until you fix it.

### Webhook payload

A webhook channel receives a `POST` with `Content-Type: application/json`,
`User-Agent: OpenCTEM-Notification/1.0`, an `Idempotency-Key` header for
de-duplicating retried deliveries, and the signature headers `webhook-id`,
`webhook-timestamp` and `webhook-signature`:

```json
{
  "event_type": "new_finding",
  "event_version": 1,
  "idempotency_key": "outbox-...",
  "occurred_at": "2026-10-08T07:29:58Z",
  "timestamp": "2026-10-08T07:30:00Z",
  "title": "...",
  "body": "...",
  "severity": "high",
  "url": "https://ctem.example.com/...",
  "fields": {"Asset": "..."},
  "source": "openctem.io"
}
```

Deliveries are signed with the channel's own secret once one is generated:
see [Verifying generic webhooks](../api/webhooks.md#verifying-generic-webhooks)
for the secret, its rotation and receiver code. Use HTTPS, and treat the content
as untrusted input (titles and bodies can carry text from scanned targets;
control characters are removed and lengths are capped before sending).

## When a destination changes

From v0.36.0, when someone adds a notification channel, webhook, event forwarding or ticketing
integration, or changes where it sends data, the organization's other active owners and
administrators get an in-app notice: who, which integration and the new host (never a full
address, token, chat id or recipient). Changes by one person within ten minutes are one notice. A
name, severity or template change sends nothing. There is nothing to set up.

## Events

A channel receives only the events of the types it is subscribed to, and, for
finding events, only the severities it selects. The list offered in the console
depends on the modules enabled for the organization.

| Event | Category |
|---|---|
| `new_finding`, `finding_fixed`, `finding_reopened`, `finding_priority_escalated`, `finding_assigned` | Findings |
| `finding_held_critical` | Findings (a critical finding is held until it is checked) |
| `emerging_threat`, `emerging_threat_digest` | Findings (a newly urgent vulnerability affects your assets: at most five messages an hour, and one daily summary) |
| `sla_warning`, `sla_breach` | Findings (SLA) |
| `approval_requested`, `approval_approved`, `approval_rejected` | Approvals of finding status changes |
| `scoring_change_applied` | Findings (one summary when scoring or SLA settings changed open findings) |
| `new_exposure` | Exposures |
| `attack_surface_digest` | Exposures (weekly summary of external attack surface changes) |
| `new_asset` | Assets |
| `coverage_gap` | Assets (a capability an asset type needs is missing or failing) |
| `remediation_suggestions_digest` | Remediation (daily summary of suggestions to review) |
| `sensor.offline` | Sensors (not enabled by default) |
| `scan.schedule_missed` | Scans (a scheduled run was skipped because the platform was unavailable) |
| `ci.schedule_missed`, `ci.coverage_regression`, `ci.gate_failing` (not enabled by default), `ci.gate_reopened`, `ci.runner_outdated`, `ci.break_glass`, `ci.token_refusals`, `ci.new_repository_group`, `ci.ungated_merge` | CI scanning |
| `workflow_notification` | Automations that send a notification without a specific channel |

**Similar alerts are grouped.** Alerts of the same kind about findings that arrive close together go
out as one message with the count and a link to the list (**Group similar alerts**, on by default,
with a wait of 2 minutes that you can set from 1 to 60). With **Send urgent alerts at once** (on by
default) a critical or known exploited finding does not wait, up to 5 per wait. Every alert is still
kept in the history.

Events about assets that only private bug-bounty
programs list go only to the channels attached to those programs.

## Changes of destination

From v0.36.0 the organization's other active owners and administrators get an in-app notice when a
notification channel, webhook, event-forwarding (Splunk HEC) or ticketing integration is added or
starts to send somewhere else. It says who changed it, which integration and the new host. It
never shows a full address, path, token or recipient. Several changes by one person within ten
minutes make one notice. Changing a name, severity or template sends nothing.

## Delivery

Events are written to an outbox in the same database transaction as the change
that caused them, then delivered by a background worker every few seconds. Each
channel is retried on its own (after 1 min, 5 min, 30 min, 2 h, 6 h, 12 h and
24 h), so one failing channel does not affect the others, and a channel that got
the event is not sent it again. A delivery can be sent again from its history
(`POST /api/v1/integrations/{id}/deliveries/{delivery_id}/redeliver`). **Organization settings**, **Integrations**, **Notification channels** shows the
queue (**Queue**) and each channel's delivery history (**View events**), with the
result per channel.

## Network requirements

The API sends notifications itself (from v0.35.0 through the proxy of
[Outbound connections](../console/settings.md#outbound-connections), if one is set; e-mail never uses
it), so it needs outbound HTTPS to
`hooks.slack.com`, your Teams webhook host, `api.telegram.org`, your webhook
receivers and SMTP to your relay. URLs and SMTP hosts that resolve to private
addresses are refused unless the operator lists their private range in
`OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS` (for example `10.20.0.0/16`); loopback,
link-local and cloud metadata addresses are always refused. See
[Environment variables](environment-variables.md#integrations).

## Operator alerts

Notification channels are for an organization's data. Alerts about the
platform itself reach the platform administrators by e-mail and through an optional HTTPS
webhook set in the platform console (**Settings > Alerts**): low disk, stale backups, expiring
certificates, setting changes and sign-up bursts. Prometheus alerts (API down, error bursts,
stuck queues) come from the monitoring stack's Alertmanager. See
[Monitoring](../operations/monitoring.md).
