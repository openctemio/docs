---
title: Scans and scan runs
parent: Scanning
nav_order: 3
---

# Scans and scan runs

A **scan** says what to scan, with which tool or scan workflow, and when. Each
time it fires, it creates a **scan run**; the run is split into **steps** (one
per tool or workflow step), and each step is cut into **tasks** that sensors
claim and run. Results flow back into the inventory, and the next steps take
what the earlier ones found.

See how it works: [From scan to results](../how-it-works/scans/scan-to-results.md), [Cancel, retry and deadlines](../how-it-works/scans/cancel-retry-deadlines.md) and [Skipped steps and coverage gaps](../how-it-works/scans/partial-runs.md).

```mermaid
flowchart LR
    SC["Scan<br/>(definition)"] -->|"fires"| RUN["Scan run"]
    RUN -->|"has"| ST["Steps"]
    ST -->|"cut into"| TK["Tasks"]
    TK -->|"claimed by"| SEN["Sensors"]
    SEN -->|"results"| INV["Assets, findings,<br/>exposures"]
    INV -->|"outputs feed<br/>the next step"| ST
```

| Term | Meaning | API |
|---|---|---|
| **Scan** | What to scan, how, and when | `/api/v1/scans` |
| **Scan run** | One execution of a scan | `/api/v1/scan-runs` |
| **Step** | One step of a run: a single tool, or one step of a [scan workflow](scan-workflows.md) | in `GET /api/v1/scan-runs/{id}` |
| **Task** | One unit of sensor work of a step: one tool on a slice of the targets, held by one sensor under a lease | `GET /api/v1/scan-runs/{id}/tasks` |

Everything is under **Discovery > Scans**, with the tabs **Scans**, **Runs**,
**Workflows**, **Approvals** and **Was this us?**. Reading needs `scans:read`; creating, editing and
canceling need `scans:write`; running needs `scans:write` and
`scans:execute`.

## Scans

A scan has:

