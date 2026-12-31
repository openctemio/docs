---
title: Discovery and the asset inventory
parent: User guide
nav_order: 4
---

# Discovery and the asset inventory

![A line sweeps over a field of squares; two new ones appear in teal]({{ site.baseurl }}/assets/images/scenes/discovery.svg)

See how it works: [Attack surface flows](../how-it-works/attack-surface/index.md).

**CTEM stage 2.** Discovery finds what is actually out there: your assets, the
software they run and the exposures on them. It is driven by **scans**, run by
**sensors**, and by integrations and imports; it produces **assets** and
**findings**.

See how it works: [Scan approvals](../how-it-works/scans/scan-approvals.md) and [Asset identity and relationships](../how-it-works/results/asset-identity.md).

The pages are under **Discovery** in the sidebar: **Scans** (with **Runs** and
**Workflows**), **Sensors**, **CI/CD**, **Attack surface**, **Assets**,
**Exposures**, **Credential leaks** and **Components**. Exposures and findings
have their own chapter: [Exposures and findings](05-exposures-and-findings.md).

**How data arrives.** The inventory is filled mainly by scans, integrations
(cloud and source control), imports and attack-surface monitoring; you can also
add assets by hand. Until your organization has run a scan or an import, most
asset pages show an empty state with a suggested next step. The recommended order
is: **set your scope → run a scan → review the assets and findings it found.**

**On this page**

