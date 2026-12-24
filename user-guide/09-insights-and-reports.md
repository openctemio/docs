---
title: Insights and reports
parent: User guide
nav_order: 9
---

# Insights and reports

See how it works: [Reports and exports](../how-it-works/remediation/reports-exports.md).

The **Insights** section of the sidebar turns what the platform tracks into
dashboards for different audiences: **Program health**, **Data quality**,
**Executive summary**, **CTEM maturity**, **Reports** and **Compliance**. These
are views: you look, filter and export; you change data elsewhere.

Most dashboards need the dashboard read permission. Some are modules: if a
module is off you see "Module not enabled", and if you lack the permission you see
a "You don't have access" message rather than the numbers. Every figure follows
your data scope and leaves out unpublished pentest findings. From v0.36.1
dashboards, the executive summary and program metrics also leave out assets that
are not yours, retired or archived, and the findings on them; one line says how
many, for example "Out of scope: 28 open findings (3 critical)". A finding that
went away without a fix is not counted as fixed. What the numbers
count is explained in [The dashboard](01-getting-started.md#reading-a-widget).
For a question no dashboard answers (for example "open critical findings in the
KEV catalog on internet-facing assets, by asset type"), use the
[query language](../api/query.md) over the API.

## Program health

**Insights › Program health** (`/insights/program-health`) is the **outcome
scorecard**: is risk being retired (urgent things fixed in time, inventory owned,
exposure falling), rather than how much activity there is.

From v0.18.0 the page answers one question first and points at what to act on:

![Program health: highest priority (P0) fixed within target, Where to act, and a strip of headline figures]({{ site.baseurl }}/assets/images/user-guide/program-health.png)
*Figure: Insights, Program health.*


- Choose the **Period**: Last 30 days, Last 90 days or Last year.
- **Highest priority (P0) fixed within target**: one sentence, for example "4 of 5 P0 findings were fixed in the last
  90 days. The target is more than 90%." With no P0 open or fixed in the period it says there is
  nothing to divide instead of showing a number.
- **Where to act**: links to the filtered lists behind the figures that are off track, such as **P0
  findings still open**, **P0 fixes take too long** (mean days to fix), **Findings past their SLA**,
  **Assets without an owner**, **Open findings are not falling** and **Too many findings ranked
  lower after validation**. When nothing is off track it says **Nothing is off track in this period.**
- One strip of up to five linked tiles with the headline figures (total open findings and its
  change, the remediation re-open rate, the validation downgrade %, and the like). A figure that
  opens no list is a plain row, never a tile. **Not measured** still means there is not enough data,
  never a made-up number.
- **Exposure over time**: open findings across the period. A healthy program bends this curve down.
  It needs at least two risk snapshots.
- **Activity (context, not goals)**: total open findings, new this period and resolved this period.
  Useful for context, but not what the program is judged on.

The page reads the same scoped figures as before (P1 completion and time to remediate, asset owner
coverage, re-open rate and P1s rediscovered in scope, SLA compliance, exposure-count trend,
validation downgrade %); the 19 per-metric cards with **On track** pills of earlier releases are
gone.

From v0.36.1 trends and daily snapshots count in UTC days, weeks and months.
Opening a dashboard does not recompute it: its figures are kept as a snapshot
(see [The dashboard](01-getting-started.md#stored-dashboard-figures-and-refresh-now)). The
program metrics and the exposure trend are computed for the whole
organization, so a member whose data scope is limited needs the
`dashboards:org:view` permission (or full data access) to see them. Pentest
findings in draft or in review never count.

How each metric is defined is documented in
[Program metrics](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/program-metrics.md).

## Data quality

**Insights › Data quality** (`/insights/data-quality`) shows whether the
inventory is owned, evidenced and fresh enough to prioritize on: the inputs the
rest of the CTEM loop trusts.

- **Asset owner coverage**, **Finding evidence coverage**, **Inventory
  freshness** and **Stale assets** (assets not observed again for 30 days), each
  with a target and a status.
- **Inventory context**: total assets, total findings, deduplication merges and
  the median last-seen age of internet-exposed assets.

Use it to tell whether the attack surface is scanned often enough.

## Executive summary

**Insights › Executive summary** (`/insights/executive`) is the leadership view
of risk posture, remediation performance and process health.

![The Executive summary: risk score, open within SLA, open P0 and P1, crown jewels with open findings, and the top risks]({{ site.baseurl }}/assets/images/user-guide/insights-executive.png)
*Figure: The Executive summary.*

1. Choose the **Period**: Last 30 days, Last 90 days or Last year.
2. The headline figures: **Risk score** (with the change from the previous period),
   **Open within SLA** (the share of open findings that have an SLA and are not
   past it, with the number breached), **Highest priority open (P0)** and **High
   priority open (P1)** (each with how many were resolved in the period) and
   **Crown jewels with open findings**.
3. **Top risks**: the highest-priority open findings that need executive
   attention, with severity, priority class, asset, EPSS and KEV.
4. **Average time to fix by severity** and **Average time to fix by priority** (P0 to P3). A severity or
   priority class with no fixed finding is left out.
5. **Process health**: **Average approval time**, **Stale assets**, **Unassigned
   open findings** and **Average time to assign** (from finding creation to owner
   assignment).

A figure with nothing to measure shows a dash (**—**), never 0 or 100 %: **Open
within SLA** when no open finding has an SLA, a time to fix when nothing was
fixed. The average times to fix and process health are always computed over the
last 90 days, whatever the period you choose. With too little data you see messages
such as "No top risks for the selected period" or "The average time to fix appears
once enough findings are resolved."

The figures count what you may see, like the dashboard: see
[Whose data the dashboard shows](01-getting-started.md#scope-and-freshness).
For a member whose data scope is limited, the top risks are their own top
findings, and the change of the risk score from the previous period is not
shown.

## CTEM maturity

**Insights › CTEM maturity** (`/insights/ctem-maturity`) scores program maturity
as a transparent, weighted composite across your **closed** CTEM cycles:
`score = Σ (component score × weight)`. Every component and its weight is shown,
so you can check the number by hand.

- The components: **Validation coverage**, **Resolution throughput**, **Time
  to fix trend**, **Priority stability** and **Scope stability**.
- **Metric trends** across cycles.
- **CTEM stage coverage** (Scoping, Discovery, Prioritization, Validation,
  Mobilization), reported next to the score but not part of it.

It needs the CTEM cycles module. Until you close a first cycle, the page says "No
maturity data yet": activate a cycle, work it and close it.

## Reports

**Insights › Reports** (`/reports`) has two tabs.

![The Reports page with its Program and Pentest tabs, the executive summary export and scheduled reports]({{ site.baseurl }}/assets/images/user-guide/reports.png)
*Figure: Reports.*

### Program

- **Executive summary**: program-level risk, findings, SLA and MTTR for a window
  you choose (Last 7, 30 or 90 days). Click **Download CSV**.
- **Scheduled reports**: recurring digests emailed to recipients.
  1. Click **New schedule**.
  2. Enter a **Name** (for example "Weekly exec digest") and pick the **Report
     type**: **Executive summary**, **Summary digest** or **Findings digest**.
     The **Format** is an HTML email digest.
  3. Choose the **Cadence** (Daily, Weekly, Monthly, or a standard five-field
     **Cron expression**), the **Time**, the day where it applies, and the
     **Timezone**. The dialog shows the next runs.
  4. Add the **Recipients** (at least one email address) and click **Create
     schedule**.

  The list shows each schedule's **Type**, **Cadence**, **Recipients**,
  **Owner**, **Last run** and **Next run**. A schedule can be paused and
  resumed (**Active** or **Paused**) and deleted. A run ends as completed,
  failed, no recipients or unsupported.

The platform does not keep a library of generated report files: Reports means
*export now* and *email on a schedule*.

### Pentest

The **Pentest** tab (with the pentest module and permission) lists the reports
generated for pentest campaigns, with **Generate report**, download and preview.
See [Validation](07-validation.md#reports).

## Compliance

**Insights › Compliance** (`/compliance`) shows how far each compliance
framework's controls are implemented, so exposure work can be tied back to the
controls it satisfies.

1. The counts: **Frameworks** and **Controls** (with the number implemented on the
   Controls tab).
2. The **Frameworks** tab shows one card per framework with its score and the
   number of controls **Implemented**, **Partial**, **Missing** and **N/A**.
   Click a card to see its controls.
3. The **Controls** tab lists controls with their framework, status, priority and
   evidence. Search, and filter by framework and status (Implemented, Partial,
   Not implemented, N/A).
4. Click a control for its description, evidence, open findings, owner, due
   date, last assessment and notes.
5. **Update status** sets the **Status**, **Priority**, **Owner**, **Due date**
   and **Notes**; click **Save changes**. **Owner** is a searchable picker of the
   organization's members; you can also type a name as it is, for an owner
   outside the organization. The owner is saved as a name, and a stored owner
   that is not a member's name is shown and kept until someone changes it. This needs the compliance assessment
   write permission.
6. **Export** downloads the current framework's filtered controls as CSV.

A framework's score is (Implemented + Partial × 0.5) ÷ Total, where the total
includes N/A controls and an unassessed control counts as not implemented.
Frameworks appear once they are configured; until then the page says "No
frameworks yet".