- **Targets**: names, addresses, CIDRs or URLs typed directly, and asset
  groups. Group members are read when the run starts. At most 10,000
  resolved targets per scan. Archived assets are skipped; stale ones are
  scanned (a scan is how they are seen again). A wildcard (`*.example.com`)
  and an address range are expanded when each run starts: see
  [Your first scan](index.md#your-first-scan). A scan can also
  take its targets [by tag or filter](#choose-targets-by-tag-or-filter).
- **What to run**: a single tool with its settings, or a scan workflow.
- **Sensor**: **Auto** (your organization's sensors first, then shared sensors),
  **Organization sensors** or **Shared sensors**. Shared sensors take public
  targets only and are described in [Shared sensors](../sensors/shared-sensors.md).
- **Scan zone**: **Automatic** (route each target to its zone) or one zone
  ([Scan zones](../sensors/zones.md)).
- **Schedule**: manual, once (at a date and time from a minute to a year
  ahead), daily, weekly or monthly at a time, a cron expression, or a recurrence
  rule (RFC 5545 `RRULE` parts, for example `FREQ=WEEKLY;BYDAY=MO;BYHOUR=2`),
  in a time zone you choose. Schedules more frequent than every 15 minutes are
  refused. The scan page lists the next occurrences
  (`POST /api/v1/scans/schedule-preview`).
- **Max duration** (optional, under **Advanced: job size, timeout and
  retries**): from 30 seconds to 24 hours. Empty means no limit of its own:
  the workflow's timeout applies, else the platform's 24-hour cap. Clearing
  the field (or sending `timeout_seconds: 0`) removes it. See
  [Run deadline](#run-deadline).
- **Targets per job**: how many targets one sensor task scans.
- **Retries**: up to 10, with a backoff (default 60 seconds).
- **Status**: `active`, `paused` or `disabled`. Only active scans run on
  their schedule.

![The Scans page with its Scans, Runs, Workflows, Approvals and Was this us? tabs, Quick scan and New scan, and the list of scan configurations]({{ site.baseurl }}/assets/images/scanning/scans-list.png)
*Figure: Scans.*

Creating or editing a scan runs the [scope gate](scope.md) on its direct
targets: a target your organization may not probe refuses the whole request
(`TARGET_OUT_OF_SCOPE`, each target with its reason).

Other actions:

- **Edit** (scan page header and the scan's menu in the list): every setting,
  targets and asset groups included. A cron or recurrence schedule is kept.
  When scan approvals are on, a scan whose targets changed needs approving
  again.
- **Clone** (same places): a copy with a new name that keeps every setting,
  intensity included, and **starts paused**. It passes the same checks as a
  new scan.
- **Quick scan**: one scanner on up to 1,000 targets now, without saving a
  scan (**Save as scan** keeps it). It needs `scans:write` and
  `scans:execute`. A quick scan never run again is archived after 30 days.
- **Scan from the asset list**: the row menu (**⋯**) and the **More** menu of
  the bulk bar start a real scan of the assets you chose. For a domain,
  subdomain or IP address, **Scan now** opens the same dialog as the asset page:
  it checks scope again, and the notice that the scan started links to its run.
  The item shows only with `scans:write` and `scans:execute`, and it is dimmed
  with the reason when scope does not let scans reach the asset. Hosts, URLs,
  services and other network assets have **Scan…**, which opens the New scan
  form with the asset filled in. A repository has no network address: it is
  scanned through an asset group, so its item is dimmed and says so. In the bulk
  bar, assets of other types are skipped and counted in the dialog. The server
  decides each time (organization, data scope, scope entries and exclusions).
- **Managed scans**: the scans [automatic coverage](asset-coverage.md) and
  automatic enrichment run are listed read-only under **Managed by
  continuous coverage**. They cannot be edited, run, scheduled or deleted;
  **Clone as my scan** makes a copy you own.
- Pause, activate and disable; export and import
  (`GET /api/v1/scans/{id}/export`, `POST /api/v1/scans/import`); bulk
  activate, pause, disable and delete. An export masks every value of
  `scanner_config` that looks like a credential (`********`) for every caller.

## Choose targets by tag or filter

A scan can hold a rule, for example every asset tagged `env:prod`
except those tagged `decommissioned`. The scan stores the rule, not the assets
that match today, so each run scans what matches then. You do not need an asset
group. It needs `scans:write` and `assets:read`.

1. On the **Targets** step open **Add targets** and choose **By tag or
   filter**.
2. Add conditions that must all hold, and exceptions under **Except**. The
   fields include **Tag (any of)**, **Tag (all of)**, **Type**, **Criticality**,
   **Environment**, **Exposure**, **Business unit**, **Owner**, **Technology**,
   **Domain and names below it** and **Address range**.
3. Check the number under the conditions (**N assets match**) and **See list**.
4. Save the scan. A new scan that matches more than 500 assets asks once before
   it starts or is scheduled.

What to expect:

- A rule chooses targets, it does not authorize them. Archived assets are left
  out, and scope, exclusions, ownership and scan zones apply to every match as
  for any other target.
- A run sees what the scan's **owner** can see. A person who starts it with
  less access sends fewer assets and learns only how many were left out. The
  run shows **Targets by rule** with these numbers.
- Only the scan's owner, or a person who sees the whole organization, can edit
  a scan with a rule. Anyone who may write scans can clone it, unless it names
  assets outside their access; the copy runs with their access. With [scan approvals](../how-it-works/scans/scan-approvals.md)
  on, an approval covers the rule and its owner.
- A tag that the rule of a scan reads is a governed tag: changing it needs
  `scans:write`. An API key or an agent token cannot change it; an automation
  that sets such a tag sends it as an [import](../user-guide/import-mappings.md).
- A rule written through the API in another shape shows as **A rule written
  through the API**. Keep it, or choose **Start over**.

| The run is refused with | What to do |
|---|---|
| `SELECTION_NO_MATCH` | The rule matches nothing and the scan has no other target. The scan shows since when. Check the tags and conditions. |
| `SELECTION_TOO_LARGE` | More than 20,000 assets match. Add a condition. Nothing is scanned in part. |
| `SELECTION_OWNER_NO_ACCESS`, `SCAN_HAS_NO_OWNER`, `SCAN_OWNER_INACTIVE` | The owner can no longer see assets. Give the scan an owner who can. |
| `SELECTION_INVALID` | A record the rule names, such as a business unit, is gone. Edit the rule. |

API: `asset_selection` on `POST` and `PUT /api/v1/scans`, and
`POST /api/v1/assets/selection/preview` to count the matches. An export and a
clone keep the rule.

## Starting a run

A run starts only from a scan (a quick scan creates an unsaved one), so every
run passes the same gate:

- **Run now** in the console, or `POST /api/v1/scans/{id}/trigger`;
- **Quick scan**;
- the scan's **schedule**;
- an [automation](scan-workflows.md#automations-are-different) step;
- an automatic **retry** of a failed run.

Retests and validation of findings also create runs; the Runs list shows the
kind of each run (**Scan**, **Quick scan**, **Retest**, **Validation** and
others) and can filter by it.

**Run now** and quick scan in the API take an `Idempotency-Key`
header. A retry with the same key and body returns the first answer
(`Idempotent-Replayed: true`) and starts no second run. The same key with
another body is refused with `422`, a key still in use answers `409`, and a
caller who lost the permission or the access to the targets gets the refusal,
not the stored answer.

When a run starts, the targets are resolved (direct targets and group
members), checked against scope, exclusions and the actor's access, routed to
zones and cut into tasks. If nothing can run, the trigger is refused before a
run exists, for example `NO_TARGETS`, `ALL_TARGETS_EXCLUDED`,
`NO_ZONE_COVERAGE`, `ZONE_SPLIT_REQUIRED`, `NO_SENSOR_FOR_TOOL` or
`TOOL_DISABLED` (a single-tool scan), `NO_RUNNABLE_STEPS` (a workflow),
`WILDCARD_TARGET`, `MAX_CONCURRENT_RUNS` or `SCAN_WINDOW_NEVER_OPENS`.
**Run now** shows the reason with a fix.

**A workflow runs as far as your tools and sensors support.** You can save and
start one with steps that cannot run. At run time such a step is skipped with
its reason and a code (`NO_MATCHING_TOOL`, `TOOL_NOT_INSTALLED`,
`TOOL_DISABLED` or `NO_SENSOR_FOR_TOOL`). It does not hold the run. Only when a
sensor that could take it is offline does the step wait. The steps that need its results are
skipped as `DEPENDENCY_SKIPPED`, the other steps run, and the run ends
`partial`. Only when no step can run is the trigger refused, with
`NO_RUNNABLE_STEPS` and the missing steps by name. The run API lists each
step's `skip_reason`, and in `reports_not_saved` how many reports of the step
[could not be saved](../how-it-works/sensor-execution/result-delivery.md#when-something-fails).

The whole path of a run, from the trigger to its final status:

```mermaid
sequenceDiagram
    autonumber
    actor U as Person, schedule or automation
    participant API as API
    participant DB as PostgreSQL
    participant S as Sensors of the zone
    participant W as Ingest worker
    U->>API: trigger the scan
    API->>API: scan active? can at least one step run (tool enabled, sensor online)?
    API->>API: resolve targets (direct targets, asset group members)
    API->>API: scope gate: exclusions, attribution, scope entries,<br/>tier, the actor's data scope
    API->>API: route targets to scan zones, check scan windows
    alt nothing can run
        API->>DB: scan run with status blocked and the refusal code
        API-->>U: refused (for example NO_TARGETS, SCAN_WINDOW_NEVER_OPENS)
    else
        API->>DB: scan run (pinned workflow version) and its steps
        API->>DB: first steps: targets filtered, cut into tasks
        API-->>U: run pending
        loop each task
            S->>API: claim the task (lease) once its hosts are free
            API->>API: re-check the targets against the scope gate
            S->>S: local policy, run the tool
            S->>API: report (CTIS), complete
            API->>W: report queued
            W->>DB: assets, findings and exposures (de-duplicated),<br/>step outputs
        end
        API->>API: step finished: plan the next steps from its outputs,<br/>every new target through the scope gate again
        API->>DB: tasks of the next steps
        API->>DB: all steps settled: completed, partial or failed
    end
    Note over API,DB: Separately, controllers time out runs past their deadline,<br/>fail runs no sensor claimed, stop stalled tasks,<br/>and requeue tasks whose lease expired.
```

- **One run per occurrence.** Each scheduled occurrence creates at most one
  run, however many API replicas are running.
- **No overlap.** A scheduled occurrence is skipped while the scan's
  previous run is still active. Occurrences missed while the platform was
  down are skipped, not replayed.
- **Retries never double the work.** An automatic retry (Max retries) is
  skipped while the scan has an active run, and a failed run is not retried
  once a newer run of the scan has started: that run covers the same work.
  A skipped retry is written to the audit log.
- **Ended runs leave no work behind.** When a run ends (completed, failed,
  timed out, canceled), its work no sensor has picked up yet is canceled, and
  no sensor can pick it up later. A sensor that was offline or faulty while
  occurrences came round gets only the work of the runs still open when it
  comes back, never the same scan twice.
- **Scan windows.** Policies under **Settings > Scanning > Scan windows**
  say when targets may be scanned (allow windows) or never (blackouts). A
  scheduled run none of whose targets may run now is moved to the next
  opening; a manual run starts and its waiting targets wait for their window.
  A target whose windows never open refuses the trigger
  (`SCAN_WINDOW_NEVER_OPENS`).
- **Concurrency limits.** A trigger is refused with `MAX_CONCURRENT_RUNS`
  when the scan already has 3 active runs, or the organization 50.
- **Rollover.** When a run reaches its deadline, its unfinished targets are
  recorded and the next scheduled run plans them first.

## Scan runs

**Discovery > Scans > Runs** opens on the runs started by people. The
**Origin** filter (**People**, **System**, **All**) also shows the runs the
platform starts on its own (continuous coverage, enrichment), which carry a
**Managed by the platform** badge and stay listed and exportable. While
system runs are hidden, one line says how many runs continuous coverage
started, with **Show system runs** and a link to the coverage settings. API:
`GET /api/v1/scan-runs?origin=user|system`; each row carries `managed_by`.

![The Runs tab: the run counts, and the runs with their status, tasks, findings, duration and intensity]({{ site.baseurl }}/assets/images/scanning/scan-runs.png)
*Figure: Scan runs.*

| Status | Meaning | Final |
|---|---|---|
| `pending` | Created; no task claimed yet | no |
| `running` | At least one task claimed or started | no |
| `completed` | Every task completed | yes |
| `partial` | Some work completed and some failed, or the deadline passed with work done, or zone routing left targets uncovered. Results are kept | yes |
| `failed` | No task completed: all failed, or no sensor claimed any task within 4 hours (scheduled runs) or 1 hour (other runs). A run whose work waits for its scan window, for its hosts, or for a busy sensor of your organization (online, with no free slot) is not failed this way | yes |
| `timeout` | The deadline passed and no task completed | yes |
| `canceled` | Stopped by a person | yes |
| `blocked` | Refused before anything was dispatched (scope, scan window, no sensor or tool, no target) | yes |

A finished run never changes again: a late result, a cancel racing a
completion or a duplicate report cannot reopen it or count its findings
twice.

### Success rate and recent runs

The scan list's **Recent runs** column shows a scan's latest ten runs, oldest
to newest, as the same status icons the run list uses, followed by the success
rate over those runs. Hover or focus it for the breakdown.

- A run counts as a success when it did its job and kept results: `completed`,
  or `partial` (finished with coverage gaps). A host that did not answer is a
  fact about that host, not a scan failure, so it never lowers the rate.
- Only `failed` and `timeout` runs (the sensor, the scanner or the platform
  failed) count against it.
- `blocked`, `canceled` and running runs are not counted.
- With fewer than three counted runs the rate shows "-".

The scan page and the scan drawer apply the same rule to all of a scan's runs.

When a scan's latest run is `blocked`, the list says why under its status, on
a phone too, with a link to where you fix it: targets not authorized for
active scanning or excluded go to **Scope**, no available sensor goes to
**Sensors**, a scan window that never opens goes to **Scan windows**, a
disabled scanner goes to **Scanners**. Open the run for the full message.

### Run deadline

A run has no fixed default deadline. Its deadline is the scan's **Max
duration** when one is set, else the scan workflow's timeout, else the
platform's 24-hour cap. The run page says which one applies and why.

Waiting in the queue does not use up the deadline. When a sensor claims a
task, the run gets at least the time the task's targets need at that
sensor's measured speed (twice over, plus 5 minutes), or the run's
configured timeout from the claim when the sensor reports no speed. The
deadline only moves forward, never past the 24-hour cap, and never when the
scan sets a **Max duration**; the run page then says "Moved when a sensor
took the work". The task's own deadline is always set to the run's current
deadline at the claim, so a task that waited in the queue for hours, across
an earlier claim that moved the run, gets the run's time and not the least
budget (30 seconds) of a deadline that had already passed. A run whose open tasks all wait for a busy sensor of your
organization, or for their hosts, is not timed out at its deadline. A step
is not started when less time is left before the deadline than its tool needs
to do anything useful: it fails with `DEADLINE_TOO_CLOSE`, and its targets
count as the run's unfinished targets.

### Steps and tasks

Each step of a run shows its state (pending, waiting for a sensor, running,
succeeded, partial, failed, skipped, canceled), the tool the planner chose,
its tasks by state, and the findings it produced. The run page has these parts:

- **Tasks**: each task, its state and the sensor that took it, with its
  **Logs** (what the tool and the sensor logged, kept 14 days). The Logs
  dialog of a queued or running task re-reads the log every 3 seconds,
  follows the newest line while you are at the bottom of the list, and reads
  once more when the task finishes so its last lines show; a running task
  with no lines yet says it is waiting for them. A task
  refused before any tool started shows the refusal reason. A running task
  shows its progress (`{done}/{total} targets done`, when it last moved and
  its time budget). A queued task says what it waits for in the **Sensor**
  column (**Waiting for a sensor**, **Waiting for its hosts: another task is
  scanning them**, or **Handed back: its sensor is still scanning one of its
  hosts**); **Why waiting?** explains it ([Why a task waits](why-waiting.md)).
  A completed task lists the targets it skipped and the hosts it did not
  fully cover, each with its reason, for example **the scan's proxy failed**
  (the host was not checked because the scan's proxy pool failed).
  Names that no longer resolve are skipped, not failed: a task whose every
  target is such a name completes, and the run shows "N names no longer
  resolve" with a **No longer resolve** skip group.
- **Run map**: the run's steps as one flow, drawn on the workflow version the
  run executes. See [The run flow](#the-run-flow).
- **Stages**: per step, how many targets came from the seeds or from earlier
  steps, and how many were skipped and why. A run that ran its scan's tool
  directly (a quick scan, every coverage run) records no stage plan, and
  says so once it has finished.
- **What this run did to findings**: new, still detected and reopened
  findings, counted live as each report lands while the run is running.
  **Untouched** is counted when the run finishes. A run that ended partial,
  failed or timed out says that only the tasks that finished cleanly could
  close findings.
- **Timeline**, **Dispatch** and **Timing**: when each task ran, and how the
  run was dispatched.

### The run flow

The **Run map** section of a run draws its steps as one flow:

- Each step is a card with its state (colour, icon and label), its tool, a
  progress bar of its chunks, its outputs and findings, its duration, and
  the comparison with the scan's previous run ("Compared with the last run").
  Only steps that finished their work (completed or partial) are compared,
  so a step that did not run never shows the last run's assets as gone.
  Text wraps; nothing is cut.
- When steps run side by side, the flow is a graph, left to right or top to
  bottom, whichever fits, with each arrow labelled with what it hands to the
  next step. **View** switches between **Graph** and **List**. A chain of
  steps, and a phone screen, always get the list.
- A step whose results could not be saved says "1 report could not be saved, so
  results are missing." The platform tries again by itself; the message goes
  away when they are saved.
- A skipped step says which step it waited on, for example
  "Skipped: HTTP probe failed" or "Skipped: HTTP probe did not run".
- Click a card (or press Enter on it) to open the step's panel: its tasks,
  logs and outputs.

Above the flow, a finished step that delivered less than its targets says
why:

| Shown | Meaning |
|---|---|
| *Step* **could not reach N targets (blocked by the sensor's network confinement).** | The sensor's [tool confinement](../sensors/security.md#tool-confinement) kept the tool from reaching these targets. They count as settled and are not handed out again. Shown instead of "produced nothing". |
| *Step***: N targets refused by the sensor's target guard (not run).** | The sensor's target guard refused these targets (an address that may never be scanned, a name that does not resolve, an unsafe target), so they were never run. See [What targets need](../sensors/network.md#what-targets-need). |
| *Step* **produced nothing.** | The step finished with no output, and neither reason above applies. When the previous run produced something, the line says how much. |

The counts come from the sensor and are never more than the task's own
targets. The API returns them per task as `egress_refused_targets` and
`guard_refused_targets` (`GET /api/v1/scan-runs/{id}/tasks`).

### Hosts not fully covered

A sensor scans each host politely: it starts at a modest request rate, lowers
it when the host answers slowly or pushes back (a `429`, a `503`, or a
connection reset from a host that had answered), and stops sending to a host
that keeps failing. A host it could not cover in full is a **coverage gap**,
not a failed scan. The task completes, the run is `partial`, and the step
reads **Completed with N hosts not fully covered**. **Coverage gaps** in the
task panel names each host and the reason:

| Reason | Meaning |
|---|---|
| blocked the scan | The host answered with a block, such as a run of `403` responses. |
| blocked or challenged by edge protection | A CDN or WAF answered in place of the service, or asked the scanner to prove it is a browser. The vendor is named when known. |
| kept rate-limiting the scan | The host kept pushing back even at the lowest rate, or asked to wait longer than a connection can be held. |
| failed every request | The host did not answer or reset the connections, so the sensor stopped connecting to it. The panel adds what the sensor found when it checked again: no answer, connection refused, a TLS handshake that fails, a host that accepts connections and resets them, or one that answered on the recheck. |
| the scan's proxy failed | The [proxy pool](../sensors/proxies.md) could not carry the connections. |
| kept slowing the scan down | The host answered with `429` or `503`, or sent a `Retry-After`, until the sensor paused it (sensor v0.42.0 and later; see [When a target pushes back](../sensors/tool-settings.md#when-a-target-pushes-back)). |
| sensor connection limit was full | The sensor's own per-host connection limit (the per-host budget) had no free slot for one of the tool's connections, so part of the host was not scanned. It says nothing about the target (`slots_full`, see [How hard a scan works one host](../sensors/tool-settings.md#how-hard-a-scan-works-one-host)). |
| hit the request budget | The job's request cap ran out before its list of paths did. |
| is protected by an edge filter | Path discovery: an edge protection challenged or blocked the requests. |
| had no candidate left to request | Path discovery: the list was empty, or the scope refused every candidate, so no request was sent and the origin counts as not checked. |

Path discovery also reports reasons that explain the result but still count
the origin as covered: **answers every path like a real page** (every path
answered like the site's not-found page, so only file shapes were judged),
**puts every path behind a sign-in**, **answers missing paths differently each
time**, **sent answers the sensor refused to read** (a response broke a size,
ratio or time limit), **answered with a protocol error** (not HTTP/1.1) and
**had candidates left out by scope**. Any other reason reads **not fully
covered**.

A host that is not covered stays not covered until a later scan reaches it,
and no finding is closed because of it. If the host or its firewall blocks
the scanner, allow the scanner addresses there and scan again. For a host
that completed a TLS handshake, the run also reports the certificate problem
it saw (expired, name mismatch, not yet valid, self-signed). A reset from a
host that has already answered only slows the scan; the sensor stops sending
only after 20 resets in a row with no answer between them (sensor v0.37.0).

![A completed scan run in its side sheet: the Overview and Run log tabs, the tasks with their tool, sensor and duration, and the run map of its steps]({{ site.baseurl }}/assets/images/scanning/scan-run-completed.png)
*Figure: A completed run: its tasks with their tool, sensor and duration, and the run map.*

When a sensor claims a task, the platform runs the scope gate again on the
task's targets, with the same inputs the run was dispatched with (tier, act
scope of the person who triggered it, scan zone). A task can wait in the queue
while scope changes: an exclusion is added, an entry is removed or lowered, an
asset is marked "Not ours", a zone shrinks, or the person loses access. Targets
that are now refused are removed from the task before the sensor receives it,
and the run's timeline says so ("2 targets of 5 left out before the task
started: the scope changed while it was queued.").
A task left with no target is not handed out: it fails with `SCOPE_CHANGED`,
naming each removed target and its refusal code, and its step fails with the
same code (not retried). If the check itself cannot run, the task stays queued
for a later claim.

A task is claimed by a sensor under a lease that the sensor's heartbeats
renew. If a sensor goes silent, its tasks go back to the queue about a minute
after the lease runs out (3 minutes by default) and another sensor of the
zone takes them. A task a sensor took but never started goes back after one
lease too. After the platform itself was down (a restart or a database
outage longer than a lease), the leases are extended once instead: sensors
that kept running renew them, and no task is handed out a second time.

Within one organization, a task is not handed out while another task of the
organization is scanning one of its hosts. See
[Why a task waits](why-waiting.md#waiting-for-its-hosts).

### Liveness and stalls

A task is not cut off by a fixed timeout. Each task carries a time budget
that the platform works out from the tool and the number of targets (a
per-target budget, a budget for the whole task between 5 minutes and 24
hours, and a stall window between 5 minutes and 1 hour). The sensor's
heartbeat reports, for each task it holds, how many targets are finished and
whether the tool is still producing records, output or CPU time.

- **Slow but working** tasks keep running: any of those signals moving
  counts.
- **Stalled**: when none of them moved for the task's stall window, the
  platform asks the sensor to stop the task and hand back what it finished.
  The task completes `partial` with the finished targets' results, and only
  its unfinished targets are queued again as a new task. If the sensor does
  not answer within 5 minutes, the whole task is queued again. A task that
  stopped with nothing finished is queued again, not failed.
- **Overrun**: a task still running past the deadline its sensor enforces,
  plus 5 minutes, is taken back at once, whatever the signals say. That
  deadline is the step's timeout when the task carries one (at most 24
  hours), else twice the task's budget.
- **Hand-backs are free**: a sensor that hands a task back because its hosts
  are busy there or it has no free slot, and a task that waits for its
  hosts, never count a dispatch attempt.
- **Unfinished targets only**: when a sensor ends a task with some targets
  done and others unfinished (for example when the task's budget ran out),
  only the unfinished targets run again; a finished target is never scanned
  twice because a later one stopped the task.

Stopping and handing back is something the platform does on a stall; there
is no console action that stops a run and keeps its partial results.

### Failures and retries

- Permanent failures (refused targets, `SCOPE_CHANGED`, invalid settings,
  missing tools) are never retried.
- A task whose sensor went away is handed out again (at most 3 attempts in all).
- A failed or timed-out run is started again only when the scan's **Max retries**
  is above 0 (the default is 0), with a backoff; a timed-out run at most twice
  ([Cancel, retry and deadlines](../how-it-works/scans/cancel-retry-deadlines.md)).

**A task that fails for a reason that is not the target's moves to another
sensor.** A sensor says why a task failed: the tool crashed or is missing,
it ran out of memory or disk, the tool's content could not be read, or its
own network or resolver failed. Routed scan work then goes to another
eligible sensor, and the sensors that already failed it are left out
(**Why waiting?** shows "The sensor already failed this task"). A lost lease
leaves out the old holder too, when another sensor could take the work.

- A task has 3 attempts in all, whatever the causes. When they are spent, or
  no other sensor can take it, it fails naming every cause, with the codes
  `TOOL_UNAVAILABLE`, `TOOL_CRASHED_ON_INPUT`, `RESOURCE_EXHAUSTED`,
  `CONTENT_UNAVAILABLE` or `SENSOR_LOST`.
- When the same tool and content version fails on 2 different sensors within
  30 minutes, the task is not moved to more sensors and fails with
  `FLEET_TOOL_FAILURE`.
- Targets that failed because of the sensor's own network or resolver go out
  again on another sensor. Targets that failed because of the target
  (unreachable, blocked or challenged by a WAF or CDN, rate limited) are
  never resent from another sensor in the same run.
- The run's **Timeline** explains every move.

A scan task a sensor refuses under its
[local policy](../sensors/network.md#sensor-local-policy) goes back to the queue
instead of failing: to another eligible sensor at once, or it waits up to 6
hours ("waiting for an eligible sensor"); a sensor whose policy changes is
offered the tasks it refused again. After three refusals, or when the wait
ends, the task fails with a reason that names the target, the sensors that
refused and the policy file. A refusal of the platform's signed scope fails
closed and is never handed to another sensor, and a target on the sensor's
built-in deny list fails at once. The platform offers no scan to a sensor
whose policy allows no target; a trigger only such sensors could run is
refused with the sensor's name and the file to edit.

**Late results never change the newer run.** Results are bound to the lease
the task was claimed under. When a task was taken back and handed out again,
the newer run's results are the record. The sensor that held the lost lease
may still send its results late: they are added as
observations inside that task's targets and tool, audited as
`sensor.late_results_applied`, and anything outside waits in
[Held results](../sensors/operate.md#review-held-results). They never finish
the newer run, close a finding, change an existing asset or reopen a finding
a person resolved. A late report from any other sensor is refused. When a
claim fails after the tasks were claimed
(the organization's HTTP policy, program rules or tool settings cannot be
read), every claimed task is handed back at once, without counting an attempt
or marking the sensor offline.

### Run log: what a run sent

A run has a **Run log** tab. It lists each host the run sent
requests to (requests, first and last request, responses), each task (the
sensor and the address its traffic **left from**) and the checks each task ran.

A task has a run log only when it completed on sensor v0.44.0 or later. The tab says how many tasks have no
full run log, so a run that sent nothing is never mixed up with a run that was
not recorded. The log holds no request bodies, headers or query strings.

### Was this us?

When the owner of a system asks whether some traffic came from your scans, open
**Discovery > Scans > Was this us?** (`scans:read`):

1. Enter the **Host or IP address**: the host that got the traffic, or the
   address it came from.
2. Choose **From** and **To** (at most 90 days). Times are in your time zone,
   which the page names.
3. Click **Look up**.

![The Was this us? tab: a host and a time span, the answer Yes, our scans match, and the matching tasks with their times, requests, source address, tool and sensor]({{ site.baseurl }}/assets/images/scanning/was-this-us.png)
*Figure: Scans, Was this us?*

| Answer | Meaning |
|---|---|
| **Yes, our scans match** | The tasks that match are listed. Compare their times with the other log, and open the run for its Run log. |
| **No, none of our scans match** | Every task in that time is fully recorded, and none matches. |
| **Not recorded, so we cannot say no** | No task matches, but at least one has no full run log or no known source address. |

A time span that holds a task without a run log gives "Not recorded" and never
"No".

If you may not see tasks about findings, the page says that they are left out.
A time span with more than 200,000 scan jobs is not checked in full: without a match the answer is then "Not
recorded". When too many lookups run at once the page waits and asks again; the API answers `429` with `Retry-After`.
API: `GET /api/v1/scan-runs/{id}/log` and
`GET /api/v1/scan-runs/lookup?q=&from=&to=`.

### Why this was allowed

Each run records the decision on its targets when it is created. **Why this was
allowed** on the run page shows the totals first: in scope by an entry or a
letter of authorization, not decided, excluded or refused. The rules, the names
and who approved each rule open on demand. Names of assets outside your data
scope are left out and counted.

Checks made later, when each job is sent, and targets found during the run are
not in this record. An older run shows what its scope snapshot holds.

API: `GET /api/v1/scan-runs/{id}/scope-decisions` (`scans:read`, and
`scope:read` or `programs:read`). `status` is `recorded`, `partial` (an older
run), `missing` (the record could not be stored) or `none`.

### Cancel a run

**Cancel run** on the run page or in the run's panel in the Runs list, or
`POST /api/v1/scan-runs/{id}/cancel` (`scans:write`). Only a run that has
not finished can be canceled. The run becomes `canceled` at once; its open steps and tasks
are closed and never re-queued. A sensor holding a task hears about it on its
next heartbeat (within about 5 seconds while it works) and stops the tool; an
offline sensor hears it when it reports the task again. A canceled task
delivers nothing more; results ingested before the cancel stay. Canceling
again does nothing.

## Results

Sensors send results as CTIS 2.0 reports bound to their task. The platform
accepts a report only from the sensor that holds the task's current lease,
for that task's tool and targets, and only with the asset types the tool is
declared to produce. Out-of-contract assets are, by default, held in the
sensor results quarantine for review instead of applied. A quarantined report is marked accepted only once it has been applied; an accept or discard while it applies answers `409`. An accept that answers `409 HELD_RESULT_STORED_NOT_CLOSED` did store the report: accept it again to close the item, and nothing is stored twice. In `GET /api/v1/sensors/quarantined-results`, `applied` (`no`, `possibly` or `yes`) says whether the content is stored. Findings and assets then appear under **Findings**, **Assets** and
**Attack surface**, with the scan run as their source.

A finding that a later scan no longer sees can close only when that scan
really covered its host, and only as your organization's closing mode
allows: see [Closing findings](../user-guide/closing-findings.md).

## Scan profiles

A **scan profile** (**Settings > Scanning > Scan profiles**,
`/api/v1/scan-profiles`) is a reusable set of tool settings: which tools are
enabled with which options, an intensity (`low`, `medium`, `high`), a timeout,
and for template-based tools which templates to use (`default`, `custom` or
`both`, with the custom template ids). The platform provides system profiles;
organizations clone and adapt them, and one profile can be the default. A
scan can reference a profile.