| Part | What it covers |
|---|---|
| [Scans](#scans) | Quick scan, new scan, runs, approvals, workflows |
| [Sensors](#sensors) and [CI/CD](#cicd) | Who runs the scans, and scans from pipelines |
| [Attack surface](#attack-surface) | The five views: overview and posture, technologies and certificates, exposure items, changes, discovery stages and decisions |
| [The asset inventory](#the-asset-inventory) | The list, an asset's page, groups, needs attention, lifecycle |
| [Credential leaks](#credential-leaks) and [Software components](#software-components-sbom) | Leaked credentials, SBOMs and VEX |

## Scans

**Discovery › Scans** has five tabs: **Scans** (the saved scans and their
schedules), **Runs** (every run they produced), **Workflows** (the scan
workflows a scan can run), **Approvals** (scan approval requests, see
[Scan approvals](#scan-approvals)) and **Was this us?** (find the scan behind
some traffic, see [Was this us?](../scanning/scans-and-runs.md#was-this-us)). The header has **Quick scan** and **New scan** (both
need the scan write permission). See also [Scans and scan runs](../scanning/scans-and-runs.md).

![The Scans page with its Scans, Runs, Workflows, Approvals and Was this us? tabs, Quick scan and New scan, and the list of scan configurations]({{ site.baseurl }}/assets/images/scanning/scans-list.png)
*Figure: Discovery, Scans.*

### Quick scan

**Quick scan** runs a scanner on targets now, without saving anything. It
needs the scan write and execute permissions.

1. Paste the **Targets** (up to 1,000), separated by new lines, commas or
   semicolons.
2. Pick the **Scanner** from the active scanners in the tool registry.
3. Below the targets a preview shows what they expand to: how many known assets
   match a wildcard or range, how many **will be scanned**, and how many are left
   out and why (exclusions or the deny list, outside your data scope, ownership
   not confirmed yet, a scope entry that allows a lighter scan than this
   scanner runs, internal addresses no scan zone covers, a kind of asset this
   scanner cannot scan, or archived). With no known names it offers **Run
   discovery on {domain} first**. The preview is a help: if it is unavailable
   you can still start the scan.
4. Click **Start scan**. Follow the run under **Runs**, where it shows as a
   **Quick scan**. If you want to run it again later, **Save as scan** keeps
   the targets and scanner as a saved scan.

### New scan

**New scan** opens a five-step wizard: **What → Targets → Options →
Schedule → Review**. From v0.20.0 you can open any step at any time, also
before the earlier ones are complete. Each step shows whether it is complete or
how many problems it has; **Create** (or **Save**) stays disabled until every
step is valid and names the first problem as a link to its step. Ctrl/Cmd+Enter
creates or saves. A summary beside every step (a bar above the footer on a
phone) shows what will run, the intensity in plain words, whether the scan needs
an approval, how many targets there are, the schedule with its next runs and an
estimate of the jobs per run. An organization that may only scan passively is
offered the Passive intensity only, with one line saying why, and so only
passive tools and workflows.

![The first step of the New scan wizard: name and what to run]({{ site.baseurl }}/assets/images/scanning/new-scan.png)
*Figure: The New scan wizard.*

1. **What**
   - **Scan name** (required), for example "Production Security Scan".
   - **What to run**: a **Single check** (one scanner on the targets), a
     scan workflow (one of your organization's workflows or a system
     workflow, with a preview of its steps), or **Continuous discovery**
     (every day, passive discovery of your root domains, then active probing
     of the assets confirmed since the last run; it saves two scans). It can
     be saved before your first sensor connects: the probing scan then waits
     for a sensor with its tools and runs once one is online, and the result
     says so with a link to the sensors.
2. **Targets**: one targets field holds everything as chips: type or paste
   names, addresses and ranges, or pick assets and asset groups. Below it, one
   readiness line counts the targets, how many are ready and how many are
   blocked; blocked targets are grouped by reason with the fixes ranked best
   first (run on your own sensor, verify the domain, lower the intensity,
   remove). The other options sit in a collapsed section with a one-line
   summary. **Next** stays disabled while no target can be scanned, with the
   reason under it; when only some can, the **Review** step lists the ones
   that will be skipped. On a phone the wizard shows "Step N of M" with a
   progress bar.
   - **Paste or upload a list** reads a pasted list or a `.txt` or `.csv` file in
     the browser, shows the kinds, the repeats and every entry that will not be
     added with the reason, and adds the new ones in one go. Past 20 typed targets
     they show as a searchable list with the scope answer of each. Ranges larger
     than 65,536 addresses, punycode top-level domains and repository references
     are refused with the reason.
   - Pasted targets are checked as you type: domain (`example.com`),
     wildcard (`*.example.com`), IPv4 or IPv6 address, CIDR range
     (`192.0.2.0/24`), URL (`https://example.com`) or host and port
     (`example.com:8080`). Private addresses are scanned only inside a scan
     zone, and localhost may be blocked.
   - A wildcard is expanded at every run to the domain and the names your
     inventory holds under it; the step says how many names that is now.
   - For address ranges, **Address ranges** chooses **Live hosts
     first** (the default when the scan can run it), **Every address**
     or **Known hosts only**.
   - A **Scope check** shows which targets your [scope](03-scoping.md#scope)
     allows; refused targets must be fixed before the scan can start.
3. **Options**
   - **Where it runs**: **Auto** (your organization's sensors first, then the
     shared sensors), **Organization sensors** or **Shared sensors** (public
     targets only; offered only where the organization may use them), and the
     **Scan profile** (the pass/fail rule for the results and the detection
     rules the scan uses; the organization default unless you pick another).
   - **Advanced: job size, timeout and retries**: **Targets per job** (how
     many targets one sensor job scans; smaller jobs spread a scan over more
     sensors), **Max duration (seconds, optional)** (empty: no limit of its
     own, the platform's 24-hour cap applies; 30 seconds to 24 hours),
     **Max retries** (0 means no retry) and **Retry backoff (s)**.
4. **Schedule**
   - **When to run?**: **Run immediately** or **Schedule for later**, with the
     **Frequency** (Once, Daily, Weekly, Monthly), the **Date** (once), the
     **Day** (weekly) or **Day of the month** (monthly; a shorter month runs
     on its last day), the **Time** and the **Timezone**. **Save without
     running** saves the scan to start later.
5. **Review**: everything chosen, and the scan zone each target goes to
   (which can be pinned there). Click **Start scan**, **Schedule scan** or
   **Save scan**. If the scan is saved but cannot start, it stays saved and
   you can trigger it later from **View scan**.

{: .note }
From v0.20.0, a scan runs as far as your tools and sensors support. Creating or
saving a scan or a workflow is no longer refused because a step's tool is not
installed, is turned off, has no sensor, or because no tool provides the step's
capability. When the scan runs, that step is skipped with its reason
(`NO_MATCHING_TOOL`, `TOOL_NOT_INSTALLED`, `TOOL_DISABLED` or
`NO_SENSOR_FOR_TOOL`), the steps that need its results are skipped too
(`DEPENDENCY_SKIPPED`), every other step runs and the run ends **partial**. The
**Review** step shows why a step will be skipped. Only a run in which no step can
run is refused (`NO_RUNNABLE_STEPS`). Scope, intensity, approvals and the
passive-only entitlement still refuse a run as before. The run view shows each
skipped step's reason.

Port scans that name no ports scan the top 1,000 ports. Scans built on a
retired workflow (**Discover**, **Discover + Vuln**, **Web app**) keep
working, but a new scan or copy must use the replacement (**Subdomains**,
**Standard recon**, **Web**); see
[Scan workflows](../scanning/scan-workflows.md#starter-workflows).

When you trigger a scan, the platform may refuse it and say why, with a fix:
for example a target's [scan window](../scanning/scans-and-runs.md#starting-a-run)
never opens, the scan or the organization already has too many runs at
once, or the scope check refused the targets. Once a run has started, a
task can still wait, for example while another task of your organization is
scanning the same hosts: the run page says why
([Why a task waits](../scanning/why-waiting.md)).

### The scan list

The **Scans** tab lists saved scans with their state, type (workflow or single
scanner), schedule and next run, last run and run count.

- Filter by state (**All**, **Enabled**, **Schedule paused**, **Disabled**),
  scan type, schedule and tags; search by name. **Show one-off scans** includes
  quick scans saved as scans.
- A row's menu: **View details**, **Edit**, **Clone**, **Pause** / **Resume**
  (from v0.32.0 only on a scan that has a schedule) and **Delete**. **Edit** and
  **Clone** are also on the scan's page. A
  clone keeps every setting and starts paused; editing a scan's targets
  under scan approvals needs a new approval.
- The headline counts above the list count the same scans as the list
  (archived scans and unsaved quick scans are left out, from v0.32.0).
- A scheduled scan whose saved step settings this release cannot read is taken
  out of its schedule and shows a missed run with the reason "its saved step
  settings could not be read". It still lists and opens, but it cannot be run or
  activated, and an edit is refused until those settings are set again, so it
  never runs with default settings. Other scans run as usual.
- Select several to **Activate**, **Disable** or **Delete** them.
- **Origin** filters the list to scans made by **People** or by the **System**.
  Scans of the **System** origin are the platform's own continuous coverage and
  enrichment scans (see [Managed scans](#managed-scans)). They are also
  listed in their own read-only section, **Managed by continuous coverage**,
  with **View their runs** and a link to the coverage settings.
- Click a scan to open its page (`/scans/{id}`): run statistics (runs, success
  rate, successful, partial, failed, next run), the upcoming runs of its
  schedule, its configuration (scan type, sensor preference, targets per job,
  targets, tags, scan workflow) and its recent runs. **Delete scan** removes the
  scan and its schedule; past runs and findings stay.

### Managed scans

Continuous coverage and automatic enrichment create scans of their own. Such a
scan shows a **System** badge, the banner "Managed by the platform:
continuous coverage" (or automatic enrichment) and **Automatic coverage** as
its trigger. It is read-only:

- There is no **Edit**, **Run now**, schedule, **Take ownership** or **Delete**,
  and the API answers `409 SCAN_MANAGED_BY_POLICY` to any such change, so a member
  cannot reshape or pause the platform's coverage.
- **Clone** reads **Clone as my scan** and makes an ordinary scan that you own.
- A scan you created with the same name as a coverage scan is never adopted or
  rewritten by coverage; coverage creates its own under another name. Scans a
  person created or took over are never managed.
- A run's status carries a note with how many targets were unreachable or
  skipped, for example "3 unreachable", without changing the status.
- What these scans check and when is in
  [Automatic coverage](../scanning/asset-coverage.md).

### Runs

The **Runs** tab (`/scans/runs`) lists the runs of scans, quick scans and
retests. It opens on the runs started by people; the **Origin** filter
(**People**, **System**, **All**) shows the runs the platform starts on its
own (continuous coverage, enrichment), which carry a **Managed by the
platform** badge. While they are hidden, one line says how many runs
continuous coverage started, with **Show system runs** and **Coverage
settings** (`/scans/runs?origin=system`).

![A running scan run in its side sheet: the Overview and Run log tabs, the tasks with their tool, sensor and duration, and the run map of its steps]({{ site.baseurl }}/assets/images/scanning/scan-run.png)
*Figure: A scan run in progress.*

- Filter by status (Running, Pending, Completed, Partial, Failed, Timed out,
  Canceled, Blocked) and by kind, and **Export CSV**.
- Open a run to see its key numbers (findings, tasks, duration), its **Stages**
  (which tool ran which step on which sensor, and which targets were skipped and
  why), its tasks and logs, and its **Timeline** (task events are kept for 30
  days). Jump to the findings it produced from there.
- The task list shows each task's progress and, for a queued task, what it
  waits for; **Why waiting?** explains it
  ([Why a task waits](../scanning/why-waiting.md)). A host a task could not
  check says why, for example **the scan's proxy failed**; names that no
  longer resolve are listed under **No longer resolve** instead of failing.
- The findings figure and **What this run did to findings** update live
  while the run is running.
- A run that has not finished can be canceled (**Cancel run** in the run's
  panel or on its page); in-flight tasks stop at their next heartbeat.

### Scan approvals

See [Scan profiles, windows and approvals](scan-profiles-windows-approvals.md) for the full setup and every message a held scan shows.

How much human approval a scan needs is the organization's **scan approval**
mode (**Off** by default, **On**, or **Strict**; an administrator of the platform
can force a mode), set with its approval rules under **Organization settings › Scanning ›
Scan approval**. When a rule catches a scan, its page shows **Needs approval
before it runs**, with who can approve it and **Submit for approval**; when the
scan changes after an approval, it says **Changed since the last approval** and
asks again. The **Approvals** tab (`/scans/approvals`) is the inbox: filter
**Awaiting approval** or all, see who requested what, which targets and why, and
**Approve** or **Reject** (with an optional note), **Remind** the approvers, or,
when nobody else can decide, approve your own request as the owner with a reason
and a code from your authenticator app. A request is **Awaiting approval**, **Approved**,
**Rejected**, **Withdrawn**, **Expired** or **Superseded**. An **Emergency run**
skips the approval for a limited window: it asks for a reason, confirms your
identity again, is audited as critical and tells the administrators. See also
[Scoping](03-scoping.md#scope).

### Scan workflows

A **scan workflow** chains several scan steps (for example subdomain discovery,
then HTTP probing, then vulnerability scanning) into one repeatable graph with
dependencies between steps. Scans run either one scanner or one workflow. See
[Scan workflows](../scanning/scan-workflows.md).

![The workflow builder: the first steps of a chain on the canvas, each with its key, tool and timeout, and the scanner tools palette]({{ site.baseurl }}/assets/images/scanning/workflow-builder.png)
*Figure: The scan workflow builder.*

**Discovery › Scans › Workflows** (`/scans/workflows`):

- The cards: **Active**, **Total runs** and **Success rate**. Filter **All
  workflows**, **My workflows** or **System templates**.
- **System templates** are built-in, read-only workflows. **Clone** creates your
  own editable copy in **My workflows**.
- **New workflow** opens a three-step form:
  - **Basics**: **Workflow name**, **Description** and **Tags**.
  - **Steps**: **Add step**; for each step choose **What it does** (a
    capability), or start from a specific tool, and optionally set the step key
    and timeout. The platform picks a tool for the capability unless you prefer
    or pin one.
  - **Settings**: the workflow **Timeout (seconds)** (a scan's own timeout
    wins), **Max parallel steps** and **Sensor selection**.
- A row's menu: **View details**, **Open editor** and **Clone**.

**The workflow editor** (`/scans/workflows/{id}`) is a visual canvas:

- Drag tools from the **Scanner tools** palette (search, platform and custom
  tools) onto the canvas; connect steps to create dependencies.
- Click a step to edit its settings in the inspector (or **Remove** it). Every
  step needs a scanner or capability; the editor lists the steps that still need
  one.
- An **Unsaved** badge appears when you have changes; **Save** to keep them.
  Leaving with unsaved changes asks for confirmation.
- System templates open read-only; clone one to edit it.

## Sensors

Scans run on **sensors**: the OpenCTEM scanning component you deploy where your
targets are, or the instance's shared sensors for public targets. **Discovery ›
Sensors** (`/sensors`) lists your fleet with each sensor's health, jobs, version,
tools and zone, and lets administrators **Add sensor** (pick Docker, Docker
Compose, Kubernetes or a Linux service, copy the exact command, and pair: the
sensor makes its own key and you approve it by comparing a fingerprint; an
organization that still allows API keys can install with a key from the same
panel), create **Enrollment tokens** for unattended installs of many sensors,
group sensors into **Scan zones**, and edit, disable, rotate the key of, revoke
or delete a sensor.

![The Organization sensors page with its Sensors, Scan zones, Enrollment tokens and Held results tabs, fleet health, and the sensor list]({{ site.baseurl }}/assets/images/sensors/sensors-list.png)
*Figure: Discovery, Sensors.*

Deploying and operating sensors is covered in [Sensors](../sensors/index.md).

## CI/CD

**Discovery › CI/CD** (`/ci-cd`) shows the CI/CD pipelines that scan your
repositories from GitHub Actions, GitLab CI and other CI systems, their runs and
repository coverage, with guides for GitHub Actions and GitLab CI. The
**Pipelines**, **Runs** and **Coverage** tabs list the pipelines and their CI
runs, each judged by the CI gate; **Connections** decides which pipelines may
send results, **Gate** what fails them, and **Pull request feedback** how the
verdict reaches a pull request. Break-glass is on the **Runs** tab, next to the
run it unblocks. **Connect a CI provider** sits in the page header on every tab
(owners and administrators). A repository that a CI trust names also appears as a scope entry
([Scoping](03-scoping.md#scope)). See
[CI integration](../scanning/ci-integration.md).

![The CI/CD integration page with its Pipelines, Runs, Coverage, Connections, Gate and Pull request feedback tabs]({{ site.baseurl }}/assets/images/scanning/ci/ci-pipelines.png)
*Figure: Discovery, CI/CD.*

## Attack surface

**Discovery › Attack surface** (`/attack-surface`) has one row of tabs:
**Overview**, **Technologies**, **Certificates**, **Web surface**, **Exposures**,
**Lookalikes**, **Changes**, **Page changes**, **Discovery** and **Review**. On a
narrow screen the row swipes sideways. A tab you have no permission for is left
out. **Posture** (`/attack-surface/posture`) is not a tab: **View posture
details** on the Overview opens it.

| Tab | Address | Permission to open |
|---|---|---|
| **Overview** | `/attack-surface` (and **Posture**, `/attack-surface/posture`) | `assets:read` |
| **Technologies**, **Certificates**, **Web surface** | `/attack-surface/technologies`, `/attack-surface/certificates`, `/attack-surface/web` | `assets:read` |
| **Exposures**, **Lookalikes** | `/attack-surface/exposures`, `/attack-surface/lookalikes` | `findings:exposures:read` (and `findings:read`); `attack_surface:scope:read` |
| **Changes**, **Page changes** | `/attack-surface/changes`, `/attack-surface/pages` (see [Page changes](../scanning/easm.md#page-changes)) | `assets:read` |
| **Discovery**, **Review** | `/attack-surface/discovery`, `/attack-surface/review` | `scans:read`; `assets:read` |

The number of decisions waiting shows on **Review**. Clicking an asset on
any of these pages opens its drawer over the list; a modified click (Ctrl or
Cmd) opens the asset page. See also [Attack surface monitoring](../scanning/easm.md).

### Overview

**Overview** (`/attack-surface`) shows what your organization exposes, what to
fix first and whether discovery keeps up.

- One strip of five tiles, each opening the list it counts: **Surface
  assets** (attributed to your organization: confirmed, or found by a rule you
  trust), **Internet-facing assets** (with how many are newly exposed in the
  last 7 days), **New in the last 7 days** (domains, subdomains, addresses and
  certificates first seen; opens **Changes**), **Open exposures** and **Waiting
  for a decision** (opens **Review**).
- **Fix first**: the most severe open external exposures, each with its
  severity, type and asset (the asset opens in its drawer). From v0.26.0 the same
  issue on many assets is one row with the latest asset and a **+N more** link to the
  exposures narrowed to that issue. **All exposures** opens the exposures list.
- **Discovery**: **Found, not yet decided** (with how long the oldest has
  waited), **Discovered, passive only until in scope**, **Dependency or monitor
  only**, **Domains watched in CT logs** (with how many fail) and **Oldest CT
  check**. **Decide N** opens **Review**.
- **Monitoring settings** (button on the Discovery card) opens the settings in a
  drawer; administrators can change them there:
  - Turn **Certificate Transparency discovery** and **DNS checks** on or off,
    choose **How often** they run (every 6, 12, 24 or 48 hours, or weekly;
    never more often than every 6 hours) and **Run now** (at most once per 15
    minutes).
  - The same card switches **Automatic enrichment** (every new asset in your
    scope gets DNS records, domain registration and the network owner of its
    addresses, from public lookups only), **Certificate checks of lookalike
    domains** (not from v0.36.1), **Network lookups**, **Screenshots of web assets** (off by
    default; kept for 30 days) and the **Weekly digest** (see
    [Changes](#changes)).
- **Posture**: a card with the grade of your external attack surface from A to
  F; it opens [Posture](#posture).
- **Asset breakdown** (by type, with how many are exposed; each row opens the
  inventory for that type) and **Recent changes** (**View all** opens
  **Changes**).

The list of every internet-facing asset, `/attack-surface/external`, still
opens by its address, with filters, **Export**, **Scan this page** and **Add
asset**; the overview opens the inventory instead.

**Continuous Certificate Transparency monitoring.** Besides scans, the platform
watches public Certificate Transparency logs (crt.sh, with Cert Spotter as a
fallback) for your domains: domain assets, verified domains and domain scope
entries. From v0.21.0 the lookups run on a platform (shared) sensor of the
installation, never on the platform itself; without such a sensor the monitoring
is off and the settings say why. It reads public data only, uses no credentials and
is protected against requests to internal addresses. Each run it raises exposure events for new
subdomains (`subdomain_discovered`) and for certificates that are expiring
within 30 days or recently expired (`certificate_expiring`,
`certificate_expired`); see [Exposures](05-exposures-and-findings.md#exposures).
New names also join the inventory at once: confirmed when they sit under a
permanent scope entry, otherwise as *discovered* (unless **Review
discovered assets first** is on). A name that resolves to an address you put out
of scope as a dedicated address is skipped, and gets no Certificate Transparency
evidence. DNS checks run right after and flag dangling CNAME or NS records and
weak email security. The platform operator can turn monitoring off or change its
default interval (24 hours) for the whole installation.

### Posture

**Posture** (`/attack-surface/posture`) grades your external attack
surface from **A** to **F**, for the organization and for each root domain. It
needs `assets:read` and the **Attack surface** module.

- The grade is a score from 0 to 100: A is 90 and above, B 80, C 70, D 60 and F
  below 60. With no surface asset in your view there is no grade; the page says
  so and never shows an A by default.
- **What takes points away** lists six categories, each with a maximum share
  of the 100 points: vulnerabilities (35), hijackable subdomains (15), exposed
  services (15), misconfiguration (15), cloud storage (10) and suspicious
  activity (10). Next to each is the score you would have once its issues are
  fixed. A category never takes all of its maximum, so fixing any issue raises
  the score.
- **How the score works**: every open issue on a surface asset has points
  by severity (critical 10, high 5, medium 2, low 0.5; a known exploited CVE
  counts double), multiplied by the asset's criticality (critical or crown jewel
  2, high 1.5, medium 1, low 0.5). A large estate is not graded F for its size.
- **Fix plan** lists the most effective fixes first, until the grade reaches the
  next one, with the score after each step. From v0.26.0 the score and grade show
  only on the step that changes them, and a long plan shows its first 8 steps with
  **Show more**.
- **Risk reduction by asset criticality** shows the share of all points on
  assets of each criticality and the score points that fixing them would add.
- **Root domains** scores each root domain on its own assets, worst first;
  select one to see its posture. Addresses and issues that belong to no asset
  count in the organization's score only.

The figures are computed ahead, not when you open the page. **Refresh
schedule** sets how often: manually, every hour, every 6 hours (the default) or
daily; it needs `settings:write`. **Recalculate now** (needs `assets:write`) can
run once every 5 minutes. The page shows when it was computed, when it refreshes
next and **Out of date** when a refresh failed. The figures cover only the
assets you can see; issues without an asset are counted for people who see the
whole organization. A **Posture** widget (`surface.posture`) is available for
dashboards.

### Technologies

**Technologies** (`/attack-surface/technologies`) lists what your
external assets run, one row per technology and version. It needs `assets:read`
and follows your data scope.

- The strip counts **Technology versions**, **With known CVEs**, **Known
  exploited** and **Version unknown**; click one to filter the table.
- Columns: **Technology** (with its vendor), **Version**, **Category**,
  **Assets**, **CVEs** (how many the platform knows for that version, with the
  top CVE and its CVSS score, or **None known**), **Exploit** (**Public
  exploit**, or known exploited), **Active alerts** (open emerging-threat
  alerts about those CVEs) and **Last seen**.
- Search by technology, version or vendor, filter by **Category** and
  **Version** (**Version known** or **Version unknown**), sort on any column, and
  **Export CSV**.
- The **Assets** count opens the inventory filtered to that exact version; for
  a row whose version the tools could not tell, to the assets with no version.

Technologies come from the HTTP probe and other fingerprinting tools, and from
[detection rules](../scanning/easm.md#detection-rules) that read the web content
a scan already fetched. A probe's CPE name fills the vendor.

### Certificates

**Certificates** (`/attack-surface/certificates`) lists the TLS
certificates found on your external assets, with who they were issued to, who
issued them and when they expire.

- The cards: **Certificates**, **Expired** and **Expiring in 30 days**; the
  last two filter the table.
- Columns: **Issued to**, **Fingerprint (SHA-256)** (**Copy fingerprint**),
  **Issuer**, **Issued on**, **Expires on** and **Detected**, and a status
  per row: **Expired**, **Expiring soon**, **Valid** or **Unknown**, computed
  when the page loads. Self-signed and wildcard certificates are marked.
- **Search subject, issuer or fingerprint**, filter by **Status**, and
  **Export CSV**.

It needs `assets:read`, and lists only the certificates in your data scope.
Certificates appear once a scan of your external assets reads them. The names
in a certificate (its alternative names and subject name) also become candidate
subdomains when they sit below one of your domains; see
[Names from certificates](../scanning/easm.md#names-from-certificates).

### Web surface

**Web surface** (`/attack-surface/web`) shows what your web origins
serve: endpoints, their parameters (names only), the same path across origins,
and what changed.

- The cards: **Endpoints**, **Sensitive, no auth**, **Excluded, untested** and
  **Sensitive and untested**.
- The views: **Origins**, **Endpoints** (filter by method, kind and sensitive
  only), **Path patterns** and **Changes** (appeared, gone, status or auth
  changed, new parameter).
- An endpoint under a scope exclusion shows **Never tested** with a link to the
  exclusion.
- Endpoints are labeled at ingest from their file extension (backup,
  config, archive, database dump, source, log) and when they hold a password
  form (login).
- A new or changed in-scope endpoint that answers 2xx on a path of the
  sensitive-path catalog is verified by a template, within a daily budget of
  100 endpoints per organization, non-intrusive checks only, and never on an
  excluded path. A finding is filed only from a template hit.
- **Changes** and the weekly digest include a new sensitive path, a lost
  authentication and a new sensitive parameter. A critical new sensitive path
  and a lost authentication also alert at once, once per alert.

Web surface fills in when a scan workflow with a web crawl step runs. The
origins come from the HTTP probe: each probed origin is its own asset, named
by its URL (`https://app.example.com`, `http://203.0.113.7:8080`), next to
the subdomain or address it runs on.

### Exposures

**Exposures** (`/attack-surface/exposures`) lists every exposure
of the external surface with the asset it is on. It needs `findings:read` and
`findings:exposures:read` and the **Attack surface** module, and follows your
data scope; an exposure that belongs to no asset is visible to callers with
access to all assets only.

- It opens on open exposures (**Active** and **In progress**) of monitored
  assets. Clear the **Status** and **Asset monitoring** filters to see resolved
  exposures or assets that are not monitored.
- The strip counts **Exposures** and each severity; the **By type** row counts
  by display category, and both filter the table. Each exposure has one display
  category: **Exposed ports**, **Hijackable subdomains**, **Email security**,
  **SSL/TLS issues**, **Certificates**, **DNS changes**, **Lookalike domains**,
  **Leaked credentials and data**, **Exposed web interfaces**, **Exposed APIs**,
  **Exposed AI services**, **Exposed cloud storage**, **Public code
  repositories**, **Web application security**, **Identity** and **Other**.
- Columns: **Exposure** (a one-line summary such as "Port 6379 (Redis) is open
  to the internet"), **Asset** (with its monitoring state and **Primary asset**
  when it is one of your root domains), **Severity**, **Status**, **First seen**
  and **Last seen**.
- **Group by asset** shows one row per asset with its **Highest severity** and
  **Exposures**; **Exposures** switches back. Filter by **Status**, **Asset
  monitoring** and **Primary assets**, search an exposure or asset, and **Export
  CSV**.
- The row menu moves an exposure through its states: **Start progress** (state
  **In progress**, still open) and **Stop progress**, **Resolve**, **Accept**,
  **False positive** (these two need approval rights) and **Reactivate**.
  Automatic resolutions (a closed port, a rejected name, a DNS check that
  passes) also resolve in-progress exposures.
- **Change severity** (row menu, or the severity cell; needs `findings:severity`
  and `findings:exposures:triage`) sets the severity your team works with, with
  a required reason. The severity the scan reported stays recorded, later scans
  do not change your decision, **Use the reported severity** removes it, and
  the change is audited as `exposure.severity_changed`.

API: `GET /api/v1/attack-surface/exposures`, `/stats` and `/assets`. See also
[Exposures](05-exposures-and-findings.md#exposures).

### Lookalikes

**Lookalikes** (`/attack-surface/lookalikes`) finds domains that others
registered to imitate yours, without contacting them: DNS lookups only, daily for
registered lookalikes and weekly for the rest.

- Under **Watched domains**, **Watch a domain** takes one of your root domains
  (a permanent domain scope entry or a verified domain). Each watch has **Monitor**
  on or off, **Candidates to check** (10 to 1000) and the **Kinds of lookalikes**
  to generate (omitted or doubled letters, swapped letters, neighboring keys, a
  hyphen, look-alike characters, bit flips, another ending; none selected means
  all). **Stop watching** resolves its open lookalike exposures.
- **Registered lookalikes** lists the names that exist, with whether they have
  addresses or receive mail (mail servers make phishing more likely). Decide each: **Ours or benign**, **Not a threat** or
  **Taken down**; the states are **To review**, **Ours or benign**, **Not a
  threat** and **Taken down**. An open lookalike is an exposure
  ([Exposures](05-exposures-and-findings.md#exposures)).
- Lookalikes are checked through DNS only today: their certificates are not looked
  up. Before v0.36.1 the Monitoring settings showed a **Certificate checks of
  lookalike domains** switch that had no effect.

### Changes

**Changes** (`/attack-surface/changes`) lists what changed on
your external attack surface: new and removed hosts, opened and closed ports,
new or expiring certificates, DNS changes (including dangling DNS), technology
changes and new exposures, newest first, for the assets you can see. Filter by
**Change kinds** and by time window; **Show older changes** pages back. Once a
week the administrators and the notification channels that receive attack
surface events get a **Weekly digest** of these changes (the day and hour are
set in the Monitoring settings; a week without changes sends nothing).

### Discovery

**Discovery** (`/attack-surface/discovery`) shows the coverage work of
your organization in four stages: **Asset discovery**, **Exposure scan**,
**Validation & scoping** and **Technology discovery**. It needs `scans:read` and
access to all of the organization's assets (without it the page answers 403
`DISCOVERY_FULL_DATA_REQUIRED`).

- Each stage shows its status (**Idle**, **Running**, **Paused** with the
  reason, such as **A wordlist is missing**, **No sensor can take the run** or
  **Automatic coverage is off**, or **Failed**), **Last run**, progress ("N of M
  checks covered"), the covered count of each capability it runs, and a line on
  what the stage does.
- The strip shows **Stages running**, **Daily budget used** (checks started in
  the last 24 hours against the daily coverage budget) and **Assets in last
  auto-validation** (assets whose attribution the latest Validation & scoping
  run decided on its own). **Refresh** reloads and **Export CSV** saves the
  stages.
- **Run** on a stage, or **Run all**, makes the stage's covered, due and failed
  checks due now; the coverage loop plans them on its next pass, through your
  scope rules and the daily budget. Paused, blocked and queued checks are left
  alone. A stage can run once a minute; running is refused while automatic
  coverage is off or the day's budget is spent. It needs `scans:write` and
  `scans:execute`, and is audited as `easm_discovery.run`.
- **Abort all** cancels the organization's active coverage runs and tells their
  sensors to stop; your own scans are not touched and automatic coverage keeps
  its schedule. It needs `scans:write` and is audited as
  `easm_discovery.aborted`.
- **Your networks**, under the stages, lists the AS numbers and organization names
  discovery looks up ([Networks](03-scoping.md#networks)).

See [Automatic coverage](../scanning/asset-coverage.md).

### Review

**Attack surface › Review** (`/attack-surface/review`) collects the decisions that
still need a person, in the same work list as Assets › Needs attention: the
decisions on the left, the selected one's rows beside it. Confirming a name or
address as yours adds its exact scope entry; addresses are never added because
a name points at them. Decisions with nothing to do are named in one **All
clear** line.

- **Addresses behind your names**: the addresses your in-scope names resolve
  to. Adding them scans every port of those addresses; a name never makes an
  address yours, so add only addresses you know are yours. They are grouped
  by network: **Your prefix** (with **Add range**), **Your network**, a known
  network, or a /24 or /48 block when the network is not known yet; each
  group shows its count, the names behind it and its evidence, with **Add N
  addresses** and **Not ours**. Select addresses across groups for **Add
  selected**, or use **Add all**; every action lists what changes before it
  runs, and has an **Undo**. **Is this network yours?** is asked once per
  network: **Yes** records it as a network seed (its strong addresses are then
  added automatically, through your approval rules), **No** marks it not yours
  and is not asked again. Shared addresses (CDN, edge, hosting, provider,
  another organization's network) are listed under **No decision needed**; one
  can be added with **Add to scope anyway**. See
  [Decisions](../how-it-works/attack-surface/decisions.md#one-decision-per-network).
- **Names outside every entry**: a table of suggested rules (the rule, the
  names it decides, why they may be yours, its strength) with **Accept as
  rule** and **Reject as rule**; each shows exactly what changes first.
- **Confirmed, not in scope**: assets you confirmed that no scope entry
  covers, so scans skip them. Select some and **Add to scope**, or **Add all**
  from the head of the list; the dialog lists the exact entries.
- The names waiting for a decision, one entry per reason they were found
  (under a verified domain, under a domain you listed, a target you scanned,
  found by one of your scans, named in a TLS certificate, under a scope
  entry), then **All waiting names** and **Not ours**. Each is a table with
  the state, confidence, why the name may be yours, the scope entry that
  covers it (or **Add to scope**) and how long it has waited.
- Decide a row from its menu, or select rows and use **Decide** in the bulk
  bar: **Ours**, **Watch only**, **Ours, on third-party infrastructure** or
  **Not ours** (needs the assets write permission). **Not ours** asks first
  with the number of names. To undo, open **Not ours** and decide the name
  again.
- Old links still open the right list: `?all=1` opens **All waiting names**,
  `?tab=rejected` opens **Not ours**. Below 1440 px wide the list is the page and a
  decision opens on its own with a back arrow.

{: .note }
From v0.20.0, an address joins scope only when a person adds it from its
network group, or automatically after you answer **Yes, it is ours** for its
network and the evidence is strong (through your approval rules). Addresses of
third parties are left out of **Add selected** and **Add all** unless you tick
them. The built-in list of published edge
ranges now covers more CDN, WAF and front-end providers, so their addresses
are listed under **No decision needed**: a scope entry on a CDN edge would scan every
customer of that edge, and names served by those edges get only the web ports.

Discovered names join the inventory without waiting here, unless **Review
discovered assets first** is on in the scope policy
([Scoping](03-scoping.md#scope-policy)). The same decisions are available on an
asset: see [Decide monitoring](#decide-monitoring-on-the-assets-list).

### Import recon results

**Import results** on the findings page also reads a ZIP of a reconFTW
results directory as one unit: subdomains, addresses, ports, live web
services, URLs (as endpoints) and nuclei results join into one report.
Preview first: it lists the hosts outside your scope, the files skipped on
purpose (people and credential data, screenshots) and the files that are not
recognized. Hosts your scope entries do not cover wait as candidates for
review and are never scanned; findings on them stay visible with the tag
`candidate`. A recon import never closes findings.

## The asset inventory

**Discovery › Assets** has four tabs: **Inventory**, **Needs attention**,
**Groups** and **Activity**.

### Inventory

**Inventory** (`/assets`) opens on the full, filterable list of assets.

![The asset inventory: the Inventory, Needs attention, Groups and Activity tabs, the health line beside the total, the Asset views filter, and each asset with its risk, scope, monitoring, criticality and open findings]({{ site.baseurl }}/assets/images/user-guide/assets-inventory.png)
*Figure: The asset inventory.*

- The first token of the toolbar is the open **lens** with its count. Its menu
  lists **All assets**, then **External surface**,
  **Applications**, **Cloud & infrastructure**, **Containers & Kubernetes**,
  **Code**, **Identities**, **Data** and **Network**, each with its count
  (`/assets?lens=external_surface`). Lenses with no asset are hidden, and
  **Other** collects assets whose type belongs to no lens. Counts cover only
  the assets you can see. Before v0.35.0 the lenses were in the sidebar.
- Archived assets are not in the list until you filter by the status
  **Archived** (from v0.35.0). Their findings are kept.
- On **All assets** with no filter, the first line also shows the
  inventory's health from 768 px wide: how many assets miss details, how
  many miss a link, how many possible duplicates wait for review and how
  many were not seen lately. Each figure opens the list that fixes it, and
  figures at zero are left out. They cover only the assets you can see.
- Every active filter is a chip under the search box ("Criticality:
  Critical, High"); click its **×** to remove it. **Add filter** (or the `f`
  key) lists the filters by group with a search box; pick one and tick its
  values, and the list follows as you tick. The asset type is one of these
  filters (**Type**, with the types of the open view and their counts). On a
  phone or a narrow window, **Filters** opens the same filters in a sheet.
- Search by name, description or alias. The filters narrow by signals
  (crown jewel or not, has findings or not, not seen for 30+ days or seen
  recently), names that no longer resolve (`resolution=not_resolving`), tags, **Technologies** (what probes fingerprinted on the assets: web
  servers, frameworks and CMS, languages and runtimes, JavaScript libraries, CDN,
  hosting, WAF, analytics and security headers; pick a **Category** or search a
  **Technology**), **Scope status** (**In scope**, **Not in scope (passive
  only)**, **Out of scope**, **Internal**) and **Found by**. **Views** offers
  saved filters, among them **Not in scope (passive only)**, **Discovered**,
  **Out of scope** and **New since last visit**.
- <a id="filter-by-ip-address-or-range"></a>**Filter by IP address or range.** The **IP** filter (in the
  search box: `ip=10.0.0.0/8`; also `GET /assets?in_cidr=`) takes an address or a CIDR range, IPv4 or
  IPv6. An asset matches when its name or any address it has is inside the range: the name of an IP
  address asset, and the recorded addresses (`ip_addresses`, `private_ip`, `public_ip`) of hosts and
  network devices, so a host named `web01.example.com` is found by the address it reports. The
  addresses a domain, subdomain or service resolves to or listens on do not count; use the **Domain**
  filter for everything that belongs to a name. The findings address filter and the `in_cidr` rule of a
  [group that updates itself](groups-that-update-themselves.md) use the same condition, so a group
  holds what the list shows. After an upgrade to v0.23.0 the addresses of existing assets are copied in
  the background ([upgrade note](../operations/upgrade.md#from-v022-to-v023)). From v0.26.0 a range is at most a /8 of IPv4 or a /32 of IPv6 (wider ranges
  such as `0.0.0.0/0` are refused with `400`), and one filter holds at most 50 addresses or ranges.
- The list includes what discovery found. Names awaiting a decision and
  names marked not yours are hidden; the chip **Confirmed assets only** says so, and
  its **Show** lists every name (the chip then reads **Every name, including
  awaiting review and not ours**).
- From v0.36.1 assets that are not yours, retired or archived are hidden too.
  The page says how many and why, and **Show** brings them back. An asset that
  is only **Do not scan** stays, with that label. See
  [What leaves the lists](../scanning/scope.md#what-leaves-the-lists).
  From v0.36.4 an archived or retired asset that is
  [seen again](../scanning/scope.md#archived-or-retired-but-seen-again) is back in
  the list with a label, and you choose **Keep hidden** or **Bring back**.
- The scope chip of a row reads **In scope** only when a scope entry covers the
  asset (from v0.32.0, the same rule as the asset's page and the scan dispatcher;
  `triage.scope_status` on `GET /assets?with_triage=true`). Otherwise it reads
  **Not in scope** (its tooltip says whether scans still reach the asset under
  your setting for assets outside scope), **Excluded** or **Internal**.
- **Add asset** and **Edit** check a typed name against the type (from
  v0.32.0): a host name for a domain or subdomain, an address for an IP address,
  a web address for a website, an HTTP service or a discovered URL, `host:port`
  for an open port, and a real range for a network written as one. What is wrong
  shows under the field and nothing is stored (`POST /assets` and
  `PUT /assets/{id}` answer 422 `VALIDATION_FAILED`). Letter case, a scheme, a
  port or a path around a host name and a trailing dot are still cleaned up;
  free-text types (host, application, API, repository and others) take any
  name; an edit that keeps the stored name is never refused; and scanners,
  sensors, connectors and imports keep every name they report.
- Rows are one line. A long name is cut in the middle so both ends stay
  readable, and the copy button next to it copies the full name. A certificate
  shows its subject name, with its stored name (often a fingerprint) below and
  its other names, issuer and expiry in the tooltip.
- Columns: name, type, service facts, criticality, exposure, internet-facing,
  owner, risk, findings, last seen, labels (off by default; turn it on under
  **View**), **Monitoring** (see below) and **Scope** (**In scope** when a
  scope entry covers the asset). The scope labels say "passive only" for
  assets no entry covers; such an asset gets what **Scan unclassified
  assets** allows, low-impact checks by default
  ([Unclassified assets](../scanning/scope.md#unclassified-assets)).
- Select rows for bulk actions (they need `assets:write`): **Assign owner**
  (a user or group, with an ownership role), **Set criticality**, **Add tag**,
  **Add to unit**, **Add to service**, **Mark out of scope** (why: **Not ours**,
  **Retired** or **Do not scan**; up to 200 at once, with **Undo**) and
  **Archive** (up to 100 at once; hides assets from the default list; it does not change
  scanning). See [Put out of scope](03-scoping.md#put-out-of-scope).
- Click an asset to open its details.

**Category view.** Switch to **Category view** (`/assets?view=categories`) for
the overview by lens: one card per lens with its total and its asset types
with their counts, each a link into the filtered inventory, and what needs
attention: **new this week**, **unowned**, **high risk** and **awaiting
review**. A lens with no assets says how to discover them, and **Other**
holds assets whose type belongs to no lens. With no assets yet, it shows **No
assets discovered yet** with **Run a discovery scan** and **Open scope**. When
the correlator finds likely duplicates, an alert with **Review** appears here
(see [Possible duplicates](#possible-duplicates)).

Each asset is also described along further axes: **Criticality** (Critical,
High, Medium, Low), **Zone** (Internal, External, Cloud, Partner, Vendor, Shadow
IT: the network zone, not the scan scope), **Exposure** (Public, Restricted, Private, Isolated, Unknown:
how reachable it is from the internet) and a **Risk score** (0 to 100, from
criticality, exposure and findings; see
[Risk scoring](06-prioritization.md#risk-scoring)). A scan, a CI run, an uploaded file or a feed can
raise an asset's exposure but not lower it (from v0.35.1): only a person, an integration or a trusted
collector can.

#### Decide monitoring on the assets list

Every asset has one **Monitoring** state, derived from its ownership decision,
scope and activity: **Monitored** (the platform watches it), **Not monitored**
(kept for reference, or no scope entry covers it and unclassified assets are not
scanned), **Pending decision** (someone needs to decide whether it is yours),
**Unvalidated** (found by discovery with too little evidence that it is yours),
**Irrelevant** (marked not yours), **Inactive** (inactive or archived) and **Out
of scope** (yours, but excluded from scanning). Filter by **Monitoring**, and by
**Primary assets** (the domain assets named like the root of a permanent domain
scope entry or a verified domain).

With `assets:write` the state in a row is a menu: **Ours**, **Watch only**,
**Ours, on third-party infrastructure**, **Not ours**, or **Undo the decision**,
each with a line on what it does (the one in force is not offered). A pick
records the same ownership decision as the asset page and is audited; confirming
a domain or address adds its exact scope entry, unless your organization turned
this off or uses Strict scan approval. Without the permission the state is
plain text.

### One asset type

Every asset type is a filter of the inventory: pick it under **Add filter ›
Type**, or open a link such as `/assets?types=host` (`&sub_type=` for a sub-type, for
example IAM users). With one type selected, the list becomes that type's
page:

- The header names the type, and the columns after the name are the type's
  own (for example DNS for a domain, ports for an IP address, issuer and
  validity for a certificate). **Add filter** adds the type's properties.
- **Add {type}** (needs `assets:write`) opens a form built from the type's
  fields, and **Export** writes the list as CSV: every match, up to 50,000. The file
  name and the page say so when it stops there.
- A scannable type shows, per row, whether scans can reach the asset.
- A row's menu holds the type's actions (for example **Sync from source** for a repository, **Copy
  IPs**, **Copy name**), **Edit** and **Delete**. An asset with findings is not
  deleted: the message offers **Archive** instead, which keeps the finding
  history and can be undone with **Undo**.
- From v0.36.4 deleting an asset can be undone too: the message after it offers
  **Undo**, and `POST /api/v1/assets/bulk/reactivate` (`assets:delete`, at most 100
  assets) works until the asset is purged after 30 days. The asset returns with its
  relationships, groups, owners, access, services and components. Links whose other
  end is gone are left out and counted, and people who left or are suspended do not
  get access back. A member with a limited data scope can restore only what they
  deleted themselves. Assets deleted before the upgrade cannot be restored.

The add and edit form sets the type's fields, the **Criticality**, **Zone**,
**Exposure**, the **Business impact (CIA)** ratings (see
[Scoping](03-scoping.md#how-business-context-raises-criticality)), an **Owner
reference** and, for some types, the group.

**Lowering an asset's risk needs a reason, and sometimes approval.** Raising the
**Criticality** or **Exposure**, or setting the crown-jewel flag, applies at once.
Lowering the criticality, marking an internet-facing asset isolated or removing the
crown-jewel flag drops the priority class of the findings on the asset, so when
that would move an open P0 or P1 finding to a lower class the edit dialog shows
the impact (how many open findings move, and how many from P0 or P1), asks for a
**reason** and then follows the organization's approval policy and level, the same
one as a false positive (**Organization settings › Organization › Approval rules**):

- A person the policy lets decide alone is applied at once and audited at high
  severity.
- Otherwise the lowered fields are held and the dialog shows "waiting for
  approval" while the rest of the edit applies. The requester and the asset's
  owners never approve; an approver (permission `findings:approve`) decides
  through the API for now (`POST /assets/{id}/risk-requests/{request_id}/approve`
  or `/reject`), and the requester can cancel. The console has no approval banner
  on the asset page yet.
- A lowering that drops no open P0 or P1 finding applies as before. In the
  inventory, **Set criticality** on several assets decides each asset the same
  way: an asset that needs a reason or an approval is reported as failed.

### Asset details

Clicking an asset in a list opens its detail panel (a drawer; the expand icon in
its header, or **Open full page** in the row menu, opens the same details as the
full page `/assets/{id}`):

![The detail drawer of the subdomain www.example.com: state and scope badges, Key facts, risk, scope and scanning, ownership and exposure]({{ site.baseurl }}/assets/images/user-guide/asset-drawer.png)
*Figure: The asset drawer.*

- The header shows the asset's state with the scan-scope answer next to it
  (**In scope**, **Not in scope** (passive only), **Excluded**, **Not ours**,
  the same answer the inventory's **Scope** column and the scan gate give),
  its classification, a **Control plane** badge when it is one, the named
  **Criticality**, **Exposure** and **Zone** badges ("Criticality: Medium",
  "Exposure: Public", "Zone: Internal"; the zone is the network zone, not the
  scan scope) and its CIA ratings, with **Edit** and **Delete**.
- **Overview** opens with **Key facts**, then **Technologies** (what runs on
  it, by category, with **View all**), the risk summary (**Why this score?**
  unfolds the factors of the risk score and the open findings that drive it),
  the **Scope and scanning** card, ownership, the description, exposure,
  discovery, **All properties** and **Related assets**.
  - **Key facts** shows what matters for the asset's type: for a domain or
    subdomain what it resolves to (every address), its CNAME, hosting (ASN
    and network owner), HTTP server header, TLS with version, technologies
    with versions and DNS records as a table; for an IP address its network
    owner, reverse DNS, location and open ports; for a service its endpoint,
    product, TLS and HTTP response; for a certificate its subject, every
    alternative name, issuer, validity and key; for a host its operating
    system, addresses and hardware; a repository and a cloud storage
    resource show their own facts. A long list shows its first values and a
    **+N** button that opens the full list with **Copy all**.
  - **Edge labels.** A name or service served through a CDN or edge
    provider shows **Behind** *provider*; an address that belongs to one
    shows *provider* **edge** (or **hosting**, **shared**), and its ports
    are **Provider ports**. With scope write, click the label on the address
    to **Add to out of scope** ([Edge addresses](03-scoping.md#edge-addresses)).
  - **Ports on resolved addresses** (a domain or subdomain): the open ports
    of the addresses the name resolves to, with the address, service,
    product, version and last seen time. Addresses outside your data scope
    are only counted.
  - **Web** (a web origin: an HTTP service or website): the site's paths as a
    tree on one side and the detail of the selected path or endpoint on the
    other. The top of the tree holds the site summary (sensitive paths that
    answer without sign-in, paths never tested, security headers and cookie
    flags). **Parameters** and **Changes** open from the toolbar. On an endpoint
    you can open its finding, retest its open findings (needs the verify
    permission) and list the other assets with the same path. See
    [Web monitoring](../how-it-works/attack-surface/web-monitoring.md).
  - **Scope and scanning** says whether scans can reach the asset and why
    ("In scope through the scope entry *.example.com"; **Why** opens the
    ownership panel), with the actions you may take: **Scan now**, **Add to
    scope**, **Mark out of scope**, and **Confirm and allow scanning** for a
    name that resolves only through a wildcard DNS record. Each action is
    hidden without its permission.
    A certificate has no address of its own, so a scope entry cannot match its
    fingerprint. Its card judges the certificate by the endpoints that served
    it: "In scope because *host* serves it and the scope entry *pattern* covers
    that endpoint" when one of them passes the scope check, or "Held because
    *host* is *reason*" (third-party infrastructure, a wildcard DNS name, not
    covered by a scope entry, marked not yours, held by a platform guardrail)
    with a link to the endpoint. With no known endpoint there is nothing to
    scan. Endpoints outside your data scope are not named. The card also says
    whether the certificate is yours (a name in it is under one of your domains
    or a verified domain) or a third party's. Ownership never authorizes a
    probe, and a certificate never brings its endpoint into scope.
  - **All properties** is folded until opened, with a search. Record lists
    (DNS records, open ports) read as tables, and dates as local dates.
  - **Related assets** lists one line per kind of relationship, with its
    count and the first related assets; **View all** opens **Relations**
   .
- **Owners**: **Add owner** with a role (Primary, Secondary, Stakeholder,
  Informed, Regulatory), and the direct access grants.
- **Timeline**: what changed on the asset, and when (a value or the source that
  decides it).
- **Relations**: the related assets, grouped by relationship and
  read from this asset in plain words: **Resolves to** and **Names that resolve here**,
  **Alias (CNAME) of**, **Exposes**, **Serves certificate**, **Runs on** and
  **Hosts**, **Part of**, **Depends on** and **Used by**, and so on. Each
  group shows its count and its first assets, most critical first, and
  **Show all** pages through the group with a name search. Each related asset
  shows its criticality, **Internet-facing** when it is public, its state
  when it is not active and **Control plane** when it is one, and each link says who recorded it (**Scanner**, **Import**, **Added by
  hand** or **Inferred**), with **low confidence** when it applies and when a
  scan last reported it ("not seen for N days" once it is stale). Related
  assets you cannot access are never shown, only counted ("2 related assets
  you can't access").
  **Graph** draws the asset and up to 30 of its relationships. The list is
  the complete view of every link. Related assets you cannot access are
  counted, never drawn.

  {: .note }
  From v0.20.0 the graph draws the **neighborhood** of the asset instead:
  the assets up to **Hops** 1, 2 or 3 away (2 by default), in both
  directions, and the 30-relationship limit is gone. Where the asset comes
  from is always drawn and named above the graph (**Where this asset comes
  from**): an address shows the name that resolves to it and the domain that
  contains that name. The root is at the top, the asset in the middle, and
  what it exposes below. More than 8 related assets of one kind are grouped
  into one node ("10 assets"); select it to see its first five members by
  name and type (each opens the asset, "and N more" for the rest, only assets in your
  access) and choose **Show all** (or **Show 50**) to draw them. Select any asset (click it, or use the arrow keys and
  Enter) to **Open asset** or **Show related assets** from it. Related assets
  you cannot access are counted on the asset they hang off ("2 outside your
  access"), never drawn or walked through. **Full screen** on the graph (or
  the `f` key) opens the same graph, with the same hops, opened groups and
  selection, over the whole screen, for the relationships graph and for the
  attack-path graph; **Escape** returns to the side panel. The API is
  `GET /api/v1/assets/{id}/neighborhood`, limited to 300 nodes.
  **Add relationship** picks the **Relationship type** and one or more
  **Target asset** entries, with an optional description, **Confidence**,
  **Impact Weight** (1 to 10) and the **Control-plane dependency** flag.
  Relationships can be edited or removed from a related asset's menu.
- **Technologies** (when probes fingerprinted any): each technology with its
  category, version, confidence, source and first and last sighting.
- **Software**: what the asset runs (from SBOM uploads of CI, service and
  version detection scans, or an endpoint sensor), matched against known CVEs,
  with the severity counts of each version. A name that matches no product the
  vulnerability feed knows is marked **No CPE match: CVEs not checked**. An
  operating system build that its vendor patches in place (a Linux distribution
  kernel, for example) is marked **Vendor build** (from v0.35.0): its version
  number does not tell which fixes it has, so its CVEs come from the scanner's own
  checks and the vendor's advisories.
- **Services** (on the asset's page): its ports and services. People who may
  change assets can add one with **Add service**.
- **Findings**: the asset's findings.
- **Details**: ownership and scope (with "Is it yours?" when you can decide it),
  **How we found this** (see below), which source decides each attribute, **Data freshness** (when DNS records,
  the web service, ports, the TLS certificate, the registration and the network
  owner were last observed, and when a name last resolved), **Coverage** (for
  each check this kind of asset needs: its state, why it was skipped, when it
  last succeeded, and whether it is a gap; a check that could not run on the
  scanner side shows **Not checked**, never **Failed**; see
  [Automatic coverage](../scanning/asset-coverage.md#the-coverage-section-of-an-asset)), timeline, technical details and **Identity history** (the merges that
  formed this asset).

![The page of an asset: its type, criticality and exposure chips, the tabs, its risk by severity, the next steps, and its score, status and tags on the right]({{ site.baseurl }}/assets/images/user-guide/asset-detail.png)
*Figure: Asset details.*

**A repository's page** (from v0.36.4):

- **Overview** counts the open findings of the whole repository, and each figure opens
  the list it counts. "No critical or high severity findings" is said only when the
  default branch was scanned; otherwise the page names what was not scanned.
- **Branches** lists the default branch first and up to 100 branches. A branch that was
  never scanned has no count.
- **Components** shows the packages in use and how many have an open finding.
- **Activity** shows the recorded changes of the repository, who or what made them and
  when.
- **Settings** no longer shows branch protections and a fixed list of scanners, because
  nothing reads these values. A repository can be archived there.
- The [default branch](../scanning/ci-integration.md#branch-findings) is shown only when
  it is known, and can be set on this page.

**How we found this** (on **Details**, in the drawer and on the asset page)
shows the **Method** (the discovery source: **Certificate logs**, **Passive
sources**, **DNS brute force**, **DNS**, **Web crawl**, **Sensor**, **API
discovery** or **Added by a person**, and the tool), **First found** and
**Confidence**, then the chain of steps, each a link: **In scope by** (the scope
entry), **Found under** (the parent assets from the root down to **This
asset**: a name, the address it resolves to, the service on it, the certificate
it serves), **Discovered by** (the run that derived it), **Reported by** (the
upload that created it) and **Last scanned by**. The reasons behind the
confidence stay in the ownership and scope section. An asset with no parent
says it is where discovery started (a seed, a scope entry, an import or a scan
target). A long chain says **Earlier steps are not shown**, and a step outside
your data scope or permissions reads **A step you cannot see**. It needs
`assets:read`.

The asset page (`/assets/{id}`) summarizes criticality, risk score, exposure and
findings, with its properties and identity.

### Groups

**Groups** (`/assets/groups`) organizes assets into logical groups by
environment and criticality, to track risk and findings per group and to use as
scan targets and team scopes.

![The Asset groups page with New group and a group with its environment, criticality, assets and risk score]({{ site.baseurl }}/assets/images/user-guide/asset-groups.png)
*Figure: Asset groups.*

1. The cards: **Groups**, **Critical groups**, **Assets in groups** and
   **Average risk score**.
2. **New group** (needs the asset-groups write permission) opens a wizard:
   **Basic info** (name, description, **Environment**: Production, Staging,
   Development or Testing; **Criticality**; optional business unit, which needs
   [the priority rules permission](03-scoping.md#who-can-change-criticality), owner and
   tags) → **Members** (a rule, a pick or a pasted list; see
   [Groups that update themselves](groups-that-update-themselves.md)) →
   **Review** → **Create group**.
3. Filter by environment, criticality, findings and risk score; search; **Export
   as CSV** or **Export as JSON**.
4. A row's menu: **Quick view**, **Open full page**, **Edit**, **Add assets**,
   **Manage assets**, **Copy ID**, **Copy link** and **Delete**.
5. Select groups to change their **Criticality** or **Environment**, or
   **Delete** them.

Deleting a group unassigns its assets; the assets themselves are kept. A group
that a scan uses (as its main group or one of its groups) cannot be deleted: the
delete, single or bulk, is refused with 409 `ASSET_GROUP_IN_USE` ("Scans use
this asset group. Remove the group from those scans, or delete them, then delete
the group."). A group's
page shows its asset distribution, finding severity and risk, its assets (with
how each one joined), its findings and its **History**. On the Assets page, a
filter can become a group (**Save filter as group**) or be added to one
(**Add all N matching to group**).

### Activity

**Activity** (`/assets/changes`) shows what changed on your assets.

- The kinds of change, with their counts in the period: **Appeared**,
  **Disappeared** (no scan has seen the asset within the stale threshold),
  **Newly exposed**, **Exposure changes**, **Shadow IT** and **Values**.
- For the first five, pick the period (24 hours, 7 days, 30 days or 90 days);
  **Internet-facing only** narrows the list. Each change shows the asset, the
  change (appeared, disappeared, seen again, exposure, internet reachability,
  renamed, reclassified), the old and new value, the current exposure, the
  source and when.
- **Values** (`/assets/changes?view=values`) lists every change of an asset
  value or of the source that decides it, newest first, filtered by
  attribute, source or asset tag.

### Needs attention

**Needs attention** (`/assets/attention`) is one work list: the reasons an
asset needs attention on the left, the selected reason's assets beside it, so
you work through every reason without leaving the page. The counts come from
the same lists the reasons show, so they cover only assets you may open.

- **The reasons**, by impact, in a fixed order (a row never moves when a
  number changes): **Validate primary assets** (root domains your discovery
  starts from, not yet confirmed as yours), **Decide monitoring** (names
  awaiting review, or found with too little evidence), **Not scanned in 30
  days**, **No owner** (`/assets/attention/no-owner`), **Criticality not
  set**, **Missing details** (an owner, environment or other detail the
  asset's type should have is empty, for example a host without an
  environment), **Missing link** (an asset not linked to what it runs on,
  for example an open port without its address or host), **Owner not
  confirmed** (see [Asset owners](asset-owners.md)), **Relationships**
  (listed only while that module is on) and **Possible duplicates**,
  described below.
- **Missing details** and **Missing link** follow rules set per asset type.
  They are checked again every 15 minutes, and an asset you fix leaves the
  list at once.
- **All clear**: reasons with nothing to do are named in one line under the
  list instead of a row each.
- **The selected reason** opens beside the list with its count, a line on
  why it matters, **Open in the inventory** (the same filter in the
  inventory), the inventory's search and table, and the bulk bar.
  **Decide monitoring** and **Validate primary assets** lead the bulk bar
  with **Decide**: **Ours**, **Watch only**, **Ours, on third-party
  infrastructure** and **Not ours** (**Assign owner** and **Set criticality**
  are under **More**). **Not ours** asks first with the number of assets;
  they stay listed under Attack surface › Review › **Not ours**, where you can
  decide again. The other reasons keep **Assign owner** and **Set
  criticality** in the bar. Deciding needs the assets write permission.
- Each reason has its own address (for example
  `/assets/attention/no-owner`), so a link, a reload or the browser's Back
  keeps your place. Below 1440 px wide (a phone, a tablet or a small laptop) the list is the page; a reason
  opens on its own with a back arrow.

The **Needs attention** tab shows how many reasons have work (not a number
of assets: one asset can miss an owner and a scan at once). The page says the
same over its list, for example "3 reasons need work".

![The Needs attention page: the reasons on the left, such as No owner, Missing details, Missing link and Owner not confirmed, and the assets of the selected reason beside them]({{ site.baseurl }}/assets/images/user-guide/assets-needs-attention.png)
*Figure: Assets > Needs attention.*

#### Relationships

**Relationships** (`/assets/suggestions`) lists relationships the platform detected
between assets. Approving one creates the link, which enriches the graph that
[attack paths](06-prioritization.md#attack-paths)
use.

1. **Scan** generates new suggestions.
2. Each suggestion shows the **Source**, the **Relationship**, the **Target**,
   the **Reason** and the **Confidence**.
3. Click the relationship to change its type (for example Contains, Resolves to,
   Runs on, Depends on, Exposes, Authenticates to, Protected by).
4. **Approve** or dismiss (**X**) each one, select several and **Approve**, or
   **Approve all**. Approving asks for confirmation because it creates
   relationships.

Approving needs the assets write permission.

#### Possible duplicates

See [Asset duplicates and merge](asset-duplicates.md) for how duplicates are found and what a merge keeps.

When the correlator flags assets that are likely the same (shared IP address,
shared identifier, renamed host, name or IP match), **Needs attention ›
Possible duplicates** (`/assets/duplicates`) lists them, and the category view
shows an alert with **Review** that opens the same page.
For each set it shows which asset to keep (with its findings) and which to merge
into it. **Merge** moves all findings onto the kept asset; **Keep separate**
leaves them apart. Both need the asset delete permission. An asset's merge
history appears under **Identity history** in its details.

### Asset lifecycle

Assets that are no longer seen can be retired automatically; see
[Asset lifecycle](10-settings-and-integrations.md#asset-lifecycle).

## Credential leaks

**Discovery › Credential leaks** (`/credentials`) lists leaked passwords, keys
and tokens tied to your organization, from breaches, code and the dark web. It is
separate from **Exposures › Secrets** (secrets committed to your own code).

1. The cards: **Total leaks**, **Active**, **Critical**, **High** and
   **Resolved**.
2. Search; filter by **Status** (Active, Resolved, Inactive: accepted or false
   positive), **Severity** and **Source** (for example Dark web, Data breach,
   Code repository, Paste site or Phishing; the source is classified
   automatically). Filters are in the address.
3. **Group by** **Identity** to see every leak of one email or username
   together, or use **No grouping** for the flat list.
4. Columns: **Credential**, **Source**, **Username**, **Leak date**,
   **Discovered**, **Status** and **Severity**; a leak dated within 30 days is
   marked **Recent**. **Export** asks first (the file is personal data about
   leaked accounts), then downloads a CSV of the leaks that match the filters;
   it works on the ungrouped list.
5. Click a leak for its severity, days since the leak, the **Leak details**
   (source, username, credential type, leak date) and the **Related** leaks of
   the same identity. **Mark resolved** closes an active leak.

The leaked secret is masked. Showing it needs the permission **Show leaked
passwords** and a recent sign-in, and every time is recorded in the
audit log. From v0.37.0 one value is shown at a time. It hides after 30 seconds and
when you leave the window or tab, and one person can show 20 in 10 minutes. The same fingerprint means the same secret leaked again. When your
organization keeps only the masked form and the fingerprint (**Organization
settings › Findings and assets › Leaked credentials**), the value cannot be
revealed.

Credential leaks arrive through imports and integrations; the console does not
add, edit or delete them by hand.

From v0.37.0 these permissions decide who sees leaked accounts:

| Permission | Opens | Built-in roles |
|---|---|---|
| **See leaked accounts** (`findings:credentials:read`) | Which accounts leaked, where and when | Owner, Administrator |
| **Handle leaked accounts** (`findings:credentials:write`) | Import them, close them, reopen them | Owner, Administrator |
| **Show leaked passwords** (`findings:credentials:reveal`) | One stored password at a time | Owner, Administrator |

The Member and Viewer roles saw leaked accounts before. To give the access back, make a
[custom role](../identity/roles-and-permissions.md#custom-roles). [Exposures](05-exposures-and-findings.md#exposures)
follows the same permissions: without **See leaked accounts** it leaves out leaked accounts, keys and passwords that rules
found on your own web pages, and secrets found in code. A missing row does not mean that it was fixed. Secrets found in
code are still listed as findings.

From v0.37.0 an import reopens a resolved leak only on new evidence: a leak dated after it was closed, or a password not
reported before. A CSV row that cannot be read is reported with its row number and the column to correct.

## Software components (SBOM)

**Discovery › Components** (`/components`) is your software bill of materials:
the packages your repositories, images and hosts are built from, where they are
used, their vulnerabilities and their licenses. It is the basis of supply-chain
security. Packages come from sensors that run an SCA tool, from CI jobs that
upload a report and from SBOM imports; there is no manual add or delete. See also
[Exposures and findings](05-exposures-and-findings.md).

![The Components page with Import SBOM, the totals and a package with its versions, assets, vulnerabilities and license]({{ site.baseurl }}/assets/images/user-guide/components.png)
*Figure: Software components.*

- The header has **Export SBOM**, **Import VEX** (needs the approve permission
  on findings) and **Import SBOM** (needs the components write permission).
- The strip shows **Packages** (with the versions and assets behind them),
  **Vulnerable**, **Known exploited** (CISA KEV) and **Fix available**; each
  opens the matching view of the list. The view switch offers
  **All**, **Vulnerable**, **Known exploited**, **Fixable** and **Direct
  dependencies**.
- The list has one row per package: **Package**, **Versions** in use,
  **Assets** (with direct and transitive uses), **Vulnerabilities** (open, by
  severity), **Fix**, **License**, **Risk** and **Last seen**. Search by name or
  namespace; the filters (a side panel, or **Filters** on a phone) cover
  **Risk**, **Severity**, **Has open vulnerabilities**, **Known exploited (KEV)**,
  **Fix available**, **Ecosystem**, **Dependency** (direct or transitive),
  **Scope** (runtime, development, test, build, optional or provided) and
  **License**. Search, sort, page and filters are kept in the address.
- Click a package for its page (`/components/{id}`): the package URL (with a copy
  button), licenses, KEV flag and risk, and the tabs **Versions** (with the
  version to upgrade to, and a hint when it is a major version), **Where used**
  (the asset, version, direct or transitive, scope, manifest and open findings;
  **Show how this package is brought in** lists the dependency paths, and
  **Graph** draws the asset's dependency graph, with the vulnerable packages and
  every path to them highlighted), **Vulnerabilities** (with links to the
  findings of each CVE; **Include closed findings** adds the closed ones) and
  **VEX**.
- With no packages yet the page says **No components yet** and offers **Import
  SBOM** or **Set up a sensor**.
- License verdicts follow the organization's license policy under **Organization settings ›
  Findings and assets › License policy**.

### VEX statements

The **VEX** tab lists the statements about the package: status (**Not
affected**, **Affected**, **Fixed** or **Under investigation**), justification,
the versions or range, every asset or one asset, a review date, and whether it
was written or imported. **New statement**, **Edit** and **Delete** need the
approve permission on findings. A **Not affected** statement does not close
findings by itself: it asks for false positive approval for the open findings it
covers (a person approves it, and the findings stay open until then), and
**Fixed** resolves them. Statements also apply to findings reported later, and a
statement for every asset needs access to every asset. **Import VEX** reads an
OpenVEX, CSAF VEX or CycloneDX VEX document (JSON, up to 5 MB) in three steps
(file and optional asset, preview, import); statements about packages not in the
inventory are skipped. See [Known false positives](known-false-positives.md).

### Import an SBOM

**Import SBOM** is a three-step dialog: choose the **asset the SBOM
describes** and the file (CycloneDX 1.4 to 1.6 or SPDX 2.2 and 2.3, JSON, up to
50 MB), check the **preview** (new, unchanged and recorded-but-not-in-the-file
packages, and skipped entries; nothing is written yet) and import. Packages the
file lists replace the ones recorded for the same manifest.

### Export an SBOM

**Export SBOM** opens a dialog:

1. Choose the **Format**: CycloneDX (1.6 JSON) or SPDX (2.3 JSON).
2. Choose the **Contents**: **One asset** or **Every asset I can see**.
3. Click **Download**. The server builds the document from the components you
   may see and your browser saves it (`sbom-<date>.cdx.json` or
   `sbom-<date>.spdx.json`).

The document lists each component with its package URL, licenses (SPDX
identifiers where the license is one), ecosystem and vulnerability count. The
API is `GET /api/v1/components/sbom?format=cyclonedx|spdx`, with an optional
`asset_id` for one asset (permission `assets:components:read`). An inventory of more
than 10,000 components is refused: export one asset at a time.
