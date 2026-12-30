---
title: Attack surface monitoring
parent: Scanning
nav_order: 6
---

# Attack surface monitoring

See how it works: [Attack surface flows](../how-it-works/attack-surface/index.md), [Discovery depth](../how-it-works/attack-surface/discovery-depth.md), [Attack surface decisions](../how-it-works/attack-surface/decisions.md), [Dangling DNS](../how-it-works/attack-surface/dangling-dns.md).

Attack surface monitoring (EASM) keeps track of your internet-facing names
and what is wrong with them:

1. **What do we have on the internet?** Discovery from your domains.
2. **Is it really ours?** Attribution, with evidence and suggestions.
3. **What is wrong with it?** Passive DNS checks and non-intrusive scans.
4. **What changed?** Continuous monitoring and alerts.

It needs the **Attack surface** module. The pages are under
**Discovery › Attack surface** (`/attack-surface`), one row of tabs: **Overview**,
**Technologies**, **Certificates**, **Web surface**, **Exposures**,
**Lookalikes**, **Changes**, **Page changes**, **Discovery** and **Review**.
**Posture** opens from the Overview. The
[user guide](../user-guide/04-discovery.md#attack-surface) describes each page.
Only your own attack surface is covered, under your own scope.

![The Overview tab of Attack surface: the figure strip, the posture grade with what to fix to raise it, what to fix first and discovery]({{ site.baseurl }}/assets/images/scanning/easm-overview.png)
*Figure: Discovery, Attack surface, Overview.*

The overview opens with five tiles (**Surface assets**, **Internet-facing
assets**, **New in the last 7 days**, **Open external exposures**, **Waiting for a
decision**), then **Fix first** and **Discovery**.

**Posture** grades the external surface from A to F, for the organization and
for each root domain, and lists what to fix to reach the next grade
([Posture](../user-guide/04-discovery.md#posture)).

Discovered assets join the inventory at once. Scope decides what is actively
scanned: entries authorize the full scan, and assets no entry covers get
low-impact checks by default
([Unclassified assets](scope.md#unclassified-assets)).

## How it works

```mermaid
flowchart TD
    R["Discovery roots<br/>domain scope entries<br/>with discovery on"] --> CT
    R --> DNS
    R --> PS
    subgraph platform["Platform: no traffic to your hosts"]
        CT["Certificate Transparency<br/>crt.sh, Cert Spotter"]
        DNS["DNS checks<br/>dangling records, email posture"]
    end
    subgraph sensors["Your sensors: under scope"]
        PS["Passive subdomain discovery"]
        AE["Active enumeration<br/>needs a scope entry"]
        AS["DNS, ports, HTTP,<br/>templates"]
    end
    R --> AE
    PS --> G{"Scope and<br/>ownership gate"}
    AE --> G
    G --> AS
    CT --> INV["One inventory:<br/>assets, exposures, findings"]
    DNS --> INV
    AS --> INV
```


| Part | Runs on | Sends traffic to your hosts? |
|---|---|---|
| Certificate Transparency discovery | a platform (shared) sensor of the installation | No: it queries public CT log aggregators |
| DNS checks | the platform | No: DNS questions about your names only |
| Passive subdomain discovery (`discover.subdomains`) | your [sensors](../sensors/index.md) | No: it asks passive sources, not your hosts |
| Active subdomain enumeration (`enumerate.subdomains`) | your sensors | DNS questions for candidate names under your domain; needs a scope entry |
| Active assessment (DNS, ports, HTTP, templates) | your sensors, as [scans](scans-and-runs.md) and [automatic coverage](asset-coverage.md) | Yes, under [scope](scope.md) |

Everything found goes into the same asset inventory, exposures and findings
as any other source.

## Discovery roots

Discovery starts from your **permanent domain scope entries with discovery
on**, for example `*.example.com` (**Scoping > Scope**, view **In scope**). Turning
discovery on needs the scope approval permission and follows the rules of
[any widening](scope.md#widening-scope). One-off and non-domain entries never discover. Certificate
Transparency also watches your domain assets and verified domains.

## Certificate Transparency

A platform sensor queries crt.sh (with Cert Spotter as a fallback) for the
names the platform watches; the platform makes no CT request itself, and
monitoring runs only while such a sensor is connected. It raises:

| Exposure | When |
|---|---|
| `subdomain_discovered` | A host below a watched name appears in a logged certificate |
| `certificate_expiring` | A host's newest certificate expires within 30 days |
| `certificate_expired` | A host's newest certificate lapsed within the last 30 days and nothing replaced it |

Names named exactly on a recent certificate become `subdomain` assets.
Excluded names are not queried and raise nothing. A name that resolves to an
address you put out of scope as a dedicated address is skipped too: it is not
promoted again and gets no Certificate Transparency evidence. An address on a
shared provider front end never carries this over, so names behind a CDN edge
are still promoted. If the address lookup fails, nothing is promoted in that
run; the exposures are still written. Each run queries at most
`CERT_MONITOR_MAX_DOMAINS_PER_RUN` domains per organization (default 50); the
rest follow in later runs.

Turning Certificate Transparency off (below) stops your domain names from
being sent to these third-party services.

## DNS checks

Daily, the platform asks its own resolver about your names. Nothing is sent
to your hosts or to CNAME targets, and no HTTP request is made.

| Check | Finds | Exposure |
|---|---|---|
| Dangling DNS | A CNAME whose target does not exist (high when the target's registrable domain is unregistered; medium when it points at a provider where anyone can claim the name); a delegation whose name servers do not exist or do not answer for the zone | `dangling_cname`, `dangling_ns` |
| Email posture | SPF, DMARC, MTA-STS and TLS-RPT gaps on registrable domains | `email_security_weak` |

A provider-claimable dangling CNAME stays medium until a sensor confirms it:
a nuclei `takeover` template that matches the same name in a scan your sensor
ran raises `subdomain_takeover` (high). Such a name may be probed by a
takeover-only nuclei scan even though it is classified as a dependency.

The takeover check step of the **Subdomains** and **Deep recon** workflows runs
the capability `check.takeover` (active, T1) on domains and subdomains. Nuclei
runs it with the `takeover` templates only: the platform fixes the template set
when it dispatches the job and the sensor checks it again, so the step cannot
run other templates. A sensor that has nuclei and its takeover templates takes
the job. A match on a name that
has an open dangling CNAME raises a confirmed subdomain takeover.

The DNS check does not resolve an open `dangling_cname` (or a confirmed
`subdomain_takeover`) just because the missing CNAME target exists again: that
is also what a successful takeover looks like. It resolves
only when the name points into your organization: your own domain or a
confirmed root, confirmed addresses outside provider space, or no record at all.
A name that starts answering from a new third party raises a suspected
`subdomain_takeover` (high) that only a person resolves. Names that point at a
provider which no longer serves them (its "not configured" page, or certificate
trouble on the name while the CNAME still points at the provider) raise
`dangling_cname` with the response class and evidence (the CNAME chain, the
provider, whether the name can be claimed and the TLS state). A takeover
template match on such a name is confirmed without an earlier DNS-only record.
An asset with an open dangling or takeover exposure is never demoted to stale
and carries the tag `dangling_cname` while the exposure is open, so it stays
tracked and is checked again until the name points somewhere you own.

From v0.36.1 the DNS checks never ask a name server with a private address,
even when that range is open for other platform requests. When a delegation
cannot be judged for that reason, the asset's coverage shows **Not checked**
and names the name server, and an exposure found earlier stays open. A run that
runs out of time checks the names it missed first in the next run.

## Domains about to expire

From v0.36.1 a domain whose registration ends within 30 days raises an
exposure under **DNS and domains**, so you can renew it in time. It uses the
registration data that lookups already store, or an expiry date typed on the
asset. Only registrable domains count.

| Situation | Exposure | Severity |
|---|---|---|
| 30 days or less left | **Domain expiring** | Medium |
| 7 days or less left, or the date passed | **Domain expiring** | High |
| The registry shows the registration ended, or the domain is being released | **Domain expired** | Critical |

- Renew the domain at the registrar. While the exposure is open the domain is
  looked up every day, so a renewal closes it by the next day.
- It counts in the overview, the posture grade, **Changes**, the alerts and the
  weekly digest.
- You get an alert when it is found and a second one when 7 days or less are
  left, also when the exposure is in progress. Accepting it, or setting its
  severity by hand, keeps it quiet.
- A registry without RDAP gives no date. Type the date on the asset to be
  warned; such a domain is never shown as expired (critical).
- The first run after the upgrade reports the domains that already expire soon.

## Monitoring settings

The **Monitoring** card on **Attack surface > Overview** shows when each part
last ran, its switch and its cadence.

| Action | Permission |
|---|---|
| See the card | `attack_surface:scope:write` |
| Turn Certificate Transparency or DNS checks off or on, change the cadence | `settings:write`, owner or administrator |
| **Run now** | `attack_surface:scope:write` |

- Cadence: **Default** (the platform's, usually every 24 hours), or every 6,
  12, 24 or 48 hours, or weekly. Six hours is the minimum.
- **Run now** starts Certificate Transparency discovery and then the DNS
  checks (each only if on). Results appear within minutes. It can run again
  15 minutes later. Adding a discovery root starts the same run.
- API: `GET` and `PUT /api/v1/easm/settings`
  (`ct_enabled`, `dns_checks_enabled`, `ct_interval_hours`,
  `dns_interval_hours`; `0` means the platform default), and
  `POST /api/v1/easm/sweeps`.

Platform operators set the defaults: `CERT_MONITOR_ENABLED`,
`CERT_MONITOR_INTERVAL`, `CERT_MONITOR_MAX_DOMAINS_PER_RUN`; the CT sources
are the platform sensor's settings (`SENSOR_CT_CRTSH_URL`,
`SENSOR_CT_CERTSPOTTER_URL`, `SENSOR_CT_CERTSPOTTER_KEY`),
`EASM_DNS_CHECKS_ENABLED`, `EASM_DNS_CHECK_INTERVAL`, `EASM_DNS_RESOLVER`,
`EASM_DNS_MAX_NAMES_PER_RUN` (default 500 names per organization per run) and
`EASM_DNS_QPS` (default 20 queries per second in all).

## Active discovery

Two ways keep the active side running:

- **Automatic coverage** (on by default): every asset your scope covers gets
  the checks its type needs on a schedule, with no scan to set up. See
  [Automatic coverage](asset-coverage.md).
- **Scans** of the recon workflows **Subdomains**, **Standard recon**,
  **Deep recon** or **Web** ([Scan workflows](scan-workflows.md#starter-workflows))
  against your domains, on a schedule. Your sensors find subdomains, resolve
  them, scan ports, probe HTTP and TLS, crawl and run non-intrusive
  templates. Every step's new names pass the scope and ownership gate before
  the next step probes them, and a derived target is at most three discovery
  hops from the seeds. With delta gating (on in these workflows), the heavy
  steps (templates, crawls) take only what is new, changed or due since the
  previous run.

### Two kinds of subdomain discovery

Finding subdomains is two separate capabilities, because they are two
different acts:

| Capability | What it does | Tier | Needs |
|---|---|---|---|
| `discover.subdomains` (subfinder) | Asks passive sources (certificate logs, DNS datasets) which names exist | T0, passive | The passive checks of the gate only (coverage runs it on domains under a scope entry) |
| `enumerate.subdomains` (dnsx-enum) | Asks DNS about candidate names (`<label>.example.com`) from a label list and keeps the names that resolve, so it finds names passive sources miss | T1, active | A scope entry for the domain |

Automatic coverage runs `discover.subdomains` daily and
`enumerate.subdomains` every 7 days on each `domain` asset under a scope
entry. Enumeration passes the full dispatch gate and the claim-time re-check
like any active scan, and is never part of the low-impact checks of an
unclassified asset. The label list is the platform's small wordlist pack plus
labels learned from your own names under that domain (for example `uat` and
`charts` from `charts-uat.example.com`); the learned labels are read for your
organization only and sealed into the signed job, never stored. The label list
is described under [Wordlists](#wordlists).

**Deep onboarding.** The first enumeration of a new root (a `domain` asset under
an active scope entry whose enumeration has never succeeded) runs once at deep
depth: the medium wordlist pack (`wordlists-m`) with the learned labels and
their variants. The root then returns to the weekly standard pass. At most 10
roots go in one deep run, and a restart or a second API replica never repeats
it. A deep pass that fails 3 times in a row falls back to standard, and without
a stable `wordlists-m` the pass runs at standard depth. The scope entry, the
full dispatch gate and the claim-time check apply as for the weekly pass.

The platform ships the small and medium packs (`wordlists-s`, `wordlists-m`) and
installs them at start when it has no stable wordlist pack, so enumeration works
on a fresh install without an import. Only if a pack is revoked and none is
imported is enumeration paused with the reason **content missing** (**A wordlist
is missing** under **Attack surface > Discovery**); the coverage alert then asks an instance
administrator to import the pack
([Content delivery](../sensors/content-delivery.md)). It resumes on its own
once the pack is imported.

### Ports and web services

Port scans that name no ports scan the **top 1,000 ports**: coverage, a
workflow port step and a single-tool port scan alike. A set list, `top-100`
or `full` is kept, and the whole range runs only when a scan sets it. When
the top 1,000 replace an earlier, shorter scan, open ports that the same
source no longer finds leave the asset.

Port scan results become `open_port` assets linked to their address, with
`port_open` and `service_detected` exposures. A later port scan that no
longer sees a port marks it inactive and resolves its exposures. The page
of a domain or subdomain shows **Ports on resolved addresses**: the open
ports of every address the name resolves to, with the service, product,
version and last seen time. Addresses outside your data scope are only
counted.

A port scan of a name stores its ports on the addresses it found. A virtual
host, CDN or load balancer routes by name, so the HTTP probe also probes
`<name>:<port>` for each other open port of the addresses the name resolves
to: after a port scan step in a workflow, and in every coverage HTTP probe
batch (at most 20 ports per name). Each `<name>:<port>` passes the same gate
as any derived target (exclusions in `host:port` form, ownership of the name,
scope, zones). Coverage also probes a name whose addresses expose only
non-standard web ports (for example 2083, 7443 or 10443, any port from 8000
to 8999, or a port whose detected service is HTTP or TLS).

The HTTP probe makes each web origin it finds its own asset, named by its URL
(`https://app.example.com`, `http://203.0.113.7:8080`), so crawling,
templates and DAST have a web target; the subdomain or address keeps its own
row and type. The origin's page has a **Web** section: the security header
posture, and the endpoints, parameters and changes found on that origin.
Template scans run once per web service: an address origin is skipped when a
named origin serves the same address and port, so the checks run with the
right host name.

### Names that no longer resolve

A name with no DNS answer is not a failure. Coverage settles it as checked
with "no answer", stops sending port scans, HTTP probes and templates to it,
and checks its DNS again after 1 day, 3 days, 7 days and then weekly. Active
scan steps leave out names the platform knows do not resolve; passive steps
keep them, so a name comes back by itself when it resolves again, and then
passes the full scope gate again. The run page lists such names under **No
longer resolve**, and the inventory filter `resolution=not_resolving` lists
them.

### Hosts that do not answer the scanner

A host a scan could not cover is a coverage gap: it counts as not covered, is
never read as clean, and its findings are never closed by that run. The run page,
its task list and the asset's coverage section say why:

- **TLS answers, resets every HTTP request**: the host is up, completes the TLS
  handshake and then resets or closes every request. It may block the scanner's
  address, or the site behind it is down. Other causes shown are the TLS
  handshake failing, a reset, a refused connection and no answer, with the
  problem of the certificate it served (expired, not yet valid, name mismatch,
  self-signed).
- **Blocked by edge protection** or **challenged by edge protection**, with the
  vendor's name when the sensor sends one (for example a WAF or CDN). A blocked
  host settles as edge blocked, a rate-limited one as rate limited, a stopped one
  as unreachable. A host an edge protection blocked is an observation of the
  target, not a failure of the platform, so it does not raise the platform-side
  coverage alert.

The fixes the page links to: allow the scanner addresses (**Organization settings > Tools and sensors >
Proxies** lists them) and scan again, use another proxy pool, or lower the scan
rate. Scans never try to get past an edge.

## CDN and edge addresses

An address in a range a CDN, WAF, hosting or cloud provider publishes for a
shared front end belongs to the provider and serves many organizations. The
platform labels it, from one built-in address classifier:

| Label | Shown on |
|---|---|
| **Behind** *provider* | A name or service served through the provider's edge |
| *provider* **edge**, *provider* **hosting** or *provider* **shared** | An address that belongs to the provider (inventory, asset drawer, and in-scope address, range or CIDR entries) |
| **Provider ports** | The ports found on such an address, which are the provider's, not yours |

**Your organization decides** about these addresses. A scope entry on one is on
hold until someone answers it in the **Not decided** view of the
[Scope page](scope.md) (**Move to out of scope** or **Keep scanning**): scans skip
the entry, and names that point at the address are still scanned. The hold is on by
default ([scope policy](scope.md#scope-policy-settings)). For an address without an
entry, a person with scope write can click the label on an address and
**Add to out of scope**. The dialog explains that scanning a shared edge
address tests the provider, not your systems, and shows what the exclusion
stops; confirming adds one *Do not scan* exclusion through the normal
exclusion path (same permission, audit and approval rule).

**An exclusion of a shared edge address stays on the address.** It blocks
that address (bare, `host:port`, URL, and inside range targets) on every
dispatch path. Names that resolve to it keep being scanned through the edge,
and their port scans are capped to the web ports. A name served through a
shared front end gets only the web ports even when a scope entry covers the
edge address. An exclusion of any other address (a dedicated address, a
cloud static address, or one labeled an edge only by its network holder or
CDN record) also stops every name that resolves to it. See
[Exclusions and the names behind them](scope.md#exclusions-and-the-names-behind-them).

A version-based vulnerability match on a host that a provider's
shared front end serves is attributed to the provider and capped at priority
P3. It is context on your name, not your own critical vulnerability. See
[Vulnerability matching](../user-guide/vulnerability-matching.md#shared-hosting-and-cdn-edges).

## Review

Every internet-facing asset carries an **attribution**: `confirmed`,
`needs_review`, `candidate`, `dependency` (your name on a provider's
infrastructure), `monitor_only` or `rejected`.

- Names covered by a permanent scope entry are **confirmed** automatically
  (**Add discovered names automatically**, on by default).
- Everything else discovery finds joins the inventory at once as
  *discovered*. Only when **Review discovered assets first** is on (off by
  default) do names outside every permanent entry wait for a person before
  they join the inventory.

**Attack surface > Review** (`/attack-surface/review`) collects the decisions that
still need a person, as one work list: the decisions on the left, the selected
one's rows beside it (below 1440 px wide, one at a time). The decisions are:

- **Addresses your in-scope names resolve to.** Adding them scans every port
  of those addresses. A name never makes an address yours, so add only
  addresses you know are yours. Addresses in a network you declared, with
  strong evidence, are added without you unless you change **Addresses your
  names resolve to** ([scope policy](scope.md#scope-policy-settings)); the
  card holds the rest. It groups them by network, one decision per group:
  - **Your prefix**: inside a prefix your network seed announces; **Add
    range** adds the prefix as one entry;
  - **Your network** and other known networks (AS and holder), each with
    **Add N addresses** and **Not ours**; a network you have not declared
    asks **Is this network yours?** (**Yes** records it as a network seed,
    **No** marks it not yours and is not asked again);
  - a /24 or /48 block when the network is not known yet ("No network data
    yet": the weekly network lookup fills it in);
  - **No decision needed**: CDN, CDN edge range, shared hosting (names of 3
    or more domains point there), another organization's network or a
    provider network, and addresses that already get low-impact checks. A
    shared address is never part of a bulk add; **Add to scope anyway** adds one on
    its own (you can also put such an address out of scope, see
    [CDN and edge addresses](#cdn-and-edge-addresses)).

  Each group shows its count, the names behind it and its evidence (your
  network seeds, the network holder, the reverse name, how many of your names
  point at it and for how long, and blockers such as a brand-new address).
  Select addresses across groups for **Add selected** or **Not ours**, or use
  **Add all**. Every action lists exactly what changes before it runs, goes
  through your approval rules, is audited, and has an **Undo**. The server
  accepts only addresses that are on your own card
  (`POST /api/v1/easm/suggestions/addresses/add`, `/addresses/reject`,
  `/networks/ours`, `/networks/not-ours`).
- **Names outside every entry**: suggested rules as a table, with **Accept
  as rule** and **Reject as rule**.
- **Confirmed, not in scope**: confirmed before confirming added a scope
  entry, so scans skip them; add a selection or all of their exact entries
  to scan them.
- The waiting names by the reason they were found, then **All waiting
  names** and **Not ours** (the undo list).

Each list of names shows the evidence ("Why it may be yours"). Decide one by
one from a row's menu or in bulk with **Decide**: **Ours**, **Watch only**,
**Ours, on third-party infrastructure** or **Not ours** (asked first, with the
count). Confirming a domain or address as yours adds its exact scope entry,
unless your organization turned this off or uses Strict scan approval.

- A name marked **Not ours** is remembered for 12 months, with every name
  below it, so discovery does not propose it again unless new evidence
  appears.
- Names awaiting a decision and rejected names are hidden from the default
  inventory view; **Show all** shows them.

A person's decision always wins over automation. Names marked Not ours,
dependencies, monitor-only names and names that resolve only through a
wildcard DNS record are never actively probed. Names that discovery found
and nobody has decided on yet are unclassified: they get what **Scan
unclassified assets** allows (low-impact checks by default, behind the
platform guardrails).

## Certificates

**Attack surface > Certificates** lists the TLS certificates found on your
external assets: **Issued to**, **Fingerprint (SHA-256)** (with a copy
button), **Issuer**, **Issued on**, **Expires on** and **Detected**, and a
status per row computed when you open the page: **Expired**, **Expiring
soon** (within 30 days), **Valid** or **Unknown**. The **Expired** and
**Expiring in 30 days** counts filter the table. Search by subject, issuer
or fingerprint, and **Export CSV**. Certificates appear once a scan of your
external assets reads them.

![The Certificates page with the certificates of the example domains, their issuer and expiry]({{ site.baseurl }}/assets/images/scanning/easm-certificates.png)
*Figure: Discovery, Attack surface, Certificates.*

It needs `assets:read`, and each certificate follows your data scope. API:
`GET /api/v1/attack-surface/certificates` and
`GET /api/v1/attack-surface/certificates/stats` (counts by status), with the
usual list filters, sort, search and pagination.

### Certificate exposures per host

When a scan reads the TLS certificate a host serves, the platform judges each
https service and its certificate and raises one exposure per service and
problem:

| Exposure | When | Severity |
|---|---|---|
| `certificate_expired` | The certificate has expired | High |
| `certificate_expiring` | The certificate expires within 30 days | Medium, high within 7 days (from v0.36.1 also when a later scan finds the same certificate) |
| `ssl_issue`, issue `not_yet_valid` | The certificate is not valid yet | Medium |
| `ssl_issue`, issue `name_mismatch` | No name of the certificate covers the host | Medium |
| `ssl_issue`, issue `foreign_certificate` | No name of the certificate shares the host's registrable domain. This is typically a hosting platform's default certificate on a name that points at an unclaimed site; the exposure is marked as a takeover candidate with the host's CNAME chain | High |

The facts come from the TLS handshake, so a host that completes the handshake
and then resets every HTTP request is judged too. A later scan that sees the
host serve a certificate without the problem resolves the exposure by itself,
and seeing the problem again reopens it. Accepted and false-positive exposures
are never changed. A certificate-level expiry exposure is raised only for a
certificate seen without a serving host; once a scan sees a host serve it, the
per-host exposures replace it.

### Names from certificates

The alternative names (and the subject name) of every TLS certificate a report
puts in the inventory (from httpx, tlsx, nuclei or an upload) are proposed as
subdomain assets when they sit strictly below one of your domains: attributed
domain assets, verified domains and permanent scope entries with discovery on.
Names on a shared CDN or hosting certificate outside those domains create
nothing, and wildcard names, addresses and names of certificates that lapsed
more than 90 days ago are skipped.

A new name is a `candidate` with the reason **Named in a TLS certificate** (a
weak one: it names the certificate, its issuer and expiry, and the tool). A certificate never confirms or scopes a
name by itself; a permanent scope entry that covers the name still confirms it,
as for Certificate Transparency names. Exclusions, excluded domains, excluded
dedicated addresses and names marked **Not ours** are respected, an existing
asset keeps its standing, and at most 500 new assets come from one report.

## Wordlists

Active subdomain enumeration asks DNS for names built from a label list. Each
enumeration job reads, in this order:

1. **Learned labels**: the labels of your own active names under the root, and
   their parts, most frequent first.
2. **Variants** of those labels: numbered neighbors (`web09` gives `web10`),
   numbered environment names (`charts-uat` gives `charts-uat2`) and base words
   crossed with the environment words your names use.
3. **Your own lists** (below), every enabled one.
4. The **platform list**: `wordlists-s` for the weekly pass, `wordlists-m` for
   the one deep pass of a new root. Both are built from public sources and ship
   with the platform.

Learned labels and your lists are carried inside the signed job and never stored
on a sensor beyond the task.

**Organization settings > Tools and sensors > Wordlists** (`/settings/scanning/wordlists`) manages
your lists. Seeing the page needs `scans:content:read`; changing needs
`scans:content:write`.

- **New list** takes a **Name**, a **Description**, the **Labels** (paste them,
  or **Upload .txt**; one per line, lines starting with `#` ignored) and **Use in
  subdomain discovery**. Entries are lower-cased and kept when they are one to
  three dot-separated parts of letters, digits and dashes. Lines that are not DNS
  labels, and lines that look like secrets (a long mix of letters and digits),
  are dropped, since every label is sent to resolvers; repeats are removed.
  Saving says how many labels were kept and what was dropped.
- The table shows each list's **Labels**, **Version** and **Updated**, and the
  **In use** switch; **Edit** and **Delete list** change it. The version rises
  when the labels change. A deleted or switched-off list is no longer read; runs
  that used it keep their record.
- Limits: 20 lists per organization, 50,000 labels and 1 MiB per list, 2 MB of
  text per save. Every change is audited (`wordlist.created`, `wordlist.updated`,
  `wordlist.deleted`) with the name, version and count, never the labels.
- **Preview for a domain** counts, per source, the labels a standard discovery
  run of that domain would try: the platform list and its version, the labels
  learned from your names with variants, and your lists. Nothing is sent to a
  sensor or resolver.
- On a run, a discovery task shows **Wordlists used**: the platform list and
  version, the learned labels and your lists with their versions.

API: `/api/v1/wordlists` (`GET`, `POST`, `PATCH /{id}`, `DELETE /{id}`) and
`GET /api/v1/wordlists/preview?root=example.com`.

## Detection rules

Detection rules read the web content a scan already fetched (the URL, final
URL, title, `Server` header, cookie names, favicon hash and script paths) and
need no sensor change. They run on the platform when the report arrives, before
anything is stored. There are two kinds:

- **Technology** rules (`web-fingerprints`): a match becomes an asset technology
  with its version, category and CPE. A versioned product also becomes a
  software component, so it is matched against known CVEs. A tool's own report
  of the same technology wins.
- **Sensitive data** rules (`secret-rules`): a match for a key, token, private
  key, credential in a URL, internal host name, personal data or debug output
  becomes a `credential_leaked` or `sensitive_data_exposed` exposure. It holds
  only a keyed fingerprint, a short masked preview, the length and where it was
  found; the value is never stored or logged.

The platform ships the packs `web-fingerprints-core` and `secret-rules-core`,
installed on first start when no stable pack of that name exists. **Organization settings >
Tools and sensors > Detection rules** (`/settings/scanning/detection-rules`) shows
**Platform rules** and manages **Your rules**: a **Name**, a **Kind**
(**Technology** or **Sensitive data**), a **Category**, a **Severity** (sensitive
data) or **CPE** (technology), a **Confidence**, and one or more **Matchers**
(**Reads** the URL, title, header, cookie name, favicon hash, body or script
paths, with an RE2 **Pattern** that runs only near one of its **Keywords**).
**Matches when** chooses all or any matcher. **Test on a sample** runs a draft
rule on pasted content (up to 256 KB) and shows masked results; nothing is
stored. Limits: 200 rules per organization. Changes are versioned and audited.
Seeing the page needs `scans:content:read`; changing and testing need
`scans:content:write`. Every scan records the rule packs it was matched with.

API: `/api/v1/content-rules`.

## Page changes

**Attack surface > Page changes** (`/attack-surface/pages`) watches the pages of
your own web services and tells you when they change, for example when a sign-in page starts loading
a script from a new host.

![The Page changes tab of Attack surface: a change of a checkout page with a new third-party script, a smaller change of a sign-in page, and the watched pages below]({{ site.baseurl }}/assets/images/scanning/page-changes.png)
*Figure: Attack surface, Changes, Page changes.*

- **Watched pages.** **Watch** a URL of one of your web services and choose **What to follow**:
  **Scripts only** (the default: the scripts the page loads and, for each first-party script, its
  hash, size and the URLs found in it) or **Full page** (also the page's visible text, with secrets
  masked). **Check every (hours, 6 to 168)** sets the schedule (24 by default), and **Ignore
  patterns** (one regular expression per line, at most 10) leave out a script source, a URL in a
  script or a text line that changes for no reason. The scripts of a page (up to 25) are watched
  with it. An organization can watch up to 200 URLs.
- **Suggested URLs.** **Show suggestions** lists the home, sign-in and admin pages and scripts of
  your web services that nobody watches yet; watch one in a click.
- **Changes.** What changed, newest first: scripts added and removed, changed scripts with the size
  and SHA-256 before and after, new URLs in a script, new third-party script hosts, and changed text
  lines in full-page mode. Filter by **Severity**; a URL that changes on every check is marked
  **Changes on every check** and muted until you edit its watch (**Show muted changes** lists them).
  Open a change for the diff view; every value from the page is shown as plain text, and long lists
  are cut at 100 items and text at 200 lines.

The first fetch of a URL is its baseline; changes appear from the next fetch on. Volatile tokens
(cache busters, build hashes, nonces) are ignored, only a change is stored (the last 5 snapshots of
a watch), and changes are kept 180 days. A script from a host the page did not use before also
raises a **third-party script added** exposure (high), which reaches your channels like the other
[alerts](#alerts) and resolves when the page drops the host.

Fetches run through automatic coverage, every 10 minutes for the watches that are due, with the same
scope, exclusion and active-scan checks and signed jobs as every active scan
([`monitor.web_content`](tools.md), run by httpx). Until one of your sensors can run that capability,
the watches show **Waiting** and are kept. Reading the page needs `assets:read` (and follows the data
scope of the web service), watching and editing need `scans:write`, and every change to a watch is
audited.

API: `/api/v1/easm/page-monitoring` (watches, suggestions, changes with their diff).

## Alerts

New or reopened EASM exposures reach your notification channels as
`new_exposure`:

| Exposure | Delivery |
|---|---|
| Medium or higher on an approved asset | At once, one alert per exposure |
| Low or info, on a name awaiting review or monitor-only, or not linked to an asset | A daily digest per organization (08:00 UTC) |
| More than 30 immediate alerts in an hour | The rest go to the digest |

Re-sightings announce nothing; rejected assets never alert.

From v0.36.1 an expiring domain or certificate is announced a second time when
7 days or less are left.
