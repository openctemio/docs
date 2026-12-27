---
title: Home
nav_order: 1
permalink: /
---

# OpenCTEM documentation

OpenCTEM is an open-source platform for Continuous Threat Exposure Management (CTEM).
It keeps an inventory of what an organization exposes, finds and correlates the weaknesses
in it, ranks them by real risk, confirms them, and drives them to remediation. It runs the
five CTEM stages as one loop: **scoping**, **discovery**, **prioritization**, **validation**
and **mobilization**.

| [Scoping](user-guide/03-scoping.md) | [Discovery](user-guide/04-discovery.md) | [Prioritization](user-guide/06-prioritization.md) | [Validation](user-guide/07-validation.md) | [Mobilization](user-guide/08-mobilization.md) |
|---|---|---|---|---|
| ![A frame closes around the four squares that belong to you]({{ site.baseurl }}/assets/images/scenes/scoping.svg) | ![A line sweeps over a field of squares; two new ones appear in teal]({{ site.baseurl }}/assets/images/scenes/discovery.svg) | ![Four bars change order until the longest stands on top]({{ site.baseurl }}/assets/images/scenes/prioritization.svg) | ![Three squares are checked: one is confirmed with a tick, two fade]({{ site.baseurl }}/assets/images/scenes/validation.svg) | ![Three squares cross a line one by one and get a tick]({{ site.baseurl }}/assets/images/scenes/mobilization.svg) |
| What matters, what may be tested | What we have, what is wrong | What to fix first | Is it real, is the fix real | Who fixes it, by when |

OpenCTEM is self-hosted and multi-tenant: one installation serves many organizations, each
isolated from the others. Scanning runs in **sensors** that you place where the targets are
reachable; sensors connect out to the platform, so nothing has to reach into your networks.

## Start by role

| Role | Start with |
|---|---|
| **Operator**: install, run and upgrade the platform, place sensors | [Operator guide](start/operator.md) |
| **Security analyst**: find, rank, prove and close exposures | [Security analyst guide](start/analyst.md) |
| **Developer or system owner**: fix the findings you were given | [Fixing findings](start/fixer.md) |
| **Organization administrator**: sign-in, roles, scope and integrations | [Organization administrator guide](start/admin.md) |
| **Developer**: API, CI gates, custom tools, contributing | [Developer guide](start/developer.md) |

Each role page sorts its links into tutorials, how-to guides, reference and concepts
([kinds of page](start/index.md#kinds-of-page)).

## Start by task

| If you want to | Read |
|---|---|
| Try it in about an hour | [Quickstart](quickstart.md): install, first administrator, pair a sensor, first scan, findings, remediation |
| Understand what OpenCTEM does and how it is built | [Overview](overview/) and [Architecture](overview/architecture.md) |
| See what it connects to | [Works with](overview/works-with.md): scanners, CI systems, trackers, chat, sign-in, AI |
| Install it | [Install](install/): Docker Compose, the all-in-one image, Kubernetes with Helm, the Ansible kit or release binaries; [air-gapped](airgap/) sites too |
| Configure it | [Configuration](configuration/) and the [environment variables reference](configuration/environment-variables.md) |
| Run it in production | [Operations](operations/): upgrades, backups, monitoring, troubleshooting |
| Administer the installation | [Platform console](console/): organizations, users, approvals, settings, health |
| Understand its security model or report a vulnerability | [Security](security/) |
| Connect your identity provider | [Identity and access](identity/) |
| Scan your environment | [Sensors](sensors/) and [Scanning](scanning/) |
| Use the console day to day | [User guide](user-guide/) |
| Run the CTEM workflow in Jira | [CTEM in Jira](jira/) |
| Run and report penetration tests | [Pentest](pentest/) |
| See how a part works inside | [How it works](how-it-works/) |
| Automate it or integrate with it | [API](api/) |
| Contribute or write a tool | [Developers](developers/) |

## Components

| Component | Repository | Image |
|---|---|---|
| API server, web console, platform console and gateway | [openctemio/openctem](https://github.com/openctemio/openctem) | `ghcr.io/openctemio/{{ site.data.versions.server_image }}`, `ghcr.io/openctemio/openctem-web`, `ghcr.io/openctemio/openctem-console`, `ghcr.io/openctemio/openctem-gateway`, `ghcr.io/openctemio/openctem` (all-in-one) |
| Tenable.sc connector | [openctemio/connector-tenable](https://github.com/openctemio/connector-tenable) | `ghcr.io/openctemio/connector-tenable` |
| Sensor | [openctemio/sensor](https://github.com/openctemio/sensor) | `ghcr.io/openctemio/sensor` |
| CI integration | [openctemio/ci](https://github.com/openctemio/ci) | |
| Go SDK and tool contract | [openctemio/sdk-go](https://github.com/openctemio/sdk-go) | |
| CTEM Interchange Schema (CTIS) | [openctemio/ctis](https://github.com/openctemio/ctis) | |
| Platform-sensor contracts (capabilities, tool settings) | [openctemio/contract](https://github.com/openctemio/contract) | |
| Helm charts | [openctemio/helm-charts](https://github.com/openctemio/helm-charts) | |

## Releases and license

Each release is described in the
[changelog](https://github.com/openctemio/openctem/blob/develop/server/CHANGELOG.md); see
[Versioning and releases](operations/versioning.md) for the release policy. OpenCTEM is
free software: the platform, sensor and CI integration are licensed under the GNU GPL v3.0,
the Go SDK, the CTIS schema and the Helm charts under the Apache License 2.0 (see [Legal](legal/)).

To report a security vulnerability, email **<!--email_off-->[security@openctem.io](mailto:security@openctem.io)<!--/email_off-->** and see the
[vulnerability disclosure policy](security/vulnerability-disclosure.md). For anything
else, write to <!--email_off-->[info@openctem.io](mailto:info@openctem.io)<!--/email_off--> or open an issue in the relevant repository.
