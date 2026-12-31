---
title: Scoping
parent: User guide
nav_order: 3
---

# Scoping

![A frame closes around the four squares that belong to you]({{ site.baseurl }}/assets/images/scenes/scoping.svg)

See how it works: [Bug bounty reports](../how-it-works/integrations/bug-bounty.md).

**CTEM stage 1.** Scoping decides *what* is in scope for exposure management and
*why it matters to the business*. In OpenCTEM you run the program as CTEM cycles,
record which assets are business-critical and who owns them, set the boundary
of what scans may touch, and write down which attackers you defend against.
Together these answer "what are we protecting, and why does it matter" before
Discovery starts.

The pages live under **Scoping** in the sidebar: **Overview**, **Cycles**,
**Business context** (Crown jewels, Services, Units), **Scope** and **Threat
model** (Threats, Attacker profiles). What discovery found (attack surface, asset
groups, relationships) is in [Discovery](04-discovery.md); framework compliance
is in [Insights and reports](09-insights-and-reports.md#compliance).

## Scoping overview

**Scoping › Overview** (`/scoping`) opens with one **Next step** and its button.
The first of these that applies is shown:

1. **Add what you own**: nothing is in scope yet.
2. **Mark what matters most**: there is no crown jewel yet.
3. **Start a cycle**: no cycle is active.
4. Link assets to the services that have none.
5. Check the threats for crown jewels without a threat model.
6. Give an owner to crown jewels without one.

When none applies, it reads **Scoping is set up**. The next step is advice: it
never blocks a scan.

Below it, one figure for each Scoping page opens that page. **Checklist**
unfolds the full list. Each row is **Ready** or **Not ready** and links to the
page that fixes it:

- Cycle active with a charter
- Crown jewels identified
- Crown jewels have an owner
- Business services defined
- Services linked to their assets
- Assets mapped to a business unit
- Boundary in effect (scope entries and exclusions)
- Attacker profiles chosen for the cycle
- Threat model for each crown jewel

![The Scoping overview before the first cycle: the next step, the figures for crown jewels, scope and cycle, and the readiness checklist opened]({{ site.baseurl }}/assets/images/user-guide/scoping-overview.png)
*Figure: Scoping overview: what a cycle needs before it starts.*

A row is hidden when its module is turned off.

## CTEM cycles (start here)

**Scoping › Cycles** (`/cycles`) is the heartbeat of the program. A cycle is a
time-boxed pass through all five stages, with a charter, a frozen scope and an
outcome it is judged by, so each round is measurable and comparable to the last.

### Run a cycle end to end

1. Click **New cycle**, enter a **Name** (for example "Q2 2026 CTEM Cycle"), an
   optional **Description**, and the **Start date** and **End date**, then
   **Create**. The cycle starts in **planning**.
2. Open the cycle and write its **charter** (see below) while it is in planning.
   On the **Attacker profiles** tab, click **Choose profiles** to pick the
   attackers this cycle assumes.
3. **Activate** the cycle. Activating freezes the charter and takes a snapshot of
   the current asset scope: the assets of the in-scope services, or every asset
   when no service is chosen. The scope cannot be changed afterwards. The cycle
   becomes **active**.
4. When the work is done, **Start review**. The cycle stops taking new findings
   into scope and moves to **review**. Record **Scope refinement** notes: what
   to change in scope next time and the lessons learned (for example "Add exposed
   RDP to scope next cycle").
5. **Close cycle**. Closing is irreversible: the charter's success criteria are
   evaluated and the cycle and its scope snapshot become read-only.

Status flows **planning → active → review → closed**, one step at a time, and
each step asks for confirmation. Owners and administrators can switch on
**Require the validation coverage target to close a cycle** (on the Cycles page,
off by default): a cycle whose resolved findings lack validation evidence below
the coverage targets then cannot be closed; with it off the cycle closes and the
shortfall stays visible.

When you create the next cycle, the lessons from the last closed cycle are shown
as a callout so you can carry the relevant items into the new scope and charter.
The **Operating rhythm** card shows a reference cadence (**Weekly triage**,
**Monthly steering**, **Quarterly scope refresh**); activating a cycle anchors the
quarterly checkpoint to its end date.

### The cycle page

A cycle's page (`/cycles/{id}`) has the tabs **Charter**, **Assets in scope**
(the frozen snapshot), **Attacker profiles** and **Outcome**, and shows the next
lifecycle action as its main button.

### The charter

Edit the charter from the cycle page. Its sections:

- **Scope and objectives**: **Objectives**, **Business priorities**, **In-scope
  services** (none means activation covers every asset) and the attacker
  profiles.
- **Risk and success**: **Risk appetite** and the **Success criteria**.
- **Exclusions**: what is deliberately out of scope, picked from the exclusions
  that scans enforce.
- **Escalation, roles and timeline**: **Escalation path**, **Sponsor**,
  **Operator**, **Engineering partner** and **Timeline** (for example "90-day
  cycle, weekly triage").

Click **Save charter**.

### Success criteria are checked at close

Each success criterion is a **name**, a **metric** and a **target** (click **Add
success criterion**). When the cycle closes, the platform checks every criterion
against the metrics it measured between activation and close, and records one of:

- **Met** / **Unmet**: the metric was recognized and the target is a number the
  platform could compare. The measured value is stored next to the verdict.
- **Not measurable**: the metric is not one the platform measures, the target is
  not a numeric comparison, the unit does not fit, or there was no data (for
  example, no risk snapshot before the cycle started). The reason is shown so you
  can reword the criterion next cycle. Free-text criteria are never guessed at.

The **Outcome** tab shows each verdict and the cycle's **Completion rate**:
met ÷ (met + unmet). Not-measurable criteria are left out; a cycle whose criteria
are all not measurable has no completion rate. The criteria are
measured on the assets frozen into the cycle's scope, and the outcome says
"Measured on the assets of this cycle". A cycle without a scope snapshot, and an
outcome recorded by an earlier release, count the whole organization and say so.

Metrics a criterion can name (case and spacing do not matter):

| Metric | Measures | Default comparison |
|---|---|---|
| `mttr` / `mttr_hours` / `mttr_days` | Mean time from finding creation to resolution | at most |
| `p0_resolved`, `p1_resolved` | P0 / P1 findings resolved during the cycle | at least |
| `p0_open`, `p1_open` | P0 / P1 findings open at close (daily risk snapshot) | at most |
| `findings_resolved`, `findings_opened` | Findings resolved / created during the cycle | at least / at most |
| `validation_coverage` | Percentage of resolved findings with validation evidence | at least |
| `risk_reduction` | Percentage drop in average asset risk from start to close | at least |
| `risk_after` | Average asset risk at close | at most |
| `p_class_churn` | Priority-class changes during the cycle | at most |
| `scope_drift_size` / `new_external_assets` | External-surface assets (domain, subdomain, IP address, certificate) first seen during the cycle; names marked as not yours are left out | at most |

Targets read like `0`, `< 48h`, `<= 14 days`, `>= 90%`, `at least 5` or
`under 2 weeks`. A bare number uses the default comparison above, so
`MTTR: 7 days` means "at most 7 days" and `P0 resolved: 10` means "at least 10".

## Business context

Risk scoring and prioritization lean heavily on business context. **Scoping ›
Business context** has three tabs; each is its own module.

### Crown jewels

**Crown jewels** (`/crown-jewels`) lists the assets whose compromise would hurt
the business most. They get extra weight everywhere risk is ranked.

1. Click **Designate crown jewel**.
2. **Search asset** and pick it.
3. Describe the **Business impact notes** (what happens if it is compromised).
4. Confirm.

The table shows each crown jewel's **Asset**, **Risk**, **Business impact**,
**Findings**, **Exposure** and **Owner**, with the figures **Crown jewels** and
**Internet-exposed** and a search by name or owner. Open one to see its key numbers, why it is critical, its reachability from the
internet and its **Dependencies** (connected assets). Use **Edit** or **Remove**
from the row menu; **Export** downloads the list.

You can also do this from the asset itself: the asset page's **More** menu and
the inventory's row menu have **Mark as crown jewel** (it asks **Why it
matters**) and **Remove from crown jewels**. Removing one shows what the change
lowers, asks for a reason when an open P0 or P1 finding would drop, and says
when a second person must approve it.

### Services

**Services** (`/business-services`) groups assets by the business service they
deliver, so you can reason about risk to a service rather than to raw hosts.

1. Click **New service**.
2. Enter the **Name** (required, for example "Customer Payment Service"), a
   **Description** and the **Criticality** (critical, high, medium or low).
3. Under **Compliance scope**, select the frameworks that apply: PCI-DSS, HIPAA,
   SOC2, GDPR, ISO27001, NIST.
4. Under **Data handling**, tick **Handles personal data**, **Handles health data** and/or
   **Handles financial data**.
5. Enter **Availability (%)**, **Most data you can lose (min)**, **Longest downtime allowed (min)**, **Owner name** and
   **Owner email**, and save.
6. Link the service's assets and say how the service uses them.

The cards show **Services**, **Critical**, **Handle personal data** and **Handle financial
data**. Use the row menu to **Edit** or **Delete** (deleting cannot be undone).
Creating and editing needs the business-services write permission. The
criticality, the linked assets and deleting need one more permission: see
[Who can change criticality](#who-can-change-criticality).

### Business units

**Units** (`/business-units`) models your organization so that security
priorities follow the business.

1. Click **New business unit**.
2. Enter the **Name**, a **Description**, the **Criticality** and the **Acceptable
   risk** (low, medium or high).
3. Optionally pick a **Parent unit** to build your hierarchy. The picker leaves
   out the unit itself and its own sub-units, so loops are impossible.
4. Enter the **Owner** and **Owner email**, and optional **Tags**.
5. Click **Create**.

Assets of an [asset group](04-discovery.md) linked to the unit count as its
members too, for as long as they are in the group and the group is linked. The
unit's figures count every asset once. **Not counted yet** means the figure is not
known yet, not that it is 0.

Use **Manage assets** to attach assets, **View details** to see the key numbers,
**Hierarchy** and sub-units, and **Edit**, **Delete** or **Export** as needed.
Deleting a unit with sub-units warns you that they are affected too. From the
asset inventory you can also select assets and use **Add to unit** or **Add to
service**.

### Who can change criticality

The criticality of a business unit or service changes the priority of its
findings. So changing it, a unit's parent, or the assets linked to either,
setting, changing or clearing the unit of an asset group, deleting a group linked
to a unit, and deleting a service, also needs the priority rules permission
(`ctem:priority_rules:write`: owners, administrators and program leads). For
anybody else, make a role with this permission. Other
people who may edit still create units and services and change names,
descriptions and owners. Lowering a criticality asks for a reason. Every change
is in the audit log with the values before and after.

### How business context raises criticality

The platform does not use an asset's own criticality on its own. It computes an
**effective criticality**: the **highest** of these signals (it only ever raises,
never lowers):

- the asset's own **criticality**;
- the criticality of the **business unit** the asset belongs to (a sub-unit
  inherits upwards: it is never less critical than any of its parents);
- the criticality of the **business service** the asset powers;
- the criticality inherited through **control-plane** relationships (below).

When a signal raises the value, an audit reason says which one (for example
"raised by business unit criticality: high"). Effective criticality feeds both
the asset's risk score and the priority class of its findings. Your own
criticality value is never overwritten.

**Confidentiality, integrity and availability impact.** In an asset's add or edit
form, **Business impact (CIA)** has **Confidentiality impact**, **Integrity
impact** and **Availability impact**, each **Low**, **Moderate**, **High** or
**Not rated**. A high CIA rating raises the **priority of findings** on that
asset (it can lift a finding near a threshold up one class, with a reason such as
"impact raised by CIA rating"). It does not change the asset's risk score and is
not part of effective criticality.

**Control-plane dependencies.** When you add a relationship between assets, tick
**Control-plane dependency (IdP / secrets / CI-CD / SIEM)** when the *target*
asset governs the security of the source (an identity provider, secrets store,
CI/CD system or SIEM that the asset relies on). The control-plane asset's
effective criticality is then raised to the highest criticality of everything
that depends on it, across several hops (with loop protection and a depth limit).
If an identity provider serves several critical services, the identity provider
becomes critical too.

## Scope

**Scoping › Scope** (`/scope`) defines what scans may touch. Anything not listed
is out of scope, and an exclusion always wins. See also
[Scope and authorization to scan](../scanning/scope.md).

![The Scope page: the Scope, Programs and Letters tabs, the counts In scope, Out of scope, Not decided and Waiting, and the list of scope entries with their kind, status and intensity]({{ site.baseurl }}/assets/images/scanning/scope-entries.png)
*Figure: Scope: the entries in effect.*

The page has the tabs **Scope**, **Programs** and **Letters** (see
[Programs and letters](#programs-and-letters)). On **Scope**, four counts at the
top switch the list:

- **In scope**: the scope entries.
- **Out of scope**: the exclusions.
- **Not decided**: found assets that are in neither list.
- **Waiting**: changes that need another person. Shown only under **Strict**
  scan approval, or while a change still waits.

**Add** holds **Add to scope** (or **Request access**) and **Put out of scope**.
**Policy** opens the [scope policy](#scope-policy). **Is it in scope?** checks
targets: it shows what a scan would do with each one, the steps it goes through
and the step that stopped it. Nothing is sent to the targets.
[Changing many entries at once](../scanning/scope.md#changing-many-entries-at-once)
is on the Scope reference page.

### Add to scope

Users who can approve scope changes see **Add to scope**; other members who can
write scope see **Request access**. Outside **Strict** scan approval what they
add takes effect at once; under Strict it is a request that waits for an
approver.

1. Click **Add**, then **Add to scope**. In **What**, type the entry. Its kind is detected for you (use **Change** to
   pick it yourself): domain (`example.com`), IP address (`203.0.113.7`), IP range
   (`203.0.113.0/24`), URL (`https://app.example.com/portal`), repository
   (`github.com/example/web`) or cloud account.
2. For a domain, choose what it **Covers**: the domain and every name below it
   (`*.example.com`), or the domain only. To cover the names below a domain but
   not the domain itself, add an exclusion of exactly that domain.
3. Choose the **Duration**: **Permanent** (names found under it are confirmed
   as yours), or an expiring entry: a preset such as 7 days, 30 days or 1 year
   (only what the policy allows is offered, up to the policy maximum) or a
   **Custom date**. An expiring entry authorizes scans only and never confirms
   names, though names found still join the inventory. The dialog shows the date
   it would expire.
4. Under **Strict** scan approval only, choose the **Deepest probe allowed**:
   **Passive**, **Safe active** or **Intrusive** (T2 needs an expiry
   and an approval). Outside Strict the scan decides how hard it probes.
5. Under **Authorized by**, keep **Our organization owns it** or choose a
   **Letter** of authorization (see [Programs and letters](#programs-and-letters)):
   the entry then authorizes probes only while the letter is valid. Give a
   **Reason** (required for expiring entries, requests and T2; kept in the audit
   log) and an optional description.
6. Click **Add to scope** or **Send request**.

Only entries that name a network location authorize probes: domain, IP address,
IP range, URL (with a concrete host) and repository entries. A wildcard (`*`) is
accepted only where the type has a wildcard matcher (a domain as `*.example.com`
or a host name); the API refuses it elsewhere (`SCOPE_WILDCARD_NOT_ALLOWED`) and
refuses new entries of types that name no network location
(`SCOPE_TARGET_TYPE_RETIRED`). A URL entry needs `http://`, `https://` or `*://`
(any scheme) and a concrete host. A host entry is a name, `*.name` or one address;
use a range or CIDR entry for a network. Stored entries that the platform
guardrails refuse (a public suffix, the deny list, an oversized range) cover
nothing.

**Add many at once.** Paste a list into **What**: one value per line, or
separated by commas or spaces, so a spreadsheet column works. Each value's
kind is detected, repeats are counted once ("N repeated, counted once"), and
values that are not recognised are listed so you can remove them. The
**Covers** choice, the duration and the deepest probe apply to the whole
list. A list holds up to 1,000 values; they are sent in batches of 200 with
at most one identity check, and the result shows what was added, what was already in
scope and what was refused, with the reason. (API:
`POST /api/v1/scope/targets/bulk`, with optional `expires_in_days` and
`max_tier` applied to every item.)

The dialog tells you whether the entry needs approvals (Strict only) or takes
effect at once. When your organization asks for
[re-verification](../identity/two-factor.md#re-verification-policy) on sensitive actions (off
by default), you confirm your identity first. Under Strict, a
member's request is limited to one name or address (no wildcard or range), is
always one-off and at most T1. Some targets are always refused, whatever the settings: public suffixes,
government and military names (unless the organization has verified that domain, below), shared-provider apexes used as wildcard roots,
link-local and cloud-metadata addresses, and very large public ranges.

The In scope table shows each entry's kind, status (**Active**, **Pending
approval**, **Expired**, **Inactive**, **Rejected**, **Replaced**), deepest probe, reason and
who added it. Row actions: **Edit**, **Deactivate**, **Activate** and **Extend**,
and **Remove**. Under Strict, activating and extending need approval, and an
edit that widens scope sends the entry back to pending. A repository entry that
a CI trust keeps says **Managed by the CI trust {name}** (with whether a verified
pipeline has been seen); it changes through the trust, so its only action is
**Open the CI trust**, and other repository entries offer **Set up CI for these
repositories**. An address, range or CIDR entry wholly inside a range a CDN
or edge provider publishes is labeled with the provider (see
[Edge addresses](#edge-addresses)).

#### Correct an entry's pattern

An entry's type and pattern never change in place: its approvals, its audit
history and the scans that name it belong to that pattern. To fix a mistyped
pattern (for example a wrong address range), open **Edit** on an active entry
and use **Replace pattern**:

1. Enter the new pattern and why it changes, then click **Show the change**.
   The dialog lists the coverage the new pattern adds and removes (with
   address counts for addresses, ranges and CIDRs), whether the change needs
   approval, and the scan zones that name the old range.
2. Click **Replace pattern**. A new entry of the same type takes the old
   entry's place. It goes through every check and approval of adding an entry
   (the same refusals, the same identity check, and under **Strict** the same
   approvals, even when the new pattern is narrower). It keeps the old entry's
   description, tags, deepest probe and expiry.
3. If no approval is needed, the new entry takes effect and the old one is
   marked **Replaced** at the same moment, so nothing drops out of scope in
   between. If approval is needed, the old entry stays in effect until the new
   one is approved; a rejected replacement leaves it as it was. Only one
   replacement of an entry can wait at a time.

A replaced entry authorizes nothing and keeps its history; find it with the
**Replaced** status filter. One audit event (`scope_target.replaced`) names
both patterns and the reason.

Scan zones are never changed by the replacement itself. When a zone names the
old range and you may change scan zones, tick **Also update the zone** to swap
the range in the same flow; otherwise the dialog tells you to ask someone who
manages scan zones. (API: `POST /api/v1/scope/targets/{id}/replace` with
`{"pattern", "reason"}`, and `/replace/preview` to see the change first;
`attack_surface:scope:write`.)

### Put out of scope

On **Scope**, click **Add**, then **Put out of scope**:

1. Enter **What** (a domain, IP address or range, URL or repository).
2. Optionally block only part of a host: tick the path option, enter a **Path
   prefix** (for example `/admin`) and choose the HTTP methods (or **Block only
   what changes state**).
3. Choose **Why**: **Do not scan** (scans stop, findings stay open), **Not
   ours** or **Retired** (scans stop and, without an end date, the open
   findings of what it matches close as "Asset out of scope"; lifting the
   exclusion reopens them).
4. Enter a **Reason** and, optionally, when it **Ends** (1 to 365 days).

The form opens with a **Suggested** list on top. It offers only what a person
already marked as not ours in the asset list; there are no exclusion
templates. **Use** fills the form; nothing is saved until you save it. Anything
an existing exclusion already covers is left out.

An exclusion that could never match is refused: a reversed range, an
impossible network such as `/33`, a network in an IP address exclusion, or a
URL in a domain exclusion.

An exclusion of an address also stops scanning the names that resolve to it,
except for a CDN or edge provider's shared address, whose exclusion stays on
the address (below).

A new exclusion is in effect at once. Under **Strict** scan approval it is
**Pending approval** instead, and scans still reach the target until someone
other than you, who holds the exclusion-approve permission (owners and admins
by default), approves it. Exclusion statuses: **Excluded**, **Pending
approval**, **Lifted**, **Rejected**, **Ended**. Path exclusions also have a
**Testing mode** (**Blocked**, **Read-only** or, for at most 90 days,
**Allowed**).

From the inventory (select up to 200 assets) or from an asset's page, use
**Mark out of scope**. The dialog asks:

- **Why**: **Not ours** (someone else owns it: sold, a third party, a typo in
  an import), **Retired** (it is gone and will not come back) or **Do not
  scan** (yours, but it must not be scanned: a fragile system, a legal hold).
- **For how long**: **Until re-included**, or **Until** an end date, after
  which scanning resumes by itself.
- **What to exclude**: **Exactly these**, or **By rule** (a suggested pattern
  such as the parent domain or a /24, with a preview of how many assets it
  matches). Exclusions win over every scope entry.

**What happens** lists the effect before you confirm. Every choice stops
scans, coverage, retests and follow-ups for these targets. A permanent **Not
ours** or **Retired** also closes their open findings as "Asset out of scope"
(not counted as fixed), and they leave SLA tracking; re-including them reopens
what closed. **Do not scan**, and anything with an end date, keeps the findings
open. When some of the assets are critical, P0 or known exploited, you must
tick a confirmation first. **Not ours** on exactly the selection also records
that they are not your organization's, so names found again under them stay
out too. Every action offers **Undo** (re-including needs the scope delete
permission). A member with limited data access can close findings only with
exact rules (one name or address); **By rule** is then turned off with the
reason. **Archive** (up to 100 at once), next to it, hides assets from the
default list and does not change scanning.

Assets that are **Not ours**, **Retired** or archived, and their
findings, also leave the lists and the figures. Each page says how many are
hidden. **Do not scan** hides nothing. See
[What leaves the lists](../scanning/scope.md#what-leaves-the-lists).
An archived or retired asset that is
[seen again](../scanning/scope.md#archived-or-retired-but-seen-again) comes back
into the lists until you decide.

### Edge addresses

An address that belongs to a CDN, edge, hosting or shared cloud provider
serves many organizations. The inventory and the asset drawer label it
*provider* **edge** (or **hosting**, **shared**), label a name or service
served through it **Behind** *provider*, and show its ports as **Provider
ports**. You decide about such an address: a scope entry on one is on hold, and scans skip it, until you answer it in the **Not decided** view of the Scope page.

To stop scanning one, click its label on the address (you need scope write)
and confirm **Add to out of scope**. The dialog explains that scanning a
shared edge address tests the provider, not your systems, and says what the
exclusion stops: names served through a shared edge address keep being
scanned (web ports only); otherwise how many names with a dedicated address
in the excluded range stop too, with a sample. It adds one **Do not scan**
exclusion through the normal path (same permission, audit and approval
rule). See [CDN and edge addresses](../scanning/easm.md#cdn-and-edge-addresses).

Addresses in the built-in list of CDN and shared front-end ranges are not
offered for scope. On the Decisions card the one-click add takes only addresses
with strong ownership evidence (for example, inside a network your organization
set); every other address is added from its own row after you read it.

**How an exclusion reaches the sensors.** Every way a scan starts (scheduled,
manual or quick scans, workflow runs and each later step, automation,
validation and retests) leaves excluded targets out of the job, and cuts a
range around excluded addresses instead of dropping it. A job with a range
also carries the nearby address exclusions, so the sensor cuts its ranges
again (sensor v0.20.0 or later; the port scanner gets them as
`-exclude-hosts`), and a web job carries the excluded paths, which the
sensor's forwarder refuses to request, whatever the method. A **Read-only**
path rule limits the whole job to GET and HEAD instead. nuclei jobs with a
web scope run only on a sensor that confines its tools' network. With job
signing, the signer refuses to sign a job that names an excluded target.
When a sensor picks a job up, its targets are checked again, so an exclusion
added while the job waited still applies, and the sensor's own local policy
narrows it further. Results for addresses the job was not given are
dropped. The scan preview and the run page list the targets exclusions left
out, with the rule that matched. Every step is described in
[How scope and exclusions reach sensors](../scanning/scope-to-sensors.md).

### Assets nobody has classified yet

An inventory asset that no scope entry
covers and nobody excluded or marked not yours is scanned like the rest, on
your own installation and on your organization's own sensors. On the hosted
service, its shared sensors make only low-impact checks (common ports at a low
rate, the home page and `/.well-known/`, certificate and technology
fingerprinting). Platform guardrails keep it
passive when it sits on a shared, CDN or cloud network, nothing is known
about its network, names of three or more domains point at its address
(shared hosting), or it is a name outside your domains. A name that resolves
only through a wildcard DNS record stays passive until a scope entry covers it; the hosted service's shared
sensors wait until a person confirms it.
**Settings › Scanning › Scope policy** > **Scan unclassified assets** decides this. **Off (passive only)** stops these scans everywhere, and Strict scan
approval always means Off. **Low-impact (default)** and **Full** differ only on
the hosted service's shared sensors; elsewhere both mean the scan's own
intensity. A port scan of a name reaches only the web ports while an
address it resolves to is not in scope, or while the name is served through
a CDN or edge provider's shared address. Exclusions and **Not ours** always
win. See [Unclassified assets](../scanning/scope.md#unclassified-assets).

### Approvals

Shown under **Strict** scan approval, or while something still waits. The
**Waiting** view is one queue for both entries ("Adds to scope") and
exclusions ("Puts out of scope"), one row per change: what it covers, who
asked and when, and the approvals so far. Click **Approve** or **Reject** on a
row; its More menu has **Remind approvers** and, when nobody else can approve,
**Approve as the only owner**. Select several rows to **Approve** or **Reject**
them at once: one dialog lists the changes, and changes you may not decide
(your own requests, ones you already approved) are left out and counted. You
can never approve your own request as an ordinary approver, and approving
widening entries can require a fresh identity check. As the only owner you
confirm it is you with any way you sign in.

![The Waiting view of the Scope page: a cloud account, an out-of-scope rule and repositories that wait for a second administrator, each with Remind approvers]({{ site.baseurl }}/assets/images/scanning/scope-approvals.png)
*Figure: Scope changes waiting for another administrator's approval.*

### Domain proof

Proving that you control a domain is in **Settings › Scanning ›
Scope policy**, section **Proved domains**. Proof does not put anything in
scope; scope entries do. See
[Proof of control](../scanning/scope.md#proof-of-control) for the steps and for
when proof is needed.

![The Proved domains section of the Scope policy settings: Prove a domain, two verified domains and one waiting for its TXT record]({{ site.baseurl }}/assets/images/scanning/scope-domain-proof.png)
*Figure: Settings, Scope policy, Proved domains.*

### Networks

**Attack surface › Discovery**, section **Your networks**, holds your **network
starting points**: AS numbers (`AS64500`) and
organization names that are yours. Each is looked up in public routing data
(RIPEstat; the value is sent there): an AS number lists the address ranges it
announces, which you can add as scope entries, and an organization name lists
the AS numbers registered to it (**Add as AS number**). **Add starting point** takes the
**Kind** (**AS number** or **Organization**) and the **Value**; **Look up
again** refreshes one. Prefixes of a cloud or CDN provider that serves many
organizations are not offered as scope entries, and ranges larger than the
platform allows are refused. Removing a seed keeps the scope entries you added
from it. An administrator can turn the lookups off under **Attack surface ›
Monitoring**, in which case seeds are kept but not looked up.

### Scope policy

**Settings › Scanning › Scope policy** (`/settings/scope`) sets how scope may
change. Only scope approvers can edit it; saving can ask you to confirm your
identity, is audited and notifies every administrator.

The settings are grouped as **Changes**, **Found assets** and **Limits**. The
most used ones:

| Setting | Options | Default |
|---|---|---|
| **Approvals for widening** (Strict only; otherwise it reads **Applies at once**) | Default (one, when there are two or more admins), None, One approver, Two approvers | Default |
| **One-off entries** (requests: Strict only) | Approvers; members request, or Approvers only, or Off | Approvers; members request |
| **Longest one-off entry** | 1 to 30 days | 7 |
| **Default deepest probe** | T0 passive, T1 safe active (T2 is never a default) | T1 |
| **Add discovered names automatically** | on or off | on |
| **Review discovered assets first** | on or off | off |
| **Confirming an asset adds it to scope** | on or off | on |
| **Scan unclassified assets** | Off (passive only), Low-impact (default), Full | Low-impact |
| **Addresses your names resolve to** | Add automatically (default), Ask for each, Never suggest | Add automatically |
| **Hold shared provider addresses until answered** | on or off | on |
| **Widest range one scan target may name** | /8 to /24 | /16 |
| **Automatic coverage** | on or off | on (off under Strict until turned on) |
| **Require proof for CI scopes** | on or off | off |
| **Path discovery** (under **Advanced**) | on or off | on |

The **In effect now** section shows the resulting approval count, whether
active probes need domain proof (set by the platform operator), the scan
approval mode and that scope checks are always on.

- When **Add discovered names automatically** is off, names found under a
  permanent entry stay *discovered*, in the inventory, until a person
  confirms them (a scope entry still lets scans reach them).
- **Review discovered assets first** makes names outside every permanent
  entry wait in **Attack surface › Review** before they join the
  inventory. It applies to names pasted into an asset group and to
  hosts of an imported recon directory too: off, they join the inventory as discovered
  and get passive checks only. It never changes what may be scanned.
- **Confirming an asset adds it to scope** adds the exact entry when a
  person confirms a domain, subdomain or public address as yours. Under
  Strict scan approval, confirming records ownership only.
- **Scan unclassified assets** shows "Strict scan approval is in force, so
  this is Off for now." while scan approval is Strict.
- **Automatic coverage**: every asset your scope covers gets the checks its type
  needs (DNS, ports, HTTP probe, templates) on a schedule and when it appears or
  changes, with no scan to set up. Scope, exclusions, scan windows and the
  platform's guardrails still decide what may be scanned, and intrusive checks
  never run this way.
- **Require proof for CI scopes**: off, the repositories a CI trust names are in
  scope as soon as the trust is saved, and a verified pipeline run is shown as
  evidence; on, a CI trust's new repository entries wait until a verified
  pipeline run under them.

## Programs and letters

**Scoping › Scope › Programs** (`/programs`) lists the bug-bounty and disclosure
programs you test under their published rules; **Import program** (needs the
programs write permission) takes the program's scope as pasted text or a file (a
platform CSV export, a Burp Suite scope file, a plain list or another CSV), with
optional rules (what the program forbids, a rate limit, a required User-Agent and
headers, testing windows and notes). In-scope targets become scope entries and
out-of-scope items program exclusions; they take effect when you accept the
program's rules, and **Accept and import** records that acceptance with your
name. The catalog of public programs is empty today, because its
[feed](../operations/feeds.md#status) has no release yet. Once it has, you can **Follow** a program: following creates
the entries inactive, so only passive monitoring runs until someone accepts the
rules and scope on the program page. A private program stays locked until you
accept its terms and confidentiality, and every view of it is audited. Program
targets are scanned only from your organization's own sensors, never from shared
sensors. Events about a private program's assets reach only the notification
channels you attach to it.

A program's scope can also be synced from the program's published scope file or
its platform's researcher API. Both are read from public addresses
only (a private range the platform operator opened for integrations does not
apply to them), and a failed sync says what went wrong in one fixed sentence,
for example "could not connect" or "credentials refused".

**Scoping › Scope › Letters** (`/scope/letters`) keeps your **letters of
authorization**. **Upload letter** takes the signed letter with a **Title**,
**Issued by**, **Valid from** and **Valid until** and an optional reference. A
letter authorizes nothing by itself: a scope entry that names it as its
authorization source (**Authorized by**, **Letter**) goes through the normal
approval rules and authorizes probes only while the letter is in effect. A letter
that is revoked (**Revoke**, for people who can approve scope) or expired stops
every entry naming it. **Download** returns the stored file.

## Threat model

**Scoping › Threat model** has two tabs.

### Threats

**Threats** (`/threat-model`) derives attack techniques per crown jewel, maps
them to MITRE ATT&CK and scores them by coverage.

1. Under **Generate a threat model**, choose a crown jewel in **Crown-jewel
   scope** and click **Generate** (needs the assets write permission). With no
   crown jewels yet, use **Manage crown jewels**.
2. Open a model from **Threat models**. It shows **Coverage**, **Threats**,
   **Open**, **Mitigated** and **Covered** (by a compensating control).
3. The **Threats** table lists each threat's attacker, attack path, technique,
   tactic, mitigation, status (Open, Mitigated, Covered, Accepted, Theoretical),
   score and evidence, with filters. The **Coverage matrix** tab shows ATT&CK
   coverage and downloads an ATT&CK Navigator layer.
4. Click **Refresh** to regenerate the model after the inventory changes.

Threats are derived; they are not edited by hand.

### Attacker profiles

**Attacker profiles** (`/attacker-profiles`) describes the adversaries that
exposure assessment and threat models reason about.

1. Click **New profile**.
2. Enter the **Name** and a **Description**.
3. Pick the **Profile type**: External (Unauthenticated), External (Stolen
   Credentials), Malicious Insider, Supply Chain Compromise or Custom.
4. Set **Network access** (external, internal or physical), **Credential level**
   (none, user or admin), whether it **Can establish persistence**, its **Tools**
   and its **Assumptions**.
5. Click **Create**.

Built-in profiles are marked **Default** and are read-only. Custom profiles can
be deleted from the row menu (this cannot be undone). Creating and deleting
profiles needs the attacker-profiles write permission. A cycle chooses which
profiles it assumes on its **Attacker profiles** tab.
