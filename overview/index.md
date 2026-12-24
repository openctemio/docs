---
title: Overview
nav_order: 3
has_children: true
permalink: /overview/
redirect_from:
  - /overview/editions/
---

# What is OpenCTEM

OpenCTEM is an open-source, self-hosted platform for **Continuous Threat
Exposure Management (CTEM)**: it keeps an inventory of what your organization
exposes, finds the weaknesses in it, ranks them by real risk, checks which ones
can actually be exploited, and drives their remediation, as a repeating cycle.
It is multi-tenant: one installation serves several organizations, each isolated
from the others. The platform code is under the GPL-3.0 licence (the Go SDK under the Apache License 2.0) at
[github.com/openctemio](https://github.com/openctemio).

![The CTEM dashboard: the key figures, the five stages of the CTEM loop with their state, what to fix next, and new against fixed findings]({{ site.baseurl }}/assets/images/overview/dashboard.png)
*Figure: The dashboard: the key figures, where each CTEM stage stands, and what to fix next.*

## The problem

Most security teams already have scanners. What they lack is the loop around
them:

- **Nobody knows the whole attack surface.** Subdomains, cloud services,
  repositories and forgotten hosts appear faster than any spreadsheet tracks
  them, and each tool sees only part of it.
- **Findings pile up without an order.** Thousands of results from many tools,
  many of them duplicates, with a severity that says nothing about whether the
  issue is reachable, exploited in the wild or on a system that matters.
- **Fixes are not proven.** A ticket is closed, but nobody checks that the
  weakness is gone, or notices when it comes back.
- **Scanning is risky to run.** Who authorized this target? Which network may
  this scanner reach? Who can see the results?

OpenCTEM answers these with one inventory, one prioritization model, one
authorization gate for every probe, and one workflow from discovery to a
verified fix.

## Who it is for

- **Security teams** running a vulnerability or exposure management programme
  across infrastructure, applications, code and cloud.
- **Asset owners and developers** who need to see and fix the findings on their
  own systems, without seeing everything else.
- **Service providers and platform teams** operating one installation for
  several organizations, each with its own users, SSO and data.

## How it works, in five minutes

```mermaid
flowchart LR
    S["<b>1. Scoping</b><br/>Cycles<br/>Business context<br/>Scope and domain proof<br/>Threat model"]
    D["<b>2. Discovery</b><br/>Scans and sensors<br/>CI/CD<br/>Attack surface<br/>Assets, exposures,<br/>credential leaks, components<br/>Findings"]
    P["<b>3. Prioritization</b><br/>Priority classes and rules<br/>Exposure chains, attack paths<br/>Threat intel (EPSS, KEV)<br/>Business impact<br/>Compensating controls"]
    V["<b>4. Validation</b><br/>Re-verify and retest<br/>Pentest campaigns<br/>Attack simulation<br/>Control testing<br/>ATT&CK coverage"]
    M["<b>5. Mobilization</b><br/>Remediation tasks and campaigns<br/>Tickets (Jira, GitHub)<br/>SLA compliance<br/>Exceptions<br/>Automations"]
    S --> D --> P --> V --> M
    M -->|"next cycle:<br/>refine scope"| S
```

The boxes are the stages of the CTEM loop with the console areas that serve
each one; the left sidebar of the console follows the same order.

1. **Decide what matters and what you may test.** Under **Scoping** you open a
   CTEM cycle, mark crown jewels and business services, and write the scope:
   which domains and address ranges may be probed and what is excluded (under
   Strict scan approval also how deep each entry may be probed). Domains can be
   proven with a DNS record.
2. **Find what you have and what is wrong with it.** You install
   [sensors](../sensors/index.md) in the networks to scan; they connect out to
   the platform, pull scan tasks, run open-source scanners (nuclei, subfinder,
   httpx, naabu and others) and send results back. CI pipelines, file imports,
   connectors and the platform's own Certificate Transparency and DNS checks
   feed the same inventory. Everything is merged into one set of **assets** and
   de-duplicated **findings**.
3. **Rank by real risk.** Each finding gets a priority that explains itself:
   severity, EPSS, CISA KEV, how critical the asset is, whether it is reachable
   from the internet, and your own priority rules.
4. **Prove it.** Sensors re-check findings with safe probes, retests confirm
   fixes, and pentest campaigns record manual results with evidence.
5. **Get it fixed.** Findings are assigned to owners, grouped into remediation
   campaigns, synchronised with Jira or GitHub issues, tracked against SLAs and
   automated with event rules. A finding closes on evidence (a passing retest,
   or a scan that covered the asset and no longer sees it) or by a person who
   may verify findings, and a finding that comes back is reopened as a
   regression.

Then the next cycle starts, with what the last one taught you.

| Stage | Question | What OpenCTEM provides |
|---|---|---|
| Scoping | What matters, and what are we allowed to test? | CTEM cycles with objectives, business units and services, crown jewels, attacker profiles, and a scope of targets and exclusions with domain verification and operator guardrails. |
| Discovery | What do we have, and what is wrong with it? | An asset inventory fed by scans, imports and integrations; external attack surface discovery (Certificate Transparency, DNS checks); scans run by sensors in your networks; CI scanning; findings from many tools, de-duplicated. |
| Prioritization | What should we fix first? | A transparent priority built from severity, EPSS, CISA KEV, asset criticality, reachability and exposure, with priority rules, attack paths and AI-assisted triage (optional, your own model provider). |
| Validation | Is it really exploitable, and is the fix real? | Re-verification of findings by sensors with safe checks, continuous retest of fixed findings, pentest campaigns, and recorded evidence. |
| Mobilization | Who fixes it, by when? | Assignment rules, SLAs, remediation campaigns, Jira and GitHub ticket sync, notifications, reports. |

## How it is delivered

- **The platform**: an API (Go), a web console (Next.js) for the organizations,
  a platform console (Next.js) for the operators and a gateway, with PostgreSQL
  and Redis. Install it with Docker Compose, as one all-in-one
  container, or on Kubernetes with Helm. See [Install](../install/index.md) and
  [Architecture](architecture.md).
- **Sensors**: small programs you run where the targets are (a data centre, a
  cloud VPC, a lab network). They connect out to the platform (HTTPS, or gRPC
  with mutual TLS on the same port), pick up scan tasks, run the scanners and
  report results. See
  [Sensors](../sensors/index.md).
- **CI scanning**: `openctem-ci` runs code scans in your CI pipelines and
  reports with the job's OIDC identity, without a stored key. See
  [CI integration](../scanning/ci-integration.md).
- **AI, if you want it**: connect your own AI agents over MCP, with the rights of
  the person who connects them; or turn on the built-in AI agents, which use a
  language model you choose, a provider or your own. They suggest, people
  decide. See [AI in the platform](architecture.md#ai-in-the-platform).
- **Open formats**: results arrive as CTIS (the CTEM Interchange Schema, which also
  carries SBOM dependencies) or in one of 26 file formats, such as SARIF, Nessus
  and CycloneDX ([Works with](works-with.md)). A REST
  API and an MCP server expose the data. See [API](../api/index.md).

## Shipped and planned

These pages describe what ships in the current release ({{ site.data.versions.platform }}). Work that is designed but not shipped is marked
**Planned** where it is mentioned.

| Shipped | Planned |
|---|---|
| The five CTEM stages in the console, multi-tenant with per-organization SSO (OpenID Connect, Entra ID, Google, SAML 2.0) and SCIM | Running more than one API instance for high availability (today one API instance; see [Scaling](../operations/scaling.md)) |
| A platform console on its own site and port (or host name) for the operators of the installation, apart from the organizations' web console | An endpoint sensor that reports about its own host |
| Sign-up policy set by the operator (`SIGNUP_MODE`: `disabled`, `domain` or `open`), onboarding by invitation, verified domain or access request, and per-organization limits | |
| Scanner sensors with pairing, grants, scan zones and scan windows, over sensor protocol v3 (gRPC with mutual TLS on the gateway's port by ALPN, or on a dedicated port; HTTPS fallback) or v2 | |
| Collector sensors (platform and SDK runtime) | [Shared sensors](../sensors/shared-sensors.md) that scan for every organization |
| Your own AI agents (MCP clients) that connect with OAuth, as the person who approves them, under an organization policy | |
| [Built-in AI agents](ai-agents.md) for triage, with the language model you choose, named owners and people who approve | Running them in a worker next to your own model |
| Scan workflows with the capabilities listed in [Scan workflows](../scanning/scan-workflows.md#capabilities) | Further capabilities such as `check.tls`, `cloud.posture` |
| Organization isolation enforced by the application on every query | PostgreSQL row-level security as a second layer (policies exist, not enabled; see [Architecture](architecture.md#tenancy-and-isolation)) |
| Sensors reach targets directly or through the organization's [proxy pools](../sensors/proxies.md); the platform's own requests can go through an [outbound proxy](../console/settings.md#outbound-connections) | Proxy settings per scan zone |
| Known false positives that hold across scanner engines, a second person for decisions where the organization asks for one, and data-flow traces on SAST findings | |
| Static analysis with opengrep and the signed OpenCTEM rules pack, on sensors and in CI | |
| Content packs delivered to sensors by digest, with file-level deltas | Built-in scanners that run the packs the platform delivers (today [sensors fetch that content themselves](../sensors/content-delivery.md#what-a-sensor-scans-with-today)) |
| Content catalog: signed content packages installed, pinned and rolled back from offline bundles (**Organization settings > Tools and sensors > Content catalog**) | Delivering installed catalog packages to sensors |
| Automatic coverage: a coverage policy per asset type and a ledger of when each asset was last checked for each kind of test, with gap alerts | |

The design documents (RFCs) and the roadmap live in the
[openctem repository](https://github.com/openctemio/openctem/tree/develop/server/docs).

## Read next

- [Quickstart](../quickstart.md): install, pair a sensor and run a first scan
  in about 15 minutes.
- [Works with](works-with.md): scanners, CI systems, trackers, chat, sign-in, AI
  and ways to install.
- [Architecture](architecture.md): the components and how data flows.
- [Concepts](concepts.md): organizations, scope, assets, findings, scans and
  sensors.
- [Data model](data-model.md): the main records and how they relate.
- [Glossary](glossary.md).
