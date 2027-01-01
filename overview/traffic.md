---
title: How traffic flows
parent: Overview
nav_order: 1.2
description: Which side opens each connection between the platform, the sensors, the proxies and your internal networks, and what to allow in the firewall.
---

# How traffic flows
{: .no_toc }

Which side opens each connection, which way it goes, and what to allow in the
firewall.

1. TOC
{:toc}

---

## The picture

The example has two organizations on one platform. An arrow starts at the side
that opens the connection.

<picture>
  <source media="(max-width: 600px)" srcset="{{ site.baseurl }}/assets/images/overview/network-paths-narrow.svg">
  <img src="{{ site.baseurl }}/assets/images/overview/network-paths.svg" width="800" alt="Two organizations share one platform. The platform calls internet services, through your proxy if you set one. Its way into private networks is closed by default and, once opened, open for every organization. The sensors of each organization sit in its network and call the platform. Sensor A scans internal hosts directly and reaches its public website through a proxy that leads out to the internet. Organization B has two sensors: B1 uses a proxy out to the internet for its public website, B2 uses a proxy into the network for a closed segment.">
</picture>

- **The platform's own calls** (code hosts, Jira, chat, AI, sign-in providers,
  feeds) go out directly, or through your proxy when you set one under
  [Outbound connections](../console/settings.md#outbound-connections). An address
  on a private range is not sent to that proxy: the platform connects to it
  directly, and only when its range is open. E-mail never uses the proxy.
- **Scans** are run by sensors. A sensor calls the platform; the platform never
  connects to a sensor or to a sensor's proxy.
- **Private networks** are closed to the platform until an administrator opens a
  range under [Private networks](../console/settings.md#private-networks) (or
  sets `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS` on the server). Some addresses, for
  example loopback and cloud metadata, can never be opened.

## What to open in the firewall

| Who calls | To where | Which way | Allow |
|---|---|---|---|
| Browsers, API clients | The platform | Into the platform | TCP 443 |
| Platform administrators | The platform console | Into the platform | TCP 8443 in port mode, from administrators' networks only ([Ports](../install/index.md#inbound)) |
| A sensor | The platform | Out of the sensor's network, into the platform | TCP 443. No inbound port on the sensor side |
| A sensor | Scanner content and lookup services | Out of the sensor's network | The hosts in [Network requirements](../sensors/network.md), mostly TCP 443 |
| A sensor | Its targets and DNS resolvers | Inside your network, or out to the internet | DNS, and the ports you scan |
| A sensor | Its scan proxy, when it uses a pool | From the sensor to the proxy | The proxy's port |
| The scan proxy | The targets | From the proxy onwards | The ports you scan. An HTTP proxy must allow `CONNECT` to them |
| The platform | Internet services | Out of the platform | TCP 443, and any other port a service you configure uses ([Outbound](../install/index.md#outbound-from-the-api)) |
| The platform, with an outbound proxy | Your proxy, then the services | Out of the platform | The proxy's port from the platform; the same destinations from the proxy |
| The platform | A service on an opened private range (for example a self-managed GitLab) | From the platform into that network, direct | The service's port from the platform host |
| The platform | Your mail server | Direct, never through the proxy | The port of your [SMTP server](../configuration/email.md), for example TCP 587 |

A host that reaches the platform only through a proxy sets
`SENSOR_CONTROL_PROXY` or `HTTPS_PROXY` on the sensor
([Sensor proxies](../sensors/network.md#proxies)). That is a different setting
from the proxy pool for scans.

## Several organizations on one platform

{: .important }
A private range you open is open for **every** organization on the platform:
their webhooks, integrations and CI connections can reach it. If the
organizations do not trust each other, do not open a range. Each organization
instead places its own sensor in its own network. The sensor calls out to the
platform, and that organization's scans run on it.

A sensor runs scans; it does not carry the platform's integration calls. An
integration with an internal service, such as a self-managed Jira, is a call from
the platform and needs the platform to reach that service. Private targets also
need the consent of the sensor's host and a scan zone
([What targets need](../sensors/network.md#what-targets-need)).

## Proxies for scans

Each sensor uses at most one [proxy pool](../sensors/proxies.md): the one chosen
for it, or else the organization default. A pool
[leads one way](../sensors/proxies.md#where-a-pool-leads):

| The pool leads | Carries | Internal targets |
|---|---|---|
| **Out to the internet** | Public addresses only | The sensor scans them itself, without the proxy |
| **Into your network** | Every address, internal ones too | Through the proxy |

The organization default pool carries public targets only. When a network needs a
proxy **both** ways (one proxy to go out to the internet and another to get into
a segment), use **two sensors**, each with its own pool: B1 and B2 in the
picture.
