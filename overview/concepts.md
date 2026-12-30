---
title: Concepts
parent: Overview
nav_order: 2
---

# Concepts
{: .no_toc }

The main objects in OpenCTEM and how they relate. Short definitions are in the
[Glossary](glossary.md); the tables behind these objects are in the
[Data model](data-model.md).

1. TOC
{:toc}

---

## The model at a glance

```mermaid
flowchart LR
    ORG[Organization] --> USR[Members, roles, groups]
    ORG --> SCP[Scope]
    ORG --> AS[Assets]
    ORG --> SEN[Sensors and scan zones]
    ORG --> SC[Scans]
    SC -->|uses| WF[Scan workflow]
    SC -->|each execution| RUN[Scan run]
    RUN --> STEP[Steps]
    STEP --> TASK[Tasks]
    TASK -->|claimed by| SEN
    SEN -->|results| F[Findings]
    F -->|on| AS
    SCP -->|allows| SC
    F --> REM[Remediation: SLA, campaigns, tickets]
```

## Installation, organizations and people

- An **installation** is one deployment of the platform. It is run by
  **platform administrators**, who use the platform console (a separate site
  of its own) to create organizations, set the installation's policies and
  manage shared sensors. The console gives them no access to organization data. An
  administrator's account may also be a member of organizations, where it has only its
  organization role.
- An **organization** (a *tenant* in engineering documents) is the unit of
  isolation. Everything below belongs to exactly one organization.
- **Members** belong to one or more organizations. Their **role** (owner, admin,
  member, viewer, Remediation lead, Remediator, or a custom role) decides what they can do. **Teams**
  decide which assets, and so which findings, a member can see. Owners and
  admins see everything in their organization.
- People get an account from an invitation, from a platform administrator, from
  their organization's SSO or SCIM or, when the operator allows it
  (`SIGNUP_MODE`), by signing up. They sign in with a password and optional
  two-factor authentication (required by default for the owners and
  administrators of a new organization), or through the organization's SSO
  (OpenID Connect, Microsoft Entra ID, SAML). See
  [Identity and access](../identity/index.md).

```mermaid
flowchart TB
    subgraph inst["Installation"]
        PA["Platform administrators<br/>(platform console, no organization)"]
        PS["Shared sensors<br/>(shared capacity)"]
        subgraph o1["Organization A"]
            M1["Members, roles, groups"] --- D1["Assets, findings, scans,<br/>sensors, integrations, audit log"]
        end
        subgraph o2["Organization B"]
            M2["Members, roles, groups"] --- D2["Assets, findings, scans,<br/>sensors, integrations, audit log"]
        end
    end
    PA -->|"creates, configures SSO,<br/>runs"| o1
    PA --> o2
    PA --> PS
    U["One account"] -->|"membership"| M1
    U -->|"membership"| M2
```

One account can be a member of several organizations, with a different role in
each, and works in one organization at a time. Nothing crosses from one
organization to another; platform administrators manage organizations but
cannot read their data.

## Scope

The **scope** says what an organization may test: **targets** (domains, IP
ranges, repositories) and **exclusions**. Every scan is checked against it when it
is triggered. Domains can be **verified** (DNS proof of control); the operator
decides when active scanning requires a verified domain and which names and
ranges no organization may target at all. How much human approval scope changes
and scans need is the organization's **scan approval** mode: Off (the default),
On (approval rules decide) or Strict (two approvers, and deepest-probe ceilings
per scope entry). See
[Scope and authorization to scan](../scanning/scope.md).

```mermaid
flowchart LR
    E["Scope entries<br/>(targets)"] --> G{"Scope gate"}
    X["Exclusions<br/>(always win)"] --> G
    VD["Verified domains<br/>(proof, not permission)"] --> G
    GR["Operator guardrails<br/>(deny list, size limits)"] --> G
    G -->|"allowed"| S["Sensor may probe"]
    G -->|"refused, with a reason"| N["Not probed"]
```

## Assets

An **asset** is anything you own that can be attacked: a domain, an IP address,
a host, a service, a web endpoint, a certificate, a code repository, a cloud
account, a container image, an identity. Assets are typed (type, sub-type,
class), carry a **criticality**, an **owner**, labels, and relationships to other
assets. They arrive from scans, imports, integrations and discovery jobs, and
the same thing reported by different sources is merged into one asset.

**Asset groups** organise assets; **crown jewels** and **business services**
mark what matters most and raise the priority of findings on them.

## Findings and exposures

