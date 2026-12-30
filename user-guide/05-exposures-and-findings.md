---
title: Exposures and findings
parent: User guide
nav_order: 5
---

# Exposures and findings

Discovery produces two related kinds of records. Knowing the difference helps
you use the right page for the job.

See how it works: [Finding status lifecycle](../how-it-works/results/finding-lifecycle.md), [Finding deduplication](../how-it-works/results/deduplication.md), [From sensor result to findings](../how-it-works/results/result-ingest.md) and [Finding import](../how-it-works/integrations/finding-import.md).

- A **finding** is **one security issue** on a specific asset or location: a
  static-analysis issue on a line of code, a secret committed in a repository, a
  CVE on a host, a pentest finding. A finding has a severity, a status, a
  priority class, an assignee, evidence and comments, and moves through a status
  workflow. It is the analyst's main unit of work, handled in **Findings**
  (`/findings`).
- An **exposure event** is a **change to your attack surface that needs a
  decision**: an open port, a new subdomain, an expiring certificate, a leaked
  credential, a dangling DNS record. Repeated scans do not create new events: one
  exposure is one record with a first-seen and last-seen time, a state (active,
  resolved, accepted, false positive) and a history of state changes. Exposure
  events are handled in **Exposures** (`/exposures`).

Software components (the SBOM) are covered in
[Discovery](04-discovery.md#software-components-sbom).

As everywhere in the console, buttons and columns are hidden or disabled
according to your permissions (for example `findings:write`,
`findings:approve`, `findings:verify`).

## The findings list

**Findings** (`/findings`, in the top group of the sidebar) is the central
workbench for every finding in the organization, whatever its source (static
analysis, dependency scanning, dynamic scanning, secrets, infrastructure as
code, containers, attack-surface scanning, pentest, imports, manual).

![The findings list, from an earlier version with the quick views in the sidebar: the Basic and Query switch, the Practice and State filters, and each finding with its priority, title and location, severity, status, due date and the reason for its priority]({{ site.baseurl }}/assets/images/user-guide/findings-list.png)
*Figure: The findings list.*

### Header and views

- **Triage** is the page's main button. **T** does the same. It opens
  [triage mode](#triage-mode) on the **Needs triage** queue. With nothing to
  triage it stays, as a plain button.
- **+ Finding** (**Add finding**) records a finding by hand (title, description,
  severity, source, asset and location). No severity is chosen for you: saving
  asks for one.
- The **More actions** menu (**⋯**) has **Import results**, which loads a scanner
  report (see [Import results](#import-results)), **Approvals**, which opens the
  [approval requests](#approval-requests), and, under **This view**, **Copy
  link**. **Approvals** is also an entry in the sidebar, with the number of
  requests waiting for you when you are an approver.
- The title of the list names the view you are looking at (a built-in view,
  a saved view, or **All findings**). Click it to [change the view](#views). Beside it
  is how many findings the view holds, counted
  in your data scope, followed by **Refresh**, **Export** and **Task from
  filters**. When the list differs from that view (a filter or a search on
  top), a **Modified** mark appears with **Save view** and **Reset**. When fixes
  wait for a verifier and you may verify, an **Awaiting verification** button
  there opens the [verify view](#verify-fixes).

#### Views

Click the title of the list to open the views. On a phone they open as a sheet
from the bottom. The built-in views come first, each with a live count:

| View | What it shows |
| --- | --- |
| **Active** | findings that still need work |
| **Needs triage** | findings with status New |
| **My queue** | open findings assigned to you |
| **SLA breached** | open findings past their remediation deadline (the count is red when above zero) |
| **Accepted, expiring soon** | accepted risks that lapse within 30 days |
| **Closed** | fixed and dismissed findings together |

Below them are **My views** and the views shared with you, by your groups or with
the whole organization. **Save current filters as a view** keeps what you see now.
Every view has a button to pin it. Your own views also have one to delete them,
and views of others one to duplicate them.

A view is a link to the list with its own filter, so its count is exactly the
number of rows the list then shows, in your own data scope: a teammate with
access to fewer assets sees smaller numbers. The counts follow the **Practice**
you chose, and changing the view keeps that practice. A view with no findings
shows no number. The dashboard keeps the organization-wide figures.

Requests that wait for approval have their own page, **Approvals**, in the
sidebar.

**Pinned.** Pin a view in the list of views, or point at a sidebar row to get its
pin button (**Pin ... to the top**). Pinned pages and views are in the **Pinned**
section at the top of the sidebar. You can pin up to 12 items per organization and keep them in your
own order. A pinned view shows its live count, computed for you, so it equals the
list it opens. A pinned saved view disappears from your sidebar while you can no
longer see that view. Pins are yours alone. The phone drawer shows your pins but
has no pin button.

### Search, filter, group and save views

- Search matches the title, the file path and the rule ID (contains), any of the
  finding's CVE IDs (exact) and the asset name. It does not search the
  description: the API has the opt-in parameter `description_contains` for that.
- After the search box come two fixed choices that are never removed:
  **Practice** (**Vulnerabilities**, the default, is every practice except
  compliance; **Compliance**, each other practice that holds findings, and
  **All**) and **State** (**Open**, the default; **Fixed**, **Dismissed**,
  **Closed** and **All**). **Dismissed** findings are false positives, accepted
  risks and duplicates; a dismissed finding is never counted as fixed. A
  built-in view sets the state for you. On a phone both are at the top of the **Filters**
  sheet.
- The filter panel (**Add filter › Show the filter panel**, or **Filters** on a
  narrow screen): **Assigned to me** (yours, on assets you own, or your
  team's), **Severity**, **Hide informational**, **Priority** (P0 to P3),
  **In CISA KEV**, **Reachable**, **Status**, **SLA**, **Branch** (only on a
  feature branch) and **Source**. Draft and In review pentest findings are hidden
  until you filter on a status.
- **Filter chips.** Every active filter is a chip under the toolbar, the panel's
  filters included ("Severity: Critical, High", "EPSS score ≥ 0.5"). Click a
  chip's text to change that filter in place; the x on a chip removes only that
  filter. Filters that come from the saved view you
  opened show a lock and cannot be removed here: switch or edit the view.
- **Add filter** (or press **F**) opens a searchable list of every field the
  server offers you, grouped as **Exploitation**, **Finding**, **Asset** and
  **Work**. Pick a field and set it the way it works: choices for a status or a
  severity, a condition and a number for a score or a port, a quick range ("7 days
  ago", "30 days from now") or a date for time fields, **Yes** or **No**, **Is
  empty**, or a person from your members. New fields the server adds show up
  here without an update of the console. Asset-based fields (asset type,
  domain, name pattern, tag, criticality, group, owner) are offered only if you
  can read assets. A field the
  open saved view already sets is greyed out, because a filter on it would
  override the view.
- **Asset type, Domain and Asset name pattern** (under **Asset** in **Add
  filter**) narrow the list by the asset a finding is on:
  - **Asset type**: tick the types (domain, subdomain, IP address, service,
    repository, ...); **is not** excludes them.
  - **Domain**: `example.com` is every finding on anything that belongs to the
    domain: its names and subdomains, the IP addresses those names resolve
    to, the services and open ports on those addresses, certificates issued
    for the names (a wildcard certificate `*.example.com` counts for
    `example.com`), web applications and APIs at those names, and databases,
    load balancers and hosts named under it. `*.example.com` leaves the domain
    itself out and keeps everything under it. An address counts only when one
    of the names resolves to it and it is not shared: CDN, WAF, hosting
    platform and cloud front-end addresses, and addresses that names of three
    or more different domains resolve to, never count. Repositories,
    identities, containers, cloud accounts and storage buckets have no network
    name and never belong to a domain. Case, a trailing dot and accented
    (Unicode) labels do not matter; a public suffix such as `com.vn` is not a
    domain. A change to an asset (a new name, a name that stops resolving)
    shows in this filter within a few seconds.
  - **Asset name pattern**: `*` matches any characters and `?` one character
    (`api-*`, `db?.corp.example.com`); everything else is literal. A pattern has
    at most 3 wildcards and at least 3 other characters in a row.
  - At most two pattern or text-contains filters can be combined in one list;
    a third is refused with "narrow the filter".
- **Asset IP range.** The asset address filter (`asset.ip` in a query) takes an address or a CIDR
  range, for example `10.0.0.0/8`, and matches a finding when its asset's name or any address
  the asset has recorded is inside it: a host named `web01.example.com` with `10.0.26.7` in its
  addresses matches `10.0.26.0/24` (see
  [Filtering by address](04-discovery.md#filter-by-ip-address-or-range)).
- A link can carry a filter the console does not know (a typo such as
  `sevrity=high`). It is shown as **Unknown filter** with an x, and the list
  still loads without it. If the server refuses it, the list says "This link has
  a filter we do not know" and offers **Remove it**.
- **Group** the list by CVE, rule, asset, owner, severity, source, component,
  type or family (findings sharing one fix). Each group shows its progress (open, fixing, applied,
  resolved). Groups count only the findings that match the list's search and
  every filter, and the search box stays available in the grouped view.
- **Save a view**: save the current filters, sort, grouping, columns and density as a
  view (**Save view** in the title row, or **Save current filters as a view** in the
  [list of views](#views)), for yourself or shared with your groups. Organization-wide views need the
  **Share Saved Views With the Organization** permission (`findings:views:share`). A view shares the filters, never the
  findings: everyone sees the rows they are allowed to see. When the list differs
  from the view you opened (a filter on top, other columns, another density), the
  title row shows **Modified**: **Save view** offers **Save changes** (only for
  your own views) and **Save as new view**, and **Reset** goes back to the view
  as it was.
- **Export** as CSV or JSON (with the export permission; without it there is no
  **Export**). The server exports every matching finding in the list's sort
  order (up to 10,000 rows; narrow the filter for more; audit-logged). An export
  carries 48 listed columns only: no evidence, scanner output, descriptions, fix
  code or secret details. One export per person runs at a time. If an export
  breaks off, the browser reports a failed download and saves no file: start it
  again.

### When the list is empty, or fails

The list tells its empty states apart, each with the next step:

- **No findings yet** (nothing narrows the list and the organization has none):
  **Run a scan**, **Import results** and **Connect a tool**, as your permissions
  allow. The page then shows this message alone, without the toolbar.
- **No findings match** (filters, the search or the state hide findings): it
  says how many findings of the viewed state are hidden and by what ("1,204 open
  findings are hidden by 2 filters and your search"), with **Clear filters** (or
  **Clear search**) and **Search all states**.
- **You cannot read findings here**: your role cannot read findings here; the
  message names the missing permission when the server does, and offers **Go to
  the dashboard**.

If the list fails to load, the error ("Couldn't load findings") appears in the
table area with **Retry** and **Copy request ID** (quote it to support). When the
rows are older than five minutes, the footer says when they were updated, with a
refresh button. The page header, search and filters
stay, and there is no second pop-up message. While the list reloads, the rows
stay on screen with a thin progress bar above the table.

A list of more than 10,000 findings shows the page count as **10,000+**: the
server answers only the first 10,000 rows of a filter, so the pager stops at
the last page it can answer and **Last page** stays off. A page that is still
too deep says so and offers **Go to page 1**. Narrow the filter to reach older
findings.

The findings list, its filters, the table controls, the bulk bar and saved views
are translated into English and Vietnamese.

### Columns and badges

From v0.36.1 the default columns are **Priority**, the title, **Severity**,
**Status**, **Due / SLA** and **Why**. **Why** says the first part of the reason
for the priority; the whole reason is its tooltip. **Location** (the asset),
**Signals and EPSS**, **Source** and **Created** are under **Display**, where
columns are listed by name. While **Location** is hidden, the line under the
title names the asset first. On a narrower screen the table drops
**Signals and EPSS**, then **Why**, then **Due / SLA**, then **Severity**, so the
title keeps its room. In v0.35.x **Location** and **Signals and EPSS** show by
default and there is no **Why** column. The choice of columns and the row
density stay in the page link and are saved with a view.

Every row is one line. The title cell shows the title and then the finding's id
(its CVE, linked to the vulnerability page, or its rule id); the whole title is
in its tooltip. **Location** is the asset name; the path or URL on the asset is
in its tooltip. **Due / SLA** is the time left ("In 5 d") while on track, and a
coloured pill when at risk or late ("3 d overdue"). Click a row to open the
drawer, which shows everything a cell cuts. On a phone, each card shows the
title, the asset and the place on it, the id and the time left. From v0.37.0 the
card starts with the priority, the severity and the time left.

**Whose turn it is.** Under its status a finding says what it waits for: **Waiting
for review**, **Waiting for a fix**, **Waiting for approval**, or that it is being
retested. **No assignee yet** means that nobody was given it. The list has the
filter **Whose turn** and a column of that name, which you turn on under
**Display**. The person a finding is assigned to is its **Assignee**, on its page,
in the filters and in the CSV file. Before v0.38.2 the page said **Fixer**, and
the filter and the CSV header said **Assigned to**.

The list shows **10,000+** when more findings match. Up to 10,000 the number is
exact.

From v0.37.0 findings of the same priority and severity come in the order they are due, overdue and nearest first (API:
`sort=open_sla_deadline`). The export and search follow the same order.

Wherever a finding is named outside the console (the export, Jira summaries and
GitHub issue titles, approval notices and e-mails, MCP results), it reads
"&lt;title&gt; on &lt;target&gt;". The export has a `display_title` column after `title`.
In a ticket mapping, the attribute `finding.display_title` carries it. The stored
title does not change. The title carries
inline badges: **KEV** for a CVE in the CISA Known Exploited Vulnerabilities
catalog (with its remediation date), **EPSS x%** for the probability of
exploitation in the next 30 days, and an icon when attack-path (data-flow) data
exists.

Labels follow one system everywhere a finding appears. **Priority** (P0 to P3) is
the only filled label in a row: a box with a three-bar icon and, where there is
room, the class name; P3 is neutral on purpose. **Severity** is a shape with
coloured text, **Status** is a lozenge tinted by its workflow category (New,
Confirmed, In progress, Fix applied, Resolved, False positive, Risk accepted, In
review), and **KEV** and **EPSS** are neutral chips where only the KEV bolt is
red. The assignee column shows the member's name (an assignee who is not an
active member of your organization shows no profile).

### Row and bulk actions

Click anywhere on a row to open the finding's drawer. A row's menu, the same on
a desktop and a phone: **View details**, **Open to assign…**, **Open to change
status…**, **Create ticket** (when ticketing is set up), **Add to remediation**,
**Copy ID**, **Copy link**, **Open to mark as false positive…** and **Delete**
(permanent, asks for confirmation). The three "Open to" items open the finding,
where the assignee picker and the approval flow live. An item that does not
apply to the finding stays in its place, disabled, with the reason (for
example, a finding that already has a ticket).

Select rows to **Assign to…**, create a **Remediation task**, or change the
**Status** to Confirmed, In progress or Resolved (Resolved needs the verify
permission). **Dismiss** marks them as false positive or accepted risk: the ones
you may decide alone change at once, and the others go to approval as one
request. The dialog shows both counts before you send.

- A selection belongs to the rows on screen. Changing the page, the page size,
  the sort, the search, a filter, the view or the grouping clears it, so a bulk
  action never reaches a finding you cannot see.
- A bulk assignment asks you to confirm your identity again when your
  organization requires it for the change, and shows the server's message when
  it is refused.
- On a phone, every finding card has the same menu as a table row. Tapping the
  card opens the finding. To select cards, choose **Select** in the toolbar's
  **More** menu; a checkbox then shows on every card and the bulk bar opens at
  the bottom. **Select all on this page** and **Select all N that match** are in
  the bar's count menu; **X** or <kbd>Esc</kbd> ends selection.
- While a finding is open in the drawer, its header shows its place in the list
  ("3 of 418") with previous and next buttons, and **J** and **K** do the same
  (see **Help**, **Keyboard shortcuts**).

In the grouped view:

- **Mark fixed** on a CVE or asset group with work in progress records what you
  did ("What did you do to fix this?", an optional reference, and optionally the
  related CVEs of the same component).
- When grouped by owner, **Assign to asset owners** assigns the unassigned group
  to each asset's owner, or to the owning team when no person owns it. See
  [Assign findings to asset owners](asset-owners.md#assign-findings-to-asset-owners).

### Held findings

A scan can run into a target that is limiting it: an edge protection page, a rate limit, a
site that answers every path alike. A finding matched on such an answer may be the limit page
and not the application. From v0.23.0 the platform **holds** the findings a scan command first
saw on a host its result names as throttled, blocked, edge protected, at the rate floor or
answering every path alike. A held finding is kept with its evidence and listed, and a person can
still open, triage, assign or ticket it by hand, but until it is checked it stays out of:

- the asset's risk counts and risk score, and the counts of business units, asset groups and the
  dashboard (open and overdue findings, KEV critical findings);
- emerging-threat alerts;
- SLA breach and at-risk escalation (the deadline is kept);
- new-finding notifications and automation rules, and priority-escalation notices;
- ticket creation: an automatic Jira ticket waits as a policy hold and is created once the finding
  is checked, and an automation `create_ticket` step is skipped.

At most one notice per scan command, `finding_held_critical` (on by default for new
integrations), says how many critical findings that command held.

A finding has a **verification state**: `unchecked` (the default, and every finding that existed
before v0.23.0), `held`, `verified` or `not_reproduced`. A held finding has one or more
**hold reasons**: `target_throttled` is set today; `edge_block_page`, `throttled_response`,
`soft_404`, `timing_based` and `oob_weak` are reserved. A held sighting never downgrades a finding
that was already there or was verified.

**Release.** When a later completed run sights a held finding again on a host its result does not
name as throttled, the finding is released: it sends its notifications, automation rules and
automatic tickets once, counts in risk scores and SLA escalation again, and its asset is
rescored.

Filter the list with `verification_state=held` (a field in **Add filter**, or in a
[query](../api/query.md)). The finding API returns `verification_state` and `hold_reasons`, and
the CSV and NDJSON exports add the columns `verification_state` and `hold_reasons` (reasons
joined with `;` in CSV).

### Verify fixes

The **Awaiting verification** button opens the verify view: fixes marked
**Fix applied**, grouped by CVE. People with the verify permission click
**Approve** to accept the fix, or **Reject** with a reason (for example
"Vulnerability still present"); rejected findings go back to the assignee as In
progress.

From v0.29.0, verifying is recorded and needs a second person:

- A verify (`POST /api/v1/findings/{id}/verify`) saves who verified and when,
  writes a `finding.verified` audit entry and a timeline entry. It works only
  on a **Resolved** finding (`409` otherwise) and keeps the first verifier
  (`409` when the finding is already verified).
- The person who resolved a finding cannot verify it while another person who
  can verify it exists (an owner, an administrator, or a holder of
  `findings:verify` with the finding in their data scope): the call is refused
  with `403` `VERIFIER_IS_RESOLVER`. In an organization where nobody else can,
  the resolver may verify, and the finding is recorded as self-verified.

### Import results

**Import results** loads findings from a file: Nessus, Qualys (with an optional
Qualys KnowledgeBase), SARIF, trivy, grype, semgrep, gitleaks, nuclei, ZAP, vuls,
CycloneDX, SPDX, OSV, CSAF, OpenVEX, DefectDojo, or a ZIP of these. Click
**Preview** for a dry run (nothing is written), then **Import**. Findings land
only on assets you can change, and an import never resolves other findings. See
also [Ingesting results](../api/ingest.md).

A file none of these formats covers (any CSV, JSON or XML) can be imported through
a saved **import mapping**: see
[Import any CSV, JSON or XML with a mapping](import-mappings.md).

An import is applied in the background: after you click **Import** the dialog
follows it until it is applied. If too many imports of your organization are
waiting, the import is refused and you try again shortly. Sending the same
files again within 10 minutes does not import them twice.

When it is applied the dialog shows its **receipt**: how many findings were
**New**, **Still detected**, **Reopened**, **Closed**, **Untouched**, **Skipped**
and **Failed**, and whether the upload's coverage could close anything (an
import from the console always has partial coverage, so it closes nothing).
The receipt also counts findings a suppression rule suppressed (with the rule and
the version of the rules that decided it) and items that did not become findings
because they were out of scope, had no target asset, or were held in quarantine.
You see the items on assets in your data scope.
Before you choose a file, the dialog lists your **Recent imports**.

The same counts appear on a scan run's page as **What this run did to
findings**, and a finding's overview shows **Last seen in**: the newest import
or run that created, saw again, reopened or closed it.
The finding page's side rail adds **Import history**: every upload or run
that acted on the finding, newest first, with what it did (**New**, **Still
detected**, **Reopened**, **Resolved**, **Suppressed by a rule**, **Held for
review**), the tool and when; a run opens its run page. The panel is hidden
for a finding outside your data scope. When CISA lists the finding's CVE as
known exploited, the page header shows the KEV chip first (and Ransomware
when CISA marks it so).

### Triage mode

**Triage** (or <kbd>T</kbd>) opens triage mode at `/findings/triage`: the
**Needs triage** queue in priority order, one finding at a time, with its
position ("3 of 110"). **Exit** (<kbd>Esc</kbd>) takes you back to the list with
its filters. The queue is read through the same list, so it holds only findings
in your data scope.

Each decision has one key and a visible button, and the queue moves on by
itself:

| Key | Decision |
|---|---|
| <kbd>C</kbd> | **Confirm** (a real issue to fix) |
| <kbd>F</kbd> | **Request false positive** (a reason and a note are required) |
| <kbd>A</kbd> | **Request risk acceptance** (needs approval and an end date) |
| <kbd>O</kbd> | **Assign** |
| <kbd>M</kbd> | **Add to task** (offers to move the finding when it is already in an active task) |
| <kbd>R</kbd> | **Retest** (from v0.36.3 it asks first, and is off with the reason when a retest would not run) |
| <kbd>S</kbd> | **Skip** |
| <kbd>E</kbd> | **Evidence** |
| <kbd>Q</kbd> | Show or hide the queue |
| <kbd>U</kbd> | **Undo last** (up to 10 decisions) |
| <kbd>J</kbd> and <kbd>K</kbd> | **Next finding** and **Previous finding** |
| <kbd>Enter</kbd> | **Full page** |
| <kbd>?</kbd> | **All keys** |

Keys do nothing while you type in a field or a dialog is open. Decisions use the
same checks as the finding page: your permissions, your data scope, approvals and
re-authentication (asked once per window, not once per finding). False positive
and risk acceptance stay approval requests. A finding someone else changed after
the queue loaded is reloaded or passed over with a note, never overwritten.
Findings people reported (pentest, bug bounty, red team, manual) are decided in
their own workflow: open the full page.

**Undo last** cancels a sent false-positive or acceptance request (it stays on
record) and returns an assignment to the previous assignee. A decision the
lifecycle cannot reverse, such as a confirm, says so. When you exit after
deciding, a **Triage session** receipt shows how many you decided, sent for
approval and skipped. With the AI triage module on, the latest AI triage of the
finding shows as an advisory card, "AI suggestion, advisory"; **Apply
suggestion** only fills the false-positive request form, and you send it.

### Practices: vulnerabilities and compliance

From v0.21.0 every finding has a **practice**, the program that triages it, derived when it is
written from its type, source, tool and asset: `aspm` (code and dependencies), `infra`,
`external`, `cloud`, `compliance`, `offensive`, `identity`, `runtime` or `other`. `compliance`
means exactly a benchmark check result.

- A switch above the list picks the practice: **Vulnerabilities** (the default: every practice
  except compliance), **Compliance**, each other practice that holds findings, and **All**, with
  your counts. The choice is part of the URL and of saved views. Filters, groups, export, the
  query language and the AI assistant tool `list_findings` take `practice` (and `practice_not`)
  too.
- **Compliance results are control states.** Each benchmark check result is stored as the latest
  state of its control on its asset, with its evidence and a history of every change. Only a
  failed result (and a warning, which needs a person) is a finding; passed, not applicable and
  error results are states only. The Compliance practice shows a **Benchmarks** section: the pass
  rate per benchmark, the failing assets and when each was last checked; a control opens the
  assets it was checked on.
- **Priority of a compliance finding** comes from the benchmark level (level 1 or unknown:
  medium; level 2 or 3: low; a warning: low), raised one band on a crown jewel, a critical asset
  or in production, and is never P0 or P1 by itself; exploitation signals do not apply. Filter on
  `compliance_level` and `compliance_result`.
- **Their own SLA.** SLA policies apply either to vulnerabilities or to compliance (Settings >
  SLA policies); compliance findings follow only compliance policies (platform defaults P1 30,
  P2 90, P3 180 days) and leave vulnerability dashboard figures.
- **Existing installations:** findings stored before v0.21.0 read as practice `other` and keep
  their old compliance severity until an operator runs the commands in the upgrade guide
  ([From v0.20 to v0.21](../operations/upgrade.md)).

## A single finding

Click a row to open the **drawer**; click **Open full details** (or press
<kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>Enter</kbd>) for the full page
(`/findings/{id}`).

### The drawer

- The header shows the title, source, CVE and asset, with **Status**,
  **Severity** and **Assignee** selectors. Every change shows a toast with
  **Undo**. The menu has **Copy link** and **Create ticket**.
- **Why it matters** (the priority class and its signals), the fix,
  properties (priority, SLA due, asset, found by, first and last seen,
  occurrences, tickets, tags, ID), the description, the approval history (for
  false positive or accepted findings) and the activity.
- A configuration check (for example a CIS benchmark check from a Nessus
  audit) shows its **Configuration check** band: see
  [Configuration checks](#configuration-checks). Expected and actual values
  stack in the drawer.
- A long description shows its first lines with **Show more**.

### The full page

**Opened from a list.** A finding opened from the findings list shows that list
above it ("Findings"), its position ("3 of 31") and **Previous finding** and
**Next finding** buttons (<kbd>K</kbd> and <kbd>J</kbd>). Back returns to the list
with its filters. The list is the list's query plus the ids of the page you were
on, kept in the browser tab, and neighbouring pages are read through the
findings list, so your data scope applies to every read. The link back only ever
goes to the findings list.

The page loads in one request: `GET /api/v1/findings/{id}/view` answers the
finding and the reads its panels show on load, each through its own endpoint's
permission and data-scope checks. A panel you may not read shows that refusal
(for example "module not enabled") instead of failing the page. Opening a finding
costs about three requests of your per-user read budget instead of about twenty,
so stepping through findings does not run into "Too many requests", and a burst
of refused reads shows one such notice rather than one per panel.

**Header.** The finding's kind first (**Vulnerability**, **Configuration check**,
**Misconfiguration**, **Leaked secret**, **License issue** or **Smart contract
issue**), then who found it ("Found by Vulnerability scan (nessus)"), the CVE
(links to NVD) and CWE (links to MITRE) badges and the title, with:

- **Re-verify**: queues a safe re-check of the finding by a validation-capable
  sensor (not offered for pentest, bug bounty, red team, audit, incident or manual
  findings;
  needs `findings:write`). See [Validation](07-validation.md#re-verify-a-finding).
- **AI triage** (when the AI triage module is on and AI is configured): asks for
  an assessment; the result appears as **AI analysis** on the Overview tab. From
  v0.37.0 the page says whether the question waits (with how many ahead, when known),
  is being worked on or is on hold and why, and everybody who may open the finding reads the answer.
- The **AI work** page lists the findings you asked the AI about, from v0.37.0. When the answer differs from the finding,
  **Keep it as it is** notes that you looked and changes nothing on the finding.
- **Ask about this** in the **⋯** menu, when your organization has [Ask](ask.md) on.
- The **⋯** menu: **Copy link**, **Create ticket** and **Mark as duplicate**
  (search a finding on the same asset; comments, retests, evidence and tickets
  move to the original).

![The page of a critical finding: its header with Re-verify and Mark fix applied, the tabs, the SLA notice, the task it is tracked in, why it matters, the fix, and its status, people and tickets on the right]({{ site.baseurl }}/assets/images/user-guide/finding-detail-kev.png)
*Figure: A finding on its own page.*

![The Evidence tab of a finding with the reproduction request and response captured by the scanner]({{ site.baseurl }}/assets/images/user-guide/finding-evidence.png)
*Figure: The Evidence tab: the request and response that proved the finding.*

**Branches.** A finding in a repository lists every branch it was seen on,
the default branch first, then the protected ones (marked **protected**).
Each branch reads **Open**, **Fixed** with the date, or **Not scanned since**
a date: the branch was not scanned for longer than your organization's
setting (30 days by default; **Organization settings › Findings and assets › Branch
status**), so its state there is unknown. When the default branch is fixed
but a protected branch still has the finding, a line says so, for example
"Fixed on main, still on release/1.x". The finding stays open until every
protected branch is fixed. A finding seen only on a protected branch is not
closed automatically: close it by hand with a reason once that branch no
longer has it.

To list every finding that is fixed on the default branch but still open on
a protected branch (the fixes to carry over to a release line), add the
filter **Fixed on default, open on a protected branch**.

**What an AI did for a person.** From v0.37.0 a change or comment that an AI application, an AI agent or an API key made
for somebody names both in the history ("Le Ha, via Claude") with a mark: **AI agent**, **AI application**, or **AI
application, not verified** when only the application itself says who it is. The filter **AI took part** (**Add filter**,
**Work**) lists such findings.

**Scanner text.** Descriptions, remediation advice and fix steps that come from
a scanner are shown as formatted text with the scripts and commands in them
set apart:

- A script (a `#!` line, a body in braces), a command (`$ ` or `# ` prompts,
  shell commands, indented lines) or a fenced block becomes a code block with
  shell highlighting and a **Copy** button. Copy leaves out the `$ ` prompts.
- What a command prints, and the lines after "Output should be similar to:",
  are shown apart as **Example output**, so they are not mistaken for commands.
- A block longer than 12 lines shows its first lines with **Show more**.
- Long values (a reference list, a path) wrap inside the page.
- The text is treated as untrusted: HTML in it is shown as text, only `http`
  and `https` links open (in a new tab), and images are never loaded (their alt
  text is shown).

The raw scanner output (plugin output) stays in **Scanner output** as plain
text, with **Copy**.

### Configuration checks

A finding of type **Configuration check** (a benchmark or audit check, such as
"5.3.2.2 Ensure pam_faillock module is enabled" from a Nessus compliance scan)
has a **Configuration check** section on the Overview tab and in the drawer:

- The **result** as the audit reported it: Passed, Failed, Warning, Error or
  Skipped.
- **Benchmark** and version, **Profile**, **Control** (the benchmark's control
  number) and **Audit file**.
- **Expected (policy) value** beside the **Actual value** (stacked on a phone
  and in the drawer).
- When the check has several conditions, the actual value is a list of
  **sub-checks**, failed first. Open one to see the file it read, the
  expression it had to match and what it found.
- **Mapped controls**: the control's references grouped by framework (for
  example NIST SP 800-53, CIS Controls v8), a few at a time with **+N more**.

The description then leaves out the sections this panel already shows
(reference, policy value, actual value), and **Other source fields** lists only
the fields shown nowhere else.

**Properties rail.** Status, Severity, Priority, Assignee, SLA due, Asset, Found
by, First seen, Last seen, Occurrences, Resolved, Tickets, Tags and ID. For
human-sourced findings (pentest, bug bounty, red team, manual) Status, Severity
and Assignee are read-only here. A callout appears when the SLA is overdue or
breached.

The **SLA due** row has a **Why this date** popover. It shows the window in days
and what set it (the priority class or the severity), the policy that governs it
(the asset's policy, the organization's policy or the platform defaults when no
SLA policy is set up), when the clock started or restarted (first detection, a
regression found again by a scan or a retest, or a priority rise), the shortened
window when the finding is in CISA KEV, and why the date can be earlier than the
window: a deadline only ever moves earlier, so an earlier date set by a higher
priority stays. An informational finding gets no deadline under the policy. An
**Open SLA policies** link leads to the policies.

**Why this is one finding** (Overview tab and drawer) explains the finding's
identity: the rule that keyed it (for example package vulnerability, code issue,
secret, web application issue, network vulnerability, misconfiguration, or a
manual or pentest key), the names of the fields the key was built from ("Findings
are one when they share: asset, package without version, vulnerability"), the
tools that reported it (**Reported by**) and the duplicates merged into it
(**Merged duplicates**, with the reason: marked duplicate by a person, assets
merged, same key after re-keying). It shows field names only, never a value, key
or fingerprint, and lists only duplicates on assets you may read. A finding keyed
by an earlier recipe says so and moves to the current one the next time a scanner
reports it.

![The Why this is one finding card: the rule that keyed the finding, the fields it was built from, the tool that reported it and the merged duplicates]({{ site.baseurl }}/assets/images/user-guide/finding-identity.png)
*Figure: Why this is one finding.*

**One finding per vulnerability across tools.** A finding that names only an
advisory ID (a GitHub advisory, or an OSV ID such as PYSEC or GO) is keyed on the
CVE the signed vulnerability feed ties it to, so one tool reporting the advisory
and another reporting the CVE for the same package on the same asset give one
finding. An advisory that leads to two CVEs fuses nothing. A network or package
finding that names several CVEs is one finding per CVE.

**Reported by N sources** (finding page). When several tools or channels report
the same finding (the same CVE and port on a host from a sensor scan, a Nessus
upload and a connector), each source keeps its own record: its title, text,
severity and CVSS, its own check id, family, vendor severity and status, its
fix type, scores, vulnerability IDs and the fields nothing maps to, with when it
first and last reported the finding. A later source never overwrites an earlier
one. The finding itself shows what the first reporting tool said (**Shown on the
finding**); another tool only fills what that one left empty, so the finding no
longer changes with whichever tool ran last. **Where the sources disagree**
lists the fields with different values (for example vendor severity), one
column per source, and each source's full record opens below it. The sensor is
shown only to people who may read sensors. Findings stored before this existed
get one record from an operator command; it is marked **From earlier records**.
To stop trusting one of these sources, see
[Stop using a source](stop-using-a-source.md).

**Same issue in other tools** (finding page) lists findings that report one issue
and are linked, not merged: two code scanners that flag overlapping lines of a
file with the same weakness (CWE), one secret value found in several files or
repositories, the same vulnerability under another identifier on the same
asset, the same CVE on one asset found by different techniques (a version match,
a template check, a network scanner import or a package inventory, on agreeing
ports), or the same check on the same page over HTTP and over HTTPS. **Why
linked** names the rule ("Same vulnerability on the same asset, found by another
technique"; "Same check on the same page, over HTTP and HTTPS") and **First
reported** marks the earliest.
Each finding keeps its own status, severity, SLA, ticket, task and approvals, and
the dashboard counts the group once. **Unlink** (needs the triage permission)
takes a finding out of the group, records it on both timelines and in the audit
log, and the pair is never linked again automatically.

Two details of the cross-technique links:

- The earliest finding is the original and is never demoted. Each finding keeps
  its own evidence and status. A new finding that joins the group of an open
  original raises no second "new finding" notification, unless it is more severe
  than the rest of the group.
- An open template check or network scanner report confirms a version match in
  its group: the "potential" cap of P2 is lifted, and the finding counts on the
  attack path again.

Findings that exist from before the links were introduced are linked by the
operator with `refingerprint -links` (see
[Upgrading](../operations/upgrade.md)).

**People** (in the side panel of the finding page and of the drawer): the
assignee, the **watchers** with the reason each one watches (commented, was
added, was assigned, and so on), the owners of the asset as context, and a
**bell** to watch the finding or stop watching it.

- A watcher is told about comments, status changes (a fix claim included) and
  assignments on the finding, in addition to its assignee. Watching grants no
  access: only active members who can read the finding at that moment are told,
  never the person who made the change, never someone who stopped watching, and a
  team-only comment on a pentest finding never reaches a campaign client. Changes
  made by a scanner, the system, an integration or AI still reach the assignee only.
- You start watching when you comment, change the status of one finding or claim
  its fix, are assigned it, or request an approval on it. A bulk status change
  subscribes nobody. Stopping on one finding always wins over starting again.
  **Organization settings › You in this organization › Notifications › Watch what I take part in** (on by
  default) turns the automatic start off; the bell still works.
- **Add** (for people who may assign findings) adds up to 10 watchers at once, all
  or none; the picker lists only members who can read the finding. A finding has
  at most 50 watchers. People who can see the member list see names; others see the
  count. Viewers and pentest clients can still use their own bell. You can remove
  yourself, and anyone with permission to assign can remove others.
- Notifications to a watcher say "Finding assigned" instead of "You have been
  assigned", and notifications about the same finding that come within 10 minutes
  fold into the unread one instead of adding rows.
- Offboarding a member removes their watches.

**Retest** (needs the verify permission) re-checks a finding the way what
raised it allows, and the button's tooltip says how:

- **A scanner rule** (a nuclei template, or a tool with its own retest):
  **Retest now**, "Run the check &lt;template&gt; against the target". The retest
  runs exactly the finding's own template, whatever its severity, on the sensor
  that reported the finding or one with the same template release or newer.
  When every online sensor has an older template release, the retest is not
  started and the card says to update the sensor's templates.
- **A version-based finding** (raised because the asset runs a software
  version in a CVE's affected range): **Re-check version**. The fingerprint that
  read the version (the HTTP probe, or the port scan for a service) runs again on
  the asset, and the version it reads decides: the same or another affected
  version keeps the finding open with the new version as evidence, a version
  outside every affected range is a verified fix, and no version read is
  Inconclusive (a hidden version is not a fixed one). When a check named after
  the CVE has already run on one of your sensors, **Active check** runs it as an
  optional extra; it is never required.
- **A finding a person reported** (manual, pentest, bug bounty, red team,
  audit, incident): no
  automatic retest. The Retest row of **Proof of fix** reads **Not available**
  with the reason, and offers **Add check**; attach a retest check (below) to
  retest it.

Through the API, `GET /api/v1/findings/{id}/retests` lists a finding's retests
with `strategy`, `reason` and `active_check`, and `POST` takes an optional
`{"mode": "active_check"}`. A refused retest answers `422` with
`RETEST_NOT_AVAILABLE`, `RETEST_NO_SENSOR`, `RETEST_NO_CHECK_SENSOR` or
`RETEST_NO_TEMPLATE_SENSOR` and `details.reason`. The last one means every
online sensor has an older template release than the finding's.

A retest reports Fixed, Still vulnerable, Regression (reopened), Not reproduced
or Inconclusive. An Inconclusive result never changes the finding, and the card
says why and what to do next:

- **Check not installed on the sensor**: the sensor's template set does not
  include the check. Update the sensor's templates (or the sensor), then retest.
- **Version not detected**: the fingerprint did not read the software version,
  or read one that cannot be compared. Check that the service still answers, or
  verify the installed version by hand.
- **Check not allowed by the sensor policy**: the check is installed, but the
  sensor never runs destructive, intrusive, brute-force or default-login checks
  for a retest. Verify the finding by hand or in a planned test window.
- **The tool gave no verdict**: the tool stopped early or never reached the
  target. Retest again; if it repeats, check the sensor and the run log.
- **Target unreachable** or **blocked**: the sensor could not connect to the
  target, or its network confinement refused it.

**Retest check.** A finding with no automatic retest (for example a pentest, bug
bounty, manual or DAST finding) can get a check of its own, so that **Retest now**
and the proof of fix can re-run it. Use **Add check** on the Retest row of **Proof
of fix**. The steps and rules are in
[Retest checks](07-validation.md#retest-checks-retest-findings-that-have-no-template).

**Why it matters.** The priority class and the deadline to fix it, the reason
sentence, and risk-signal chips grouped into exploitation, exposure and business
impact. **Set manually** marks an overridden class, "Set by rule" names the
[priority rule](06-prioritization.md#priority-rules) that set it, and an
"Ownership not confirmed" note (with **Verify ownership**) appears when the class
is held at P2 because the asset's ownership is unconfirmed. Open **How this was
scored** for the transparent priority score (see
[Prioritization](06-prioritization.md#the-transparent-priority-score)).

**Tabs:**

- **Overview**: AI analysis (when triaged), description, context, identifiers
  and scores (CVSS, EPSS, CISA KEV, CWE, OWASP, related CVEs), code location,
  scanner output and targets.
- **Evidence**: tool evidence, affected code and context, stack traces,
  attachments and uploaded evidence, validation evidence, compliance mapping, and
  notes and files with **Add evidence** (text, files and a link in one form;
  files on findings a person wrote). A picture opens large on the page. Masked secrets in
  tool evidence can be revealed for 60 seconds by people with the reveal
  permission; every reveal is audited. People with write access to findings give
  each evidence item a role (**Baseline**: normal behaviour, for comparison;
  **Proof**: shows the issue itself; **Verification**: checks that the fix works;
  **Supporting**: other material, the default) and move items up or down to set
  their order; until someone orders them, the newest comes first. A role or order
  change is audited and appears on the finding's timeline. Every change to a
  finding's evidence (added, removed, re-roled or reordered) raises its evidence
  version, which a pentest write-up uses to say when it is out of date (see
  [Pentest findings](07-validation.md#write-a-finding)).
  From v0.36.4 only the secret value in evidence is hidden: the next parameter, form
  field or page element stays readable. A value nobody can reveal says so beside it.
  For a leaked secret the page keeps the name beside the hidden value, marks a private
  key as `[hidden, 24 lines]`, shows up to 5 lines above and 5 below once the CI runner
  or the sensor sends them, and says why when there are none. These lines never go to
  an AI model, the assistant, a ticket, an export, a notification or a log. See
  [Code shown with findings](../scanning/ci-reference.md#code-shown-with-findings).
- **Remediation**: progress, recommendation, auto-fix code, remediation steps
  (**Add step**), references, and the **Definition of done & acceptable fixes**
  card (see [Mobilization](08-mobilization.md#the-engineering-ticket-brief)).
- **Validation**: the ways to prove a fix, the retests and the checklist (see
  [Proof of fix](07-validation.md#proof-of-fix-how-a-finding-can-be-verified)).
- **Data flow** (when the scanner reported one): the taint trace
  from the source to the sink, with each step's code, file and line, and a
  link to that line at the scanned commit. See
  [Data-flow traces](../scanning/data-flow-traces.md).
- **Related**: findings with the same CVE, similar findings, duplicates, links
  and occurrences.

Pentest findings show a **Pentest details** tab instead of **Data flow**.

**Activity.** Open it from the rail ("Activity · N comments"), or press
<kbd>C</kbd>. It shows the timeline live (creation, status changes, AI triage,
comments), filtered by **All**, **Comments** or **Changes**. Write comments in
Markdown (**Write** / **Preview**); an **Internal** comment is visible only to
your organization and never sent to Jira or other integrations. You can edit and
delete your comments and add reactions. Posting needs `findings:write`.

### Status workflow

Every finding, whatever its source (scanner, import, CI or pentest), takes its
status from one set:

**New → Confirmed → In progress → Fix applied → Resolved**, plus **Duplicate**,
**False positive** and **Risk accepted**.

Whether a scanner still reports a finding, and whether a re-check still
reproduces it, are not statuses. They are two fields beside the status (see
[Observation and validation](#observation-and-validation)), so a finding keeps
its working status when it goes stale or a re-check no longer reproduces it.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> new: first reported
    new --> confirmed: triage
    confirmed --> in_progress: work starts
    in_progress --> confirmed
    in_progress --> fix_applied: fix deployed
    fix_applied --> resolved: fix verified
    fix_applied --> in_progress: verify rejected or<br/>retest still vulnerable

    confirmed --> resolved: closed by a verifier
    new --> false_positive: approval
    confirmed --> false_positive: approval
    confirmed --> accepted: approval
    new --> duplicate
    confirmed --> duplicate

    new --> resolved: covered scan or source<br/>says it is gone (platform)
    resolved --> confirmed: seen again<br/>(regression)
    accepted --> confirmed: acceptance expired<br/>or taint source changed
    false_positive --> confirmed: reopened or<br/>taint source changed
    duplicate --> confirmed: reopened
```

| Status | Group | Set by |
|---|---|---|
| `new` | open | The first report from a scan, an import or an integration; or the platform when the suppression rule that closed a finding is deleted or expires. |
| `confirmed` | open | A person; or the platform when a closed finding is seen again, a retest finds it still vulnerable, an accepted risk expires, or a re-scan reports another taint source for a false positive or accepted risk. |
| `in_progress`, `fix_applied` | in progress | A person, or a Jira or GitHub issue linked to the finding. |
| `resolved` | closed | A person with the verify permission, a passing retest (from v0.33.1 it follows the organization's closing mode unless the organization saved `auto_resolve` through `/api/v1/organization/settings/retest`: a saved `false` keeps the finding waiting for a person), or a scan that no longer sees it (`INGEST_COVERAGE_AUTO_RESOLVE=enforce`, the default from v0.33.1; `dry_run` only records what it would resolve). |
| `false_positive`, `accepted` | closed | An approved request, or an approved [suppression rule](08-mobilization.md#exceptions). |
| `duplicate` | closed | A person. |
| `draft`, `in_review` | open, hidden | Pentest findings before publication; left out of dashboards and the open findings list. |

How a finding was closed is recorded as its resolution method, not as a status:
`scan_verified`, `retest_verified`, `security_reviewed`, `admin_direct`,
`source_mitigated`, `source_retired` or `vex_not_affected`. The API refuses an
unknown status, in a status change and in a list filter, with `400`.

### Observation and validation

Two fields beside the status say what the platform last learned. They never
change the status by themselves, and a finding that carries either one is still
open.

| Field | Values | Set by |
|---|---|---|
| **Observation** | **Present**, or **Not seen recently** (stale: not reported lately, not fixed) | The platform. An expired feature branch, a stale CI source, a template that changed, or an installed version that is no longer seen mark a finding stale. Any new sighting makes it present again. A stale finding stays open, its SLA keeps running, and it is never counted as fixed. A scan that covers the asset can close a stale finding. |
| **Validation** | **Reproducible** or **Not reproducible** | A [retest](07-validation.md) or the validation engine. A re-check that matches stamps **Reproducible**; a re-check that answers and no longer matches stamps **Not reproducible**. Re-checks that fail, cannot reach the target or are inconclusive leave it as it was. |

A not-reproducible finding stays in its status until a person with the verify
permission closes it, a covered scan no longer reports it, or a retest closes it
when the retest setting `auto_resolve` is on. Both fields are filters in
the findings list (**Observation**, **Validation**) and are shown in the finding
properties. The retired status values `validated_fixed` and `not_observed`
are refused by the API with `400` and name the filter that replaces them
(`validation=not_reproducible`, `observation=stale`).

A finding that was resolved and is reported again is reopened on the same
record, unless it was closed as a false positive, an accepted risk or a
duplicate (those stay as they are; an accepted risk whose end has passed
returns to `confirmed`). It comes back as `confirmed` if anyone had triaged it
and as `new` if nobody had. What it counts as depends on the close:

- **Verified fix regressed**: a retest or a security review had verified the
  fix. The timeline and the notification say so.
- **Regression**: a person closed it, or an automatic close lasted at least
  7 days. The finding is flagged as a regression (its reopen count goes up),
  its SLA clock starts again from the reopen (its age still counts from the
  first detection), and its assignee and watchers are notified.
- **Seen again**: the platform closed it on its own (a scan covered the asset
  and did not report it) and a scan reports it again within 7 days. It
  reopens, but it is not counted as a regression, the SLA clock keeps running
  and nobody is notified, so a finding that flaps between found and not found
  does not inflate the numbers.

A partial scan, a run that did not complete or another tool's scan never closes
a finding, so the next sighting is an ordinary sighting. A duplicate that a scan
reports again counts as a sighting of the finding it was folded into, which is
kept open and reopens if it had been closed.

Pentest findings use the same statuses plus **Draft** and **In review**:
**Draft → In review → Confirmed → In progress → Fix applied → Resolved**. A
pentest finding is closed as fixed only through a retest, and is then
`resolved` with the resolution method `retest_verified`; a resolved finding goes
back to In progress when the fix stops holding. Campaign roles decide who may
make each move (see [Validation](07-validation.md)).

```mermaid
stateDiagram-v2
    direction LR
    [*] --> draft
    draft --> in_review
    draft --> confirmed
    in_review --> confirmed
    confirmed --> in_progress
    in_progress --> fix_applied: fix reported
    fix_applied --> resolved: retest passed
    fix_applied --> in_progress: retest failed
    resolved --> in_progress: regression
```

From any step before Resolved a pentest finding can also be marked
`false_positive`. A published open finding (Confirmed, In progress or Fix
applied) can be marked `accepted`, through an exception request
([Findings of a campaign](07-validation.md#findings-of-a-campaign)).

### Sub-statuses and your own lifecycle

An organization can add its own labels inside each status and its own rules for
moving between them, under **Organization settings › Findings and assets › Finding lifecycle** (needs the
**Manage Finding Lifecycles** permission). A label never changes what a metric,
an SLA or an export counts: they keep reading the status.

- **Sub-statuses** are labels inside one status, for example "In review" inside
  In progress. A sub-status inside a closed status is bound to one closure reason.
- **Lifecycles** add moves between sub-statuses and the requirements each needs
  (a note of a minimum length, fields such as a ticket link, a fix reference or a
  due date, or a permission), for the findings their conditions select (finding
  type, severity, source, tool, priority class, KEV); the first lifecycle is the
  default for every finding. A move can only add requirements: permissions,
  four-eyes approval and evidence rules still apply. A draft is checked, then
  **Publish**ed as a new version (you may be asked to confirm your identity), and
  can be rolled back. When a move needs details, the status dialog asks for them
  and keeps them on the finding's timeline.

### Approval rules

- **False positive** and **Risk accepted** always go through a recorded request.
  Choosing them opens **Request status approval**: pick a reason, enter a justification
  (up to 2,000 characters) and, for Risk accepted, the date the acceptance ends,
  then **Submit for approval**. When your organization's approval policy lets
  you decide this finding alone (see below), the dialog says so and the change
  applies at once (**Mark as false positive** or **Accept the risk**); the
  decision is still recorded with your name and reason.
- An accepted risk always ends. The date is 90 days ahead by default, and the
  priority caps how far ahead it may be: 30 days for P0 or a known exploited
  vulnerability, 90 days for P1, 180 days for P2 and 365 days for P3 or a
  finding with no priority. A default never goes past the cap, and a requested
  date past it is refused. When the date passes, the finding reopens as
  Confirmed, and the CI gate stops honoring the acceptance on that date. A
  false positive has no end date.
- The end is enforced by the database, not only by the screens that set it. An
  accepted finding written without an end (for example by a suppression rule at
  ingest) gets the default end, capped by its priority, with a note on its
  timeline, and the CI gate refuses an acceptance that has no end. Accepted
  findings that had none when the platform was upgraded were given one then.
- Resolving a finding by hand needs the verify permission.
- Who approves, and how many people, is set under **Organization settings ›
  Organization › Approval rules** (see [Settings](10-settings-and-integrations.md#approvals)).
  The **False positives** and **Accepted risks** rows have two separate settings, each **Always** (a second person), **Only
  for serious findings** (a second person for critical or high findings, known
  exploited vulnerabilities, P0 or P1, a validated exploit, or a crown-jewel or
  internet-exposed asset) or **Never** (anyone with approval permission decides
  alone). From v0.33.1 an organization that never saved a level has one person
  decide: anyone with the approve permission marks a false positive or accepts a
  risk alone, and so for the decisions that follow those levels (lowering a
  finding's severity or an asset's exposure, criticality or crown-jewel flag, bulk
  dismissals, and high or critical exposure dispositions). A level the
  organization saved is kept, **Always** included. A person who owns the asset,
  a member without the approve permission, API keys, connected-app (MCP) tokens,
  imports and requests made by automation or AI still wait for a second person.
  Suppression rules and task exceptions follow the same two levels. A decision made by one person is
  audited (`decided_alone`; the findings list has the filter **Decided by one person**), listed in the next daily approvals digest of the other approvers and
  flagged for review when the finding later becomes more serious. Their editors
  also tier approvals by the risk of the finding; the **Approvers** and **Deadline
  and high risk** rows set a security pool and an expiry for the decision.
  Moving or clearing the end date of a member of the security pool team needs the same
  recent sign-in as adding or removing that member (v0.28.0 and later); other teams are unchanged.
  A request made by a ticket, a VEX statement or AI triage, with no person behind
  it, needs one more sign-off. When VEX `not_affected` statements in a scan report
  request false positives (`INGEST_VEX=enforce`), the approvers in scope are
  told.

### Approval requests

**Approval requests** (`/findings/approvals`, from **Approvals** in the
sidebar or the findings **More actions** menu) is
the queue of requests to move findings to false positive or accepted risk.

![The Approval requests page on its Finding requests tab: two requests waiting, each with the status asked for, the approval it needs, the requester, the justification and the date to decide by]({{ site.baseurl }}/assets/images/user-guide/finding-approvals.png)
*Figure: Approval requests.*

- **Kind of request**: **Finding requests** (one finding each) or **Group
  exceptions** (one request for many findings; a request that is part of a
  group says **Part of a group exception** and is decided with its group).
- **Status**: **Pending**, **Approved**, **Rejected**, **Withdrawn**,
  **Expired** or **All**.
- Columns: **Status**, **Finding**, **Requested status**, **Requester**,
  **Justification**, **Approval** (the tier, with **Single person** or
  **Self-approved** where that applies), **Created**, **Decide by**,
  **Acceptance ends** and **Decision**.
- On a pending request, people with `findings:approve` (owners and admins by
  default) can **Approve** (the status changes immediately, or after the
  approvals the tier still needs) or **Reject** with a reason (up to 2,000
  characters). You cannot approve your own request ("Your request"), and
  expired requests cannot be approved or rejected.
- Select several requests for **Approve selected** or **Reject selected**. Each
  one is checked on its own, as if you decided it alone; any you may not decide
  is skipped and listed with the reason (for example "Your own request: someone
  else decides it" or "Needs its own sign-in check: approve it on its own").
  Approving confirms your sign-in first; one rejection reason goes to every
  requester.
- The requester can **Withdraw request** or **Remind approvers** on their own
  request. A withdrawn request reads **Withdrawn** (before v0.32.0 the action was
  called Cancel request and the status Canceled).
- When nobody else can decide a request because you are the owner and only
  active member of the organization, **Approve myself (sole member)** opens
  **Approve your own request**: give a reason and confirm it is you with any
  way you sign in (a passkey or security key, an authenticator code or your
  password; from v0.33.2 an authenticator code is no longer the only one, so an
  account that signs in with a passkey only can approve too). An accepted risk
  approved this way ends within 7 days (P0 or known exploited), 45 days (P1)
  or 90 days. It is audited, marked **Self-approved** everywhere, and the
  organization's notification channels and backup contact are told.
- A request marked **Proposed by AI triage** was made by
  [AI triage](../api/ai-triage.md#false-positive-proposals), not by a person.
  Any approver may decide it; the finding does not change until a person
  approves it.

How decisions carry over to new scans, CI jobs and other tools is described
in [Known false positives](known-false-positives.md).

## Exposures

Leaked accounts and other leaked secrets are left out here for people without the permission **See leaked accounts** (from
v0.37.0, see [Credential leaks](04-discovery.md#credential-leaks)).

**Discovery › Exposures** has five tabs: **Overview**, **Vulnerabilities**,
**Secrets**, **Code weaknesses** and **Misconfigurations**.

![The Exposures page with its Overview, Vulnerabilities, Secrets, Code weaknesses and Misconfigurations tabs]({{ site.baseurl }}/assets/images/user-guide/exposures.png)
*Figure: Exposures.*

### Overview: exposure events

**Overview** (`/exposures`) lists attack-surface changes that need a decision:
resolve, accept or dismiss them.

1. The counts **Needs attention**, **Closed** and **All exposures, any state**,
   and a switch between **List view** and **Analytics view**.
2. Search, filter by **Severity** and by state (**Needs attention**, **Closed**,
   **All states**), and **Export** to CSV.
3. Columns: exposure (with its type), severity, state (Active, In progress,
   Resolved, Accepted, False positive), source and first seen. A row's menu: **View
   details**, **Mark resolved**, **Accept risk**, **Mark false positive** or
   **Reactivate**.
4. Select rows to **Resolve**, **Accept risk** or mark **False positive**.
   Accepting and false positive need a reason (recorded in the audit log) and the
   approval permission (`findings:approve`).
5. On a **high or critical** exposure, **Accept risk** and **False positive**
   take two people. The first click stores a request, and the exposure shows
   **Awaiting approval**. A different approver opens it and clicks **Approve**
   or **Reject**; the requester can **Withdraw request**. When nobody else in
   the organization can approve, the owner may confirm their own request, and
   that is recorded as a critical audit event. Low and medium exposures change
   at once.
6. Click a row for its details: description, **Security context** (effective
   criticality, CISA KEV, EPSS, CVE, internet reachability), **Timeline** (first
   seen, last seen, resolved), **Details** (credential, database, source, code
   location and network fields; sensitive values are masked, with **Reveal
   secrets**) and **Activity** (every state change with who and why).

**Analytics** charts exposures by severity, by state and by event type.

The exposures of your external attack surface also have their own list, with
display categories, a group-by-asset view and a severity override: see
[Attack surface exposures](04-discovery.md#exposures).

The metrics and the charts count only the exposures you may see, the same set
as the list. A member limited to some assets sees numbers for those assets,
not for the whole organization. Exposures of deleted assets are not counted.

Where exposure events come from (they are created automatically, not typed in):

| Source | Event types |
|---|---|
| Recon results (open ports, services, certificates) | `port_open`, `service_detected`, `certificate_expiring`, `certificate_expired`, `ssl_issue` |
| Secret findings | `credential_leaked` |
| Infrastructure-as-code and cloud-configuration findings | `misconfiguration` |
| Certificate Transparency monitoring | `subdomain_discovered`, `certificate_expiring`, `certificate_expired` |
| DNS checks on your domains | `dangling_cname`, `dangling_ns`, `email_security_weak`, and `subdomain_takeover` when a takeover is confirmed |
| Credential imports | `credential_leaked` |

Each source uses a stable fingerprint, so a repeated scan only updates the last
seen time (and can reactivate a resolved exposure) instead of creating a new
record.

From v0.36.4 exposures left from very old versions are listed here too, with the type
"custom", their dates and their state. Most installations have none.

Where the data settles one, an exposure also shows its
[CTEM-ID](https://ctem.org) code (for example `CTEM-DOM-2` for a lookalike
domain made with look-alike characters) in the **Security context** of its
detail panel, linked to the code's page on ctem.org; the API returns it as
`ctem_id`. The code is worked out from the exposure type, its details and the
linked asset, every time the exposure is read:

| Code | When |
|---|---|
| `CTEM-DOM-1`, `CTEM-DOM-2` | A lookalike domain made by a spelling change, or with look-alike characters |
| `CTEM-CRD-1`, `CTEM-CRD-2` | A leaked credential from a breach, the dark web, a paste site or a forum, classified as your organization's or a vendor's |
| `CTEM-EXP-3` to `CTEM-EXP-6` | An open port, service, web interface, API or MCP server on an internet-facing asset that is a firewall or has scope cloud, shadow or vendor |
| `CTEM-SRC-3` | A public repository on an asset with scope vendor |

Other exposures show no code. To change an exposure's code, correct what it is
worked out from: the asset's scope or type, or the credential's
classification. The platform does not download the CTEM-ID catalog.

### Vulnerabilities, Secrets, Code weaknesses, Misconfigurations

These four tabs are dashboards over findings of one kind. Each has **View N
findings**, which opens the findings list filtered to that kind.

- **Vulnerabilities** (`/exposures/vulnerabilities`): vulnerability findings and
  the CVEs behind them. The **Summary** tab shows totals, a severity
  distribution, the status mix and the finding trend. **CVE catalog** (the
  global catalog, with CVSS, EPSS, public exploit and CISA KEV flags) needs
  `findings:vulnerabilities:read`. The CVEs affecting your assets are listed in
  [the vulnerabilities list](vulnerabilities.md).
- **Secrets** (`/exposures/secrets`): secrets committed to code (API keys,
  tokens, passwords): totals, repositories affected, critical secrets ("Rotate
  immediately"), risk score, severity distribution, status and remediation
  priority.
- **Code weaknesses** (`/exposures/code`): static-analysis findings: totals,
  critical, high, repositories with findings, severity distribution, finding
  trend and assets by type.
- **Misconfigurations** (`/exposures/misconfigurations`): infrastructure and
  application misconfigurations found by IaC scanning: totals, critical
  misconfigurations, asset coverage, risk score, findings by severity, assets by
  type and priority fixes.

Until there is data, each tab shows an empty state with a suggested next step.
