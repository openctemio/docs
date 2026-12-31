---
title: Scan workflows
parent: Scanning
nav_order: 2
---

# Scan workflows

A **scan workflow** is a graph of steps. Each step runs one **capability**
(for example "discover subdomains" or "probe HTTP") with one tool, and what a
step finds becomes the input of the steps after it. A scan runs either a
single tool or a scan workflow.

See how it works: [From scan to results](../how-it-works/scans/scan-to-results.md).

Manage scan workflows under **Discovery > Scans > Workflows**: a visual
builder with a palette of capabilities, or the API `/api/v1/scan-workflows`.
They need the `scan_workflows` module and the `scans:workflows:read`,
`scans:workflows:write` and `scans:workflows:delete` permissions.

A workflow that a scan uses cannot be deleted: the request is refused with
`SCAN_WORKFLOW_IN_USE`, so no scan is left unable to run (a scheduled scan
would fail at its next run). Choose another workflow on those scans, or delete
them, then delete the workflow.

## Starter workflows

Every organization gets these system workflows, built only from capability
steps, so they run on whichever implementation your sensors have:

| Workflow | Steps |
|---|---|
| Passive discovery | discover subdomains and look up the domain registration, then resolve DNS, then look up the networks of the addresses. Every step is passive (T0) |
| Subdomains | discover subdomains, resolve DNS, then probe HTTP and run the takeover check (nuclei with its takeover templates only) |
| Standard recon | discover subdomains, resolve DNS, then probe HTTP, scan ports and look up networks side by side, then crawl and run vulnerability templates (after the probe and the crawl) |
| Web | probe HTTP, crawl, then vulnerability templates |
| Deep recon | Standard recon plus the domain registration lookup and the takeover check, with higher target caps |
| Probe new assets | scan ports and probe HTTP, with no discovery step (the active half of **Continuous discovery**) |
| Network | find the live hosts of address ranges (host discovery), scan ports, probe HTTP, then vulnerability templates |
| Code / CI | secrets, SAST, dependency and IaC scans of a repository, in parallel |

![The Workflows tab listing the workflows that come with the platform and those of the organization]({{ site.baseurl }}/assets/images/scanning/workflows.png)
*Figure: Scan workflows.*

System workflows cannot be edited; clone one to change it. Some also have
optional steps, which a run skips with the reason when they cannot run, and
which never make it fail:

