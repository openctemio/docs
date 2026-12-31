---
title: Architecture
parent: Overview
nav_order: 1
---

# Architecture
{: .no_toc }

The components of an OpenCTEM installation, how data moves between them, how
organizations are kept apart, and where the trust boundaries are. Engineering
detail for each part is in
[server/docs/architecture](https://github.com/openctemio/openctem/tree/develop/server/docs/architecture)
in the openctem repository.

1. TOC
{:toc}

---

## Components

```mermaid
flowchart LR
    subgraph inet["Internet"]
        BR["Browsers"]
        MCP["Your own AI agents<br/>(MCP clients)"]
        CLI["Scripts, SCIM and the<br/>openctem command"]
        SCN["Your scanners<br/>(result files)"]
    end
    subgraph adm["Operator networks"]
        PADM["Platform<br/>administrators"]
    end
    subgraph cip["CI provider (one of six)"]
        CIJ["CI job running<br/>openctem-ci"]
    end
    subgraph cust["Customer networks"]
        SEN["Sensors<br/>(scanner, collector)"]
        TGT["Targets"]
    end
    subgraph opnet["Operator network: the platform"]
        GW["Gateway (Caddy)<br/>main HTTPS port,<br/>console site"]
        WEB["Web console<br/>(Next.js)"]
        PCON["Platform console<br/>(Next.js)"]
        API["API (Go)<br/>one process: HTTP and<br/>background work"]
        AGT["Built-in AI agents<br/>and AI triage<br/>(optional, in the API process)"]
        SIG["Job signer<br/>(own process, no network)"]
        PG[("PostgreSQL")]
        RD[("Redis")]
    end
    subgraph ext["Internet: services the platform uses"]
        IDP["Identity providers<br/>Entra ID, Google, Okta, SAML"]
        TIX["Jira, GitHub, GitLab,<br/>Bitbucket, Azure DevOps"]
        FEEDS["Signed feeds: vulnerabilities<br/>with KEV and EPSS, releases"]
        NOTIF["Slack, Teams, Telegram,<br/>Discord, Mattermost, email,<br/>webhooks, Splunk HEC"]
        AI["Language model (optional)<br/>a provider with your key,<br/>or one you run yourself"]
    end

    BR -->|HTTPS| GW
    MCP -->|"MCP over HTTPS"| GW
    CLI -->|"HTTPS, own keys"| GW
    SCN -->|"upload, 26 formats"| GW
    CIJ -->|"outbound HTTPS,<br/>job OIDC token"| GW
    SEN -->|"outbound HTTPS or gRPC<br/>with mutual TLS"| GW
    PADM -->|"HTTPS, console site<br/>(allowed networks only)"| GW
    GW -->|"console pages"| PCON
    PCON -->|"server-side proxy,<br/>console API listener"| API
    SEN --> TGT
    GW -->|"pages, console<br/>API calls"| WEB
    WEB -->|"server-side<br/>proxy"| API
    GW -->|"sensors, CI, SCIM, MCP,<br/>webhooks, WebSocket"| API
    API --> PG
    API --> RD
    API -->|"local socket"| SIG
    API <-->|"SSO"| IDP
    API <-->|"issues, webhooks,<br/>repositories"| TIX
    API --> FEEDS
    SEN -.->|"feed relay mode:<br/>signed files"| API
    API --> NOTIF
    API --- AGT
    AGT -->|"masked data"| AI
```

The subgraphs are the trust boundaries. The platform runs in the operator's
network and accepts connections only through the gateway. The platform console
has its own site on the gateway (a port, by default 8443, or its own host
name), open only to the networks the operator allows. Sensors run in the
networks they scan and only connect out. An edge sensor, on an internet host
outside your network, never connects to the platform at all: it leaves sealed
results in a mailbox, and a sensor inside your network brings them in. CI jobs run at the CI provider and
prove who they are with the provider's OIDC token. The platform never opens a
connection to a sensor or a CI job, and never sends probes to targets itself.

If your network needs a proxy, everything the platform itself sends out goes through the one you set
in the [platform console](../console/settings.md#outbound-connections), except e-mail, which goes
straight to your mail server. What connects to what, by name: [Works with](works-with.md).

| Component | What it does | Code |
|---|---|---|
| Gateway | The public entry point. Terminates TLS (four modes) and routes each request to the API or the web console by path and credential. On the main HTTPS port it also hands sensor connections that offer the sensor protocol's ALPN id to the API's mutual-TLS listener (`api:9443`), and it serves the platform console's own site. | [`server/deploy/gateway`](https://github.com/openctemio/openctem/tree/develop/server/deploy/gateway) |
| Web console | The organizations' user interface. Serves pages and proxies the browser's API calls (authenticated by the session cookie) to the API on the server side. The browser's WebSocket goes from the gateway straight to the API. Holds no state of its own and contains no platform-administration page. | [`web/`](https://github.com/openctemio/openctem/tree/develop/web) |
| Platform console | The operators' user interface (organizations, users, system settings, shared sensors, health): a separate application and image (`ghcr.io/openctemio/openctem-console`) on its own site, with its own sign-in and second factor. It talks to the API's console listener (`api:8081`). Holds no state of its own. See [Platform administration](../user-guide/11-platform-administration.md). | [`web/console`](https://github.com/openctemio/openctem/tree/develop/web/console) |
| API | All business logic: the REST API, the sensor protocol, ingest of scan results, the WebSocket for live updates, the console API, and the background work (see [Background work](#background-work)). One long-running process with three listeners: the main one (`:8080`), the console API (`:8081`) and the sensor mutual-TLS listener (`:9443`); none is published, the gateway reaches them. `bootstrap-admin` and the maintenance commands are separate one-shot binaries. | [`server/`](https://github.com/openctemio/openctem/tree/develop/server) |
| Built-in AI agents | Explain and sort findings, and ask for a retest or a decision. They run inside the API process, never approve, close or change settings, and are off until you turn AI on. See [AI in the platform](#ai-in-the-platform). | [ai-analysis.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/ai-analysis.md) |
| Job signer | Holds the key that signs every sensor job, and its own list of the approved scan scope. The API reaches it only through a local socket and never sees the key. See [Job signer service](../how-it-works/operations/job-signer.md). | [`server/cmd/signer`](https://github.com/openctemio/openctem/tree/develop/server/cmd/signer) |
| PostgreSQL | The system of record for every organization's data, the audit logs and the job queues that must survive a restart. | |
| Redis | Caches, permission versions, rate-limit state, the background job queue and the WebSocket fan-out. Not a system of record. | |
| Sensors | Run scans close to the targets. Connect outbound to the gateway, claim tasks, run the scanners, report results. Released separately. | [openctemio/sensor](https://github.com/openctemio/sensor), [openctemio/sdk-go](https://github.com/openctemio/sdk-go) |
| CI runner | `openctem-ci` runs one scan capability in a CI job and uploads the result with the job's OIDC identity. | [openctemio/ci](https://github.com/openctemio/ci) |

The API is a single Go binary organised in layers (domain, application services,
infrastructure adapters) per bounded context; see
[clean-arch.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/clean-arch.md)
and
[project-structure.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/project-structure.md).

## Data flow

### A scan, end to end

```mermaid
sequenceDiagram
    participant U as User or schedule
    participant API as API
    participant DB as PostgreSQL
    participant S as Sensor
    participant T as Target
    Note over API,S: Every sensor request goes through the gateway
    U->>API: Trigger a scan
    API->>API: Check scope, scan windows, sensors and tools
    API->>DB: Create scan run, steps and tasks
    S->>API: Heartbeat (advised interval, pending work)
    S->>API: Claim a task (lease)
    S->>T: Run the scanner
    S->>API: Report results (protocol v2 or v3)
    API->>API: Validate, bind to the sensor's organization, ingest
    API->>DB: Assets and findings (de-duplicated), next step
    API-->>U: Live update (WebSocket), notifications
```

- Sensors only connect out. The platform never opens a connection to a sensor;
  work waits in a queue until a sensor with the right tools, in the right scan
  zone, claims it, and until no other task of the organization is scanning
  its hosts. Queued work is handed out fairly across runs.
- A claimed task has a lease that every heartbeat renews. A sensor that
  disappears loses its lease, and the task goes back to the queue.
- There is no fixed task timeout. The heartbeat reports each task's progress
  (targets finished, records, output, CPU time); a task in which nothing
  moved for its stall window is stopped, its finished targets are kept, and
  only its unfinished targets are queued again.
- Results are validated, capped and bound to the organization of the sensor's
  key, never to anything the report says about itself. Sensor results are
  stored first and applied by the background ingest worker.

Details: [scan-lifecycle.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/scan-lifecycle.md),
[scan-orchestration.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/scan-orchestration.md),
[sensors.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/sensors.md).

### Other inputs

| Input | Path |
|---|---|
| CI pipelines | `openctem-ci` exchanges the job's OIDC token for a short-lived run token and uploads CTIS or SARIF. |
| Imports | Files from other scanners (Nessus, Qualys, SARIF, trivy, nuclei, ZAP and others) uploaded in the console or the API. |
| Connectors and integrations | Repositories (GitHub, GitLab, Bitbucket, Azure DevOps), Tenable.sc, DefectDojo, Entra ID identity exposures, Splunk (outgoing events only). |
| Discovery jobs | DNS checks of each organization's own domains and the automatic coverage loop that plans the checks each asset type needs, run by the API; Certificate Transparency lookups, which the API plans and a platform sensor answers. |
| Edge sensors | An [edge sensor](../sensors/external-scanning/index.md) checks the public scope from outside your network and writes signed, encrypted pages to a mailbox (a bucket, an outbox on the edge host, or a carried folder). A sensor of the organization inside the network carries them to the platform in signed jobs; the platform checks the edge's signature, opens the pages and ingests them as evidence that never widens scope or closes another source's finding. Only the public scope goes the other way. |
| Threat intelligence | One signed vulnerability feed that also carries the CISA KEV catalog and EPSS scores, checked every 20 minutes and used in prioritization. The platform fetches them directly, through an HTTPS proxy, from a bundle directory, or, in relay mode, receives them from one to three platform sensors, so that it makes no outbound request for feeds ([Feeds](../operations/feeds.md)). In every mode it verifies each file against a pinned root key before it imports it. |

### Outputs

Notifications go through an outbox in the database (a new finding and its
notification are saved together) and a background worker delivers them to Slack,
Teams, Telegram, email, webhooks or Splunk HTTP Event Collector. Jira and GitHub
issues are created and synchronised both ways.
Reports are rendered and emailed on schedules. The read-only REST API and the MCP
server serve the data to other tools; the MCP server reads with the permissions of
the person who connected the assistant (or the scopes of an API key). Its change
tools work only for a connected person: a change runs at once, or after that person
confirms it in the web console when they or the organization ask for that, and a
proposed finding status or a pentest draft waits for another person.

## AI in the platform

AI is optional and has three separate parts:

| Part | What it is | What it may do |
|---|---|---|
| **Your own AI agents** | Assistants you already use, such as Claude, connected over [MCP](../api/mcp.md) | Read what the person who connected them may read (or what an API key allows). The few changes they offer are made in that person's name, at once unless the person or the organization asks to confirm them; nothing is approved. |
| **Built-in AI agents** | [AI agents](ai.md) and AI triage inside the platform | Explain and sort findings, ask for a retest or a decision. People approve; an AI agent never does. |
| **The language model** | A provider with your own key, or a model you run yourself. Only the built-in part uses it | Nothing by itself: it receives the finding's text, with secrets masked first, and answers. |

Without a language model the built-in part stays off, and MCP still works: an MCP client brings its
own model.

## Background work

```mermaid
flowchart LR
    subgraph apip["API process (Go)"]
        HTTP["HTTP handlers<br/>REST API, sensor protocol v2, CI,<br/>SCIM, MCP, WebSocket, webhooks"]
        BG["Workers and controllers<br/>scheduler, recovery, ingest,<br/>feeds, SLA, retention"]
        OB["Notification<br/>outbox worker"]
        JQ["Job worker"]
    end
    HTTP --> PG[("PostgreSQL")]
    BG --> PG
    OB --> PG
    HTTP -->|"enqueue"| RD[("Redis")]
    JQ -->|"dequeue"| RD
    HTTP -->|"WebSocket fan-out,<br/>caches, rate limits"| RD
    OB --> CH["Notification channels"]
    JQ --> EXT["Email, AI providers,<br/>Jira and GitHub"]
    BG --> FEED["Threat-intel feeds,<br/>DNS"]
```


The API process also runs the platform's background work; there is no
separate worker process. Most of it is driven by PostgreSQL (leases and
`SKIP LOCKED` queues); only the job worker uses a Redis queue. Run one API
instance (see [Scaling](../operations/scaling.md)). The main jobs:

| Work | What it does | Every |
|---|---|---|
| Scan scheduler | Starts the scans whose schedule is due | 1 minute |
| Scan timeout, retry and stalled-run repair | Enforces run deadlines, fails runs no sensor claimed (not those waiting for a scan window or their hosts), retries failed runs with a backoff, repairs runs that stopped advancing | 1 minute |
| Command recovery | Returns tasks whose sensor lease expired to the queue; asks sensors to stop stalled tasks and hand back what they finished; takes back tasks far past their time budget; fails tasks that keep failing | 1 minute |
| Command expiration | Expires tasks no sensor claimed in time | 1 minute |
| Sensor health | Marks sensors whose heartbeats stopped as offline and notifies | 30 seconds |
| Ingest worker | Applies queued results (sensor reports, and API ingest with `INGEST_MODE=async`) | 2 seconds |
| Notification outbox | Delivers queued notifications to the channels | 5 seconds |
| Job worker (Redis queue) | Email, AI triage, Jira and GitHub status sync | on demand |
| Threat intelligence | Imports a new release of the vulnerability feed with its KEV and EPSS data, then escalates findings on known-exploited CVEs (and clears the KEV flag of a CVE that left the catalog) | 20 minutes |
| Certificate Transparency and DNS checks | Attack surface monitoring of each organization's domains | per organization, 24 hours by default |
| SLA escalation | Warns before and on SLA breaches | 15 minutes |
| Asset coverage | Plans the checks every asset in scope needs and records when each last succeeded (see [Scoping](../user-guide/03-scoping.md#scope-policy)) | 1 minute |
| Retest scheduler, report scheduler | Continuous retests; scheduled reports by email | 1 minute |
| Approval and access expiry | Expires risk acceptances (the finding reopens), memberships and scope exclusions past their end | 1 minute to 1 hour |
| SSO domain re-verification | Re-checks the DNS proof of SSO domains | 12 hours |
| Version check | Downloads the signed release feed and compares it with the running version (off with `VERSION_CHECK_ENABLED=false`) | 24 hours |
| Retention | Purges old sessions, notifications, task logs, heartbeats, evidence and deleted assets per their retention | 1 to 24 hours |

## Tenancy and isolation

An **organization** (a tenant in the code) owns all of its data: assets,
findings, scans, sensors, integrations, users' memberships and audit log.

- **Every organization-owned table carries `tenant_id`, and every query
  filters on it** (child rows such as the steps of a scan workflow belong to a
  parent row that carries it). The
  organization comes from the authenticated credential: the session's selected
  organization, the organization of an API key, or the organization of a sensor
  key. A request body or a report never chooses it.
- **Caches are keyed by organization**, and permission changes take effect on
  the next request.
- **Credentials are per organization**: each organization's integrations and
  identity providers use their own secrets, encrypted with `APP_ENCRYPTION_KEY`.
- **Inside an organization**, roles decide what a user can do and teams
  decide which assets (and their findings) a member can see. A member in no
  team sees no assets.
- **Platform administrators** create organizations and run shared sensors from the
  platform console, which gives them no access to organization data. An administrator's
  account may also be a member of organizations, where it has only its organization role.
- **Shared sensors** are scanning capacity run by the operator for every
  organization, for public targets. An organization uses them through scans
  but never sees or manages them (an owner can opt the organization out), and
  results are bound to the organization whose task the sensor ran. Shared scanning is
  [not available yet](../sensors/shared-sensors.md).

**Planned:** PostgreSQL row-level security policies exist for the main tenant
tables but are not enabled; they will be turned on table by table as a second
layer under the application's checks.

Details:
[authorization-matrix.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/authorization-matrix.md),
[access-control-rules.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/access-control-rules.md).

## Trust boundaries

```mermaid
flowchart LR
    I((Internet)) -- "TLS, one port" --> GW[Gateway]
    subgraph P["Platform: trusts no client"]
        GW --> W[Web console]
        GW --> A[API]
        W --> A
        A --> D[(PostgreSQL / Redis)]
    end
    subgraph N["Customer network: sensor trusts its local policy"]
        S[Sensor] --> T[Targets]
    end
    S -- "outbound HTTPS or gRPC with mTLS, sensor key" --> GW
```

| Boundary | Controls |
|---|---|
| Internet to platform | One TLS port for users, sensors and API clients, plus the console's own port or host name, open only to the operator's allowed networks; internal endpoints (`/metrics`, `/ready`, `/debug`) blocked at the gateway; client addresses believed only from configured proxies; rate limits; production start-up checks for TLS to the datastores and strong secrets. |
| Platform console to API | A separate origin and process from the web console; its own sign-in, second factor and short sessions; the API serves the console API on its own listener, and the main listener answers 404 for it. |
| Browser to API | Session cookies (`Secure`, `SameSite`), CSRF protection, step-up re-authentication for sensitive actions, permission checks on every route with data scope inside the organization. |
| Automation to API | `oct_` API keys are bound to one organization and are read-only on the REST API, except an import-only key, which can only send scan reports; SCIM and CI use their own credentials. AI assistants connect to the MCP server with OAuth, as the person who approved them, within the organization's AI policy. |
| Sensor to platform | Each sensor has its own key, bound to one organization (a shared sensor to the instance); results are treated as hostile input (validated, size-capped, bound to the key's organization, quarantined when they do not match the task). |
| Platform to sensor | A sensor runs only the tools it has, can enforce a local policy set by the network owner (allowed targets, ports, tools, kill switch) whatever the platform sends, and accepts custom scanner templates only when signed. |
| Edge host to platform | No connection: the edge sensor's pages go through a mailbox that sees only ciphertext, signed with the edge key pinned at pairing (a person compares a 12-digit check) and encrypted to the platform. The relay sensor holds no key that opens them. A compromised edge exposes only the public scope and public results it already had. |
| Platform to outside services | Every outbound address is checked before connecting, also when the request goes through the operator's [outbound proxy](../console/settings.md#outbound-connections): loopback, link-local and metadata addresses are never reached, private ranges only when the operator [opened them](../console/settings.md#private-networks). |

Security model and hardening: [Security](../security/index.md). Engineering
detail:
[sensor-platform-trust.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/sensor-platform-trust.md).