A **finding** is one weakness on one asset: a vulnerability, a misconfiguration,
an exposed secret, a weak dependency. Findings from different tools and scans
are de-duplicated by fingerprint, so a rescan updates a finding instead of
creating a new one. When different techniques report the same issue (the same CVE
on one asset from a version match, a template check, a network scanner import and a
package inventory, or the same check on a page over http and https), the findings
are linked as one issue instead of merged, and the dashboard counts it once. Each finding has a severity, a **priority** that explains how
it was computed (EPSS, CISA KEV, asset criticality, reachability and exposure,
priority rules), and a status that moves through a lifecycle: `new`,
`confirmed`, `in_progress`, `fix_applied`, `resolved`, `false_positive`,
`accepted` or `duplicate`. Whether a scanner still reports a finding and whether
a re-check still reproduces it are separate fields, not statuses. The full state
diagram, including regression reopen, is in
[Exposures and findings](../user-guide/05-exposures-and-findings.md#status-workflow).

A decision such as false positive or accepted risk stays with the finding
when it is reported again, also by another scanner engine. On a finding
one person decides by default; an organization can ask for a second person per
level under **Organization settings > Organization > Approval rules**. The same levels cover high and
critical exposure events. Repository ignore comments become requests for the
security team. See
[Known false positives](../user-guide/known-false-positives.md). A SAST
finding can carry its **data-flow trace**, the path from untrusted input to
the vulnerable call ([Data-flow traces](../scanning/data-flow-traces.md)).

An **exposure event** records an attack-surface change that is not a
vulnerability: an open port, a public bucket, an expiring certificate, a leaked
credential.

```mermaid
flowchart LR
    A["Asset<br/>host, domain, service,<br/>repository, image..."]
    A -->|"has"| F["Findings<br/>one weakness each:<br/>CVE, misconfiguration,<br/>secret, code issue"]
    A -->|"has"| E["Exposure events<br/>attack-surface changes:<br/>open port, new subdomain,<br/>expiring certificate"]
    A -->|"contains"| C["Components<br/>packages and versions<br/>(SBOM)"]
    C -.->|"vulnerable version<br/>raises"| F
    A <-->|"relationships"| A2["Other assets"]
```

**Exposure** in the wider sense (as in *exposure management*) is everything an
attacker could use: the findings and exposure events on your assets, ranked by
priority.

## Sensors

A **sensor** is software you run where the targets are. It connects out to the
platform with its own key, sends heartbeats, claims tasks it has the tools for,
runs the scanners, and reports results. A sensor's **role** says what it does:
**scanner** (assesses other hosts it can reach), **collector** (pushes data from
systems inside your network) or, planned, **AI worker** (runs AI agents) and
**endpoint** (reports about the host it runs on).

```mermaid
flowchart LR
    P["Platform<br/>(through its gateway)"]
    SC["Scanner sensor"] -->|"claims scan tasks,<br/>reports results"| P
    SC -->|"probes"| T["Hosts and services<br/>it can reach"]
    CO["Collector sensor"] -->|"pushes inventory<br/>on its own schedule"| P
    CO -->|"reads"| SYS["Systems inside<br/>your network"]
    AG["Endpoint sensor (planned)"] -.->|"reports about<br/>its own host"| P
```

Every arrow starts at the sensor: sensors only connect out.

- **Organization sensors** belong to one organization.
- **Shared sensors** are capacity the operator runs for every organization, for
  public targets; organizations use them through scans without seeing them, and
  an owner can opt the organization out. Shared scanning is
  [not available yet](../sensors/shared-sensors.md).
- A **scan zone** is a set of address ranges plus the sensors that can reach
  them. Network scans are routed to the narrowest zone that holds the target, and
  the zone's sensors share the work.

See [Sensors](../sensors/index.md).

## Scans

| Object | What it is |
|---|---|
| **Scan workflow** | A reusable graph of steps: which tools run, in which order, on what. |
| **Scan** | A configuration: targets, the scan workflow, the schedule. |
| **Scan run** | One execution of a scan. |
| **Step** | One step of a scan run (one tool on the run's targets). |
| **Task** | One unit of sensor work within a step, for a chunk of targets. Sensors claim tasks. A task holds its hosts while it scans them, and only its unfinished targets run again when it stops part-way. |

```mermaid
flowchart TB
    WF["Scan workflow"] -->|"saved as an immutable<br/>version at each run"| WV["Workflow version"]
    SC["Scan<br/>targets, schedule"] -->|"uses"| WF
    SC -->|"each trigger"| RUN["Scan run"]
    RUN -->|"executes"| WV
    RUN --> ST1["Step: discover subdomains"]
    RUN --> ST2["Step: probe HTTP"]
    ST1 --> T1["Task: chunk 1"]
    ST1 --> T2["Task: chunk 2"]
    ST2 --> T3["Task: chunk 1"]
    ST1 -.->|"outputs feed"| ST2
```

A scan run starts only by triggering a scan (by hand, on its schedule, from a
quick scan, an automation or a retry), so every run passes the same checks:
scope, scan windows, available sensors and tools. Retests and validation
create runs of their own kinds. See [Scanning](../scanning/index.md) and
[Why a task waits](../scanning/why-waiting.md).

**CI pipelines** scan code in your own CI system and report each **CI run** to
the platform, which can fail the pipeline on a policy gate.

## Turning findings into fixes

- **Automations** are event rules: *when* something happens (a finding is
  created, a status changes, a scan completes), *if* conditions hold, *then* act
  (assign, notify, open a ticket).
- **SLAs** set a remediation deadline per priority or severity and warn before
  it is missed.
- **Remediation campaigns** group findings with an owner and a deadline and
  track progress; **tickets** link findings to Jira or GitHub issues and keep
  the two in step.
- **Validation and retest** ask a sensor to re-check a finding safely, before
  triage or after a fix, and record the evidence.
- **CTEM cycles** frame a period of work with objectives, scope and attacker
  profiles, and measure it.

## Integrations and access for tools

- **Integrations** are external systems the platform calls: code hosts (GitHub,
  GitLab, Bitbucket, Azure DevOps), ticketing (Jira, GitHub Issues), notification channels, Splunk event forwarding, scanners with an API,
  identity providers.
- **API keys** (`oct_...`) let scripts read an organization's data through the
  REST API and the MCP server. An
  [import-only key](../api/authentication.md#import-only-keys) of a service account
  sends scan reports and does nothing else. **AI assistants** (MCP clients) normally connect
  with a sign-in flow instead, as the person who approves them, within an
  organization policy (**Organization settings > AI > Outside AI apps (MCP)**). See
  [API](../api/index.md) and [Connect an AI assistant](../user-guide/12-connect-an-ai-assistant.md).