- **Path discovery** in Standard recon, Web and Deep recon, from Standard
  depth ([Automatic coverage](asset-coverage.md#what-each-asset-gets) explains
  what it sends).
- **Screenshots** in the same workflows. They need a sensor of the `browser`
  image (the `webshot` tool) and **Screenshots of web assets** turned on.
- **Service detection** in Standard recon and Deep recon. The platform has no
  built-in tool for this capability yet, so the step is skipped.

**Retired workflows.** The earlier starters **Discover**, **Discover + Vuln**
and **Web app**, and the older presets, are retired. They are no longer
listed, and starting a new scan from one or copying one is refused with an
error that names its replacement: **Subdomains**, **Standard recon** and
**Web**. Scans and copies made from them keep working, and a copy's page says
which retired workflow it came from.

The **Standard recon** graph, as an example. Each arrow carries the assets the
earlier step found, and every new target passes the scope gate before the next
step probes it:

```mermaid
flowchart LR
    SEED(["Seeds: your domains"]) --> SUB["discover.subdomains<br/>(T0, subfinder)"]
    SUB -->|"names"| DNS["resolve.dns<br/>(T0, dnsx)"]
    DNS -->|"names, addresses"| HTTP["probe.http<br/>(T1, httpx)"]
    DNS -->|"names, addresses"| PORT["scan.ports<br/>(T1, naabu)"]
    DNS -->|"addresses"| ASN["lookup.asn<br/>(T0)"]
    HTTP -->|"web services"| CRAWL["crawl.web<br/>(T1, katana)"]
    HTTP -->|"web services"| VULN["vuln.templates<br/>(T1, nuclei)"]
    CRAWL -->|"URLs"| VULN
    VULN --> F(["Findings"])
```

### Depth

A workflow scan has a **depth**: `passive`, `standard` (the default) or
`deep`. It is set through the API (`depth` on the scan) and copied into each
run:

- **Passive** runs only the steps that send nothing to the targets (T0).
  Every other step is skipped with the reason. A scan whose depth skips every
  first step of its workflow is refused at save (`DEPTH_RUNS_NOTHING`).
- A step can start at a minimum depth, and can use other settings and a
  lower target cap at each depth. In the recon workflows:

| Workflow | Passive | Standard | Deep |
|---|---|---|---|
| Passive discovery | every step, no announced ranges | adds announced ranges | adds every DNS record type |
| Subdomains | discovery and resolution | adds the web probe | adds every DNS record type |
| Standard recon | discovery, resolution, network lookups | top 1,000 ports (at most 1,000 targets), templates of critical, high and medium severity (at most 500), no crawl | same ports (at most 5,000 targets), crawl (at most 200), templates down to low (at most 2,000) |
| Web | refused (no first step would run) | templates of critical, high and medium severity, no crawl | adds the crawl, templates down to low |

Depth never raises a tier: the scan's intensity, the scope and the claim-time
checks still decide.

### Run rules

Two workflow settings change how a run moves on. Both are on in the recon
workflows and off for other workflows unless you turn them on:

- **Continue on a failed step** (`continue_on_failed_dependency`): a step runs
  once every step it depends on has ended, on the seeds and on what the steps
  that did produce results found. Without it, a step after a failed, skipped
  or timed-out step is skipped.
- **Delta gating** (`delta_gating`): template scans, crawls, screenshots and
  service detection take only the assets that are new, changed or due since
  the previous completed or partial run of the same scan. An asset is done
  when it was first seen before that run, has not changed since, and either
  that run's same step completed it within the last 7 days or its coverage
  for the capability is current. Done assets are recorded `unchanged`; a step
  left with none finishes at once with "nothing new since the last run". A
  partial, failed or skipped step of the previous run never counts as done,
  so cut-short work is redone. Without a previous run every asset is scanned,
  and seeds are never gated.

## Capabilities

The platform's capability catalogue decides which steps exist, what each one
consumes and produces, and its tier. A tenant, a sensor or a report cannot
widen it.

| Capability | Takes → produces | Tier | Tools (default first) |
|---|---|---|---|
| `discover.subdomains` | domain → subdomains, from passive sources | T0 | subfinder |
| `enumerate.subdomains` | domain → subdomains that resolve, by querying DNS for candidate names from a label list | T1 | dnsx-enum |
| `resolve.dns` | names → names, IP addresses | T0 | dnsx |
| `lookup.rdap` | root domain → its registration (registrar, name servers, dates) | T0 | rdap (built into the sensor) |
| `lookup.asn` | addresses, networks → their autonomous system and holder | T0 | asn (built into the sensor) |
| `discover.hosts` | addresses, ranges → live addresses (light TCP connect probes) | T1 | naabu |
| `scan.ports` | names, addresses → open ports | T1 | naabu |
| `probe.http` | names, addresses, ports → HTTP services, certificates | T1 | httpx |
| `crawl.web` | HTTP services, URLs → discovered URLs | T1 | katana |
| `enumerate.web_paths` | HTTP services → paths that answer differently from the site's not-found page (GET and HEAD only) | T1 | webguess |
| `capture.screenshot` | HTTP services → a picture kept on the web service | T1 | webshot |
| `monitor.web_content` | web pages → their content, compared for [Page changes](easm.md#page-changes) | T1 | httpx |
| `vuln.templates` | web and network services → findings | T1 | nuclei |
| `check.takeover` | names → findings (takeover templates only) | T1 | nuclei |
| `dast.web` | web applications → findings | T2 | zap |
| `secrets.code` | repository → findings | T0 | betterleaks, trufflehog, gitleaks |
| `sast.code` | repository → findings | T0 | semgrep, opengrep, codeql |
| `sca.deps` | repository, container → findings | T0 | trivy, osv-scanner, grype |
| `iac.misconfig` | repository → findings | T0 | checkov, kics, trivy |
| `container.image` | container → findings | T0 | trivy, grype |
| `network_va.connector` | addresses, hosts, networks → findings | T1 | tenable_sc |

The official sensor ships subfinder, dnsx, naabu, httpx, katana, nuclei,
opengrep, semgrep, trivy and betterleaks (see [Tools](tools.md)). A step whose
capability has no tool on any of your sensors is skipped. The other tools in the
table (zap, trufflehog, gitleaks, codeql, osv-scanner, grype, checkov and kics) need
a sensor of your own that ships them, so `dast.web` does not run on the official
sensor. Further
capabilities (for example `detect.services`, `check.tls`, `cloud.posture`) are
defined but **planned**: they are listed as unavailable and cannot be
used in a step you add.

## Choosing the tool of a step

A step picks its tool in one of three ways:

- **Auto**: any implementation of the capability, the default first.
- **Prefer**: an ordered list of tools; each must implement the capability.
- **Pin**: exactly one tool.

The tool chosen is recorded on the step run. A tool that does not accept a
setting the step sets is not eligible, and the step says why instead of
dropping the setting.

## Step settings

Standard parameters of a capability are typed and checked on every save.
Each tool receives them under its own name. Tool-specific extras go under
`x.<tool>` and only on a step pinned to that tool. Settings the sensor
applies today:

| Tool | Settings |
|---|---|
| naabu | `ports`, `top_ports`, `exclude_ports`, `rate`, `retries`. Port lists only (`80,443,8000-8100`, `top-100`, `top-1000`, `full`); `rate` can only lower the sensor's rate. A port scan that names no ports scans the top 1,000; the whole range runs only when a step sets `full` |
| nuclei | `tags`, `exclude_tags`, `severity`, and `rate_limit`, `concurrency`, `bulk_size` up to the sensor's ceilings. `dos`, `fuzz`, `fuzzing` and `intrusive` are refused as tags; `exclude_tags` only adds to the sensor's exclusions |

![The workflow builder: the first steps of a chain on the canvas, each with its key, tool and timeout, and the scanner tools palette]({{ site.baseurl }}/assets/images/scanning/workflow-builder.png)
*Figure: The workflow builder.*

A value the tool's settings schema refuses fails the step at save time
(`INVALID_STEP_SETTING`) and again on the sensor.

## How data flows between steps

- A step's targets are the run's seeds plus what its direct predecessors
  produced, of the types it takes.
- Data flows **through the inventory only**: the platform records the assets
  each task's report wrote and feeds those to the next step. A sensor never
  feeds another sensor, and cannot attribute output to another step or run.
- **Every hop passes the gate** before it becomes a target: strict name
  parsing, scope exclusions, the run's scan zone, the scope check of the
  person who triggered the run and the ownership check. A passive (T0) step
  may take any discovered name; an active (T1) step takes names your scope
  authorizes, and unclassified inventory assets only as the scope policy
  allows (low-impact checks by default, see [Scope](scope.md)); an intrusive
  (T2) step never takes derived targets.
- A derived target is at most **3 discovery hops** from the seeds. A port,
  service or URL on a host the run already reached keeps that host's hop.
- Each capability caps its fan-out (at most 10,000 targets per run, 5,000
  children per parent).
- A step whose predecessors produced nothing it can take completes with
  "no inputs" and the run moves on.

## Chunks and politeness

A step whose tool takes a list of targets is cut into **chunks**, one task
each, that any eligible sensor of the zone may claim:

| Capability | Chunk size |
|---|---|
| `lookup.asn` | 500 |
| `resolve.dns`, `probe.http` | 200 |
| `lookup.rdap` | 100 |
| `discover.hosts` | 64 |
| `check.takeover` | 100 |
| `discover.subdomains`, `scan.ports` | 50 |
| `enumerate.subdomains` | 1 (one root domain per task) |
| `vuln.templates`, `monitor.web_content` | 25 |
| `crawl.web`, `dast.web`, `capture.screenshot` | 10 |
| `enumerate.web_paths` | 1 (one web service per task) |

Code, image and connector steps are not cut.

Address ranges reach only host discovery, port scans and the network
lookups. A range is cut into pieces of at most a /24 (IPv6 /120), around the
scope's exclusions; a range that would need more than 4,096 pieces is refused
(`RANGE_TOO_FRAGMENTED`). In a chunk a range weighs its number of addresses
and every other target weighs one: a `scan.ports` chunk reaches at most
1,024 addresses and a `discover.hosts` chunk at most 4,096.

With **Live hosts first** (the default for a new scan that can run it),
the ranges go to the Host discovery step only; the port scan and the steps
after it get the live hosts it found plus the addresses the inventory already
holds in the ranges. A workflow without a Host discovery step cannot use it
(`LIVENESS_NEEDS_HOST_DISCOVERY`).

Host discovery is a TCP connect probe, not a ping: an address is live when it
accepts a connection on one of the probe ports. The step's `ports` setting
names them; when it names none, the platform sends `80,443,22,3389,8080,8443`
with every host discovery job. A sensor never picks its own set, and refuses a
host discovery job that has none. The sensor sends no ICMP echo (its tool
sandbox grants no raw sockets), so a host that is up but listens on none of
the probe ports is not found: add the ports your hosts use to the step.

**Politeness.** Within an organization, one host is probed by one task at a
time; a task waits while another holds one of its hosts. What counts as one
host, and when a host is freed, is in
[Waiting for its hosts](why-waiting.md#waiting-for-its-hosts).

## Validation and versions

- Every save checks the graph: capabilities exist and are routable, a pinned
  tool implements its step, edges connect compatible types (the builder
  suggests the step that would connect two incompatible ones, for example an
  HTTP probe between subdomain discovery and crawling), no cycles, at most 30
  steps and 120 edges. `POST /api/v1/scan-workflows/verify` checks a draft
  without saving it.
- When a run starts, the workflow is saved as an immutable version. The run
  uses that version to the end; an edit made while it runs changes the next
  run only.

## Preview before running

The new-scan wizard ends with a preview (`POST /api/v1/scans/workflow-preview`):
for each step the capability, tier, the tool that would run and whether a
sensor in the scan's zone can run it; the zone routing of a sample of the
targets, with the targets left out by exclusions; and which targets would
wait for a scan window. A step that needs something none of your sensors has is marked as skipped with the
reason, and so are the steps that depend on it
([Starting a run](scans-and-runs.md#starting-a-run)).

## Automations are different

**Automations** (**Mobilization > Automations**, `/api/v1/workflows`) are
event rules: *when* something happens (a finding is created, a scan run
completes), *if* conditions match, *then* act (notify, open a ticket, start a
scan). A scan an automation starts goes through the same gate as any other
trigger. Automation-caused events never re-trigger the automation that caused
them, and chains stop after three levels.
