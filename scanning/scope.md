---
title: Scope and authorization to scan
parent: Scanning
nav_order: 1
---

# Scope and authorization to scan

**Scope** is what your organization may actively probe.

See how it works: [Signed jobs](../how-it-works/scans/signed-jobs.md).

- An **active scope entry** authorizes the full scan of what it covers.
- An inventory asset that no entry covers, and that nobody excluded or
  marked "Not ours", is **unclassified**. By default your own sensors, and
  every sensor of a platform you host yourself, scan it in full; the platform
  sensors of the hosted service give it low-impact checks only. The setting
  Off, or Strict scan approval, keeps it passive on every sensor. Platform
  guardrails keep shared, CDN, cloud and unknown
  networks and names outside your domains passive
  ([Unclassified assets](#unclassified-assets)).
- **Exclusions** and **Not ours** always win.
- A verified domain is proof of control, never authorization.

There is no switch that turns the scope checks off. How each decision is
enforced on the way to a sensor is in
[How scope and exclusions reach sensors](scope-to-sensors.md).

Manage scope under **Scoping > Scope**, with the tabs **Scope**, **Programs** and
**Letters**. Proving a domain is in **Settings > Scanning > Scope
policy**, section **Proved domains**, and your networks are listed on
**Attack surface > Discovery** (both with the Attack surface module); the old
**Domain proof** and **Networks** addresses redirect there.

On **Scope**, the counts at the top switch between four views:

| View | Count | Shows |
|---|---|---|
| **In scope** | entries (with "Covers n known assets" under it) | the scope entries, every status |
| **Out of scope** | exclusions | the exclusions, every status |
| **Not decided** | found assets in neither list | what scans do with them today ([Unclassified assets](#unclassified-assets)), entries on a provider's shared addresses to settle, and the assets themselves with the inventory's bulk actions |
| **Waiting** | changes | changes that need another person; shown only while the organization's scan approval is **Strict** or a change still waits |

Each view has its own address (`/scope?view=out`, `?view=undecided`,
`?view=waiting`), so a link opens it directly. The organization's rules are in **Settings > Scanning > Scope policy**.

One **Add** button in the header, whatever the view, offers **Add to scope**
(or **Request access** when another person must agree) and **Put out of
scope**. While you type one value in Add to scope, the dialog says how many
known assets the entry brings into scans, counted over the assets you may see.
You can also drop a .txt or .csv file on the box (or choose one, up to 1 MB):
its values join the box, one per line, and nothing is sent until you add them.

With nothing in scope yet, the In scope view shows three steps: **Paste what
you own** (domains, IP ranges, repositories, cloud accounts, one per line),
**Check the impact**, **Done**. Until then, found assets are **Not decided**.

## Patterns

| Entry | Covers |
|---|---|
| `example.com` | exactly `example.com` |
| `*.example.com` | `example.com` and every name below it, at any depth |
| `*.example.com` plus the exclusion `example.com` | the names below `example.com`, not `example.com` itself |
| `203.0.113.10`, `203.0.113.0/24`, `203.0.113.10-203.0.113.20` | those addresses |

Matching ignores case and one trailing dot, and compares internationalized
names in their ASCII form. A name grant never becomes an address grant: an
address is covered only by an address, range or CIDR entry, never because an
in-scope name resolves to it.

**A private range needs a sensor that reaches it.** When you add one, the dialog
asks **Which sensor reaches it?**. With one sensor it is already chosen. Choosing
needs the right to manage scan zones. An entry that no sensor reaches says so in
the list, with **Choose sensor**.

**Exclusions always win.** An exclusion matching the target, its URL or
`host:port` forms, or the inventory name of the asset behind it, refuses the
probe on every path. An exclusion of a dedicated address also stops the names
that resolve to it ([below](#exclusions-and-the-names-behind-them)).

## Exclusions

An exclusion (**Scoping > Scope**, **Out of scope**) has a kind, shown as
**Why**:

| Kind | Scans | Open findings of what it matches |
|---|---|---|
| **Do not scan** (`do_not_scan`, the default) | Stop | Stay open |
| **Not ours** (`not_ours`) | Stop | Close as resolved with the reason "Asset out of scope", when the exclusion has no end date |
| **Retired** (`retired`) | Stop | The same as Not ours |

A permanent **Not ours** or **Retired** exclusion in effect, or a "Not ours"
decision on an asset, closes the open findings of the assets it matches with
the closure reason `out_of_scope`. These never count as fixed. Lifting the
exclusion reopens them to their previous status. Remediation tasks, tickets
and SLA follow the findings, and each pass is audited
(`scope_exclusion.effects_applied`).

A member with limited data access can add only exact closing rules (one host
name or address, no wildcard, network or range): otherwise
`CLOSING_RULE_NEEDS_FULL_ACCESS`. A permanent one that matches no
asset they can see, or also one they cannot,
[waits for approval](#members-who-see-only-part-of-the-assets).

Approval of closing rules:

- approving a waiting **Not ours** or **Retired** exclusion, or putting a lifted one back, shows how many open critical,
  P0 or known exploited findings it would close, and asks you to confirm. The API answers
  `409 EXCLUSION_CLOSES_CRITICAL_FINDINGS` until the request has `{"confirm_critical": true}`;
- when the organization leaves **Strict**, waiting exclusions that would close such findings stay waiting until a person
  confirms them;
- an exclusion that waits for approval says **Not in effect yet**, that scans can still reach the target until then, and
  who can approve.

An exclusion that could never match is refused: a reversed range
(`203.0.113.9-203.0.113.1`), an impossible network (`203.0.113.0/33`), a
network in an IP address exclusion, or a URL in a domain exclusion.

### What leaves the lists

An asset that an exclusion in effect matches (temporary ones
included), that is marked not your own, or that is archived is stored as out of
scope. Its findings and exposures carry the same mark. Nothing is deleted and
no finding status changes by the mark. The mark is cleared when the asset is in
scope again. Each change writes one audit entry (`asset.out_of_scope`,
`asset.back_in_scope`) with its cause and the number of open findings
concerned.

**Not ours**, **Retired** and archived assets are hidden:

| Where | What you see |
|---|---|
| Asset list and its counts | The assets are left out. The page says how many are hidden and why ("Out of scope hidden: 15 archived, 4 retired"), and **Show** brings them back |
| Findings list, its counts, groups, views and export | Their findings are left out. **Out of scope hidden (N)** with **Show** brings them back |
| Dashboards and the executive summary | Not counted. One line says how many open findings are out of scope, with a link |
| Attack surface and attack paths | The assets are not counted, and a path ends there |

**Do not scan** hides nothing. The asset and its findings stay in every list and
count with the label **Do not scan**, and deadlines run.

In the API, `out_of_scope=exclude|only|include` works on the asset and finding
lists, and `exclude` is the default. A client that asks for changes by date must
send `out_of_scope=include`. Otherwise it misses what arrived while the asset
was out of scope. An operator can turn the hiding off with
`SCOPE_HIDE_OUT_OF_SCOPE=false`.

### Archived or retired, but seen again

An archived or retired asset that proves to be in use more than a day
later is visible and counted again with its findings, labelled **Archived, seen
again** or **Retired, seen again**.

- **What counts as proof:** a scan or imported file reports a finding on it, it
  answers a web, certificate or port scan, or a CI run scans the repository. A mere
  listing does not count, such as a name lookup, a certificate log, a code host's
  repository list, an inventory or a sync of another platform.
- **Your decision stays.** The archive or the exclusion is not undone, and neither
  are the scan rules.
- **You answer.** The **Findings** tab of the asset asks whether to bring it back or
  keep it hidden. Kept hidden, it is not asked about again. For many, select them in
  the inventory and choose **Keep hidden** or **Bring back** under **More actions**
  (at most 100 at a time). A retired asset is brought back by ending its exclusion on
  the Scope page.
- **Limits.** An asset known only through a sync of another platform stays hidden, and
  so does a repository that only a sensor scans without finding anything.
- **No finding is reopened** and no ticket moves. Findings that a retired exclusion
  closed reopen only when somebody ends the exclusion.
- **API:** `out_of_scope_kind` also has the values `archived_seen` and `retired_seen`;
  `POST /api/v1/assets/bulk/keep-hidden` (`assets:write`, at most 100 assets).

### Exclusions and the names behind them

- **A dedicated address.** An exclusion of an address, range or CIDR also
  stops every name that resolves to it, on every dispatch path: scans,
  workflow steps (names, asset ids and named open ports), coverage and the
  claim-time re-check. The gate reads your organization's resolution records
  (and what a probe of an asset id reaches) before it matches exclusions. A
  failed lookup stops the dispatch.
- **A domain.** A domain exclusion also leaves out the addresses that the
  inventory records for the name: as a bare address, a URL or `host:port` on it,
  and inside a range. Other names on the same address stay in scope, and a
  shared CDN or edge address is not left out. The address stays out until the
  link in the inventory or the exclusion is removed.
- **A URL.** A URL exclusion compares scheme, host, port and path, and covers
  what is under the path: `https://app.example.com/admin` also covers
  `/admin/users`, not `/administrator`. It also covers URLs with
  parameters in a segment (`/admin;v=1/users`) or an encoded slash. When the
  entry covers a whole site (a scheme or a port of a host), crawls, HTTP probes,
  screenshots, template and web application scans leave out the whole host.
  When it covers one path, the host stays in scans, and an HTTP probe follows no
  redirects on it. Screenshots, and probe tools your own sensors declare, have
  no setting for redirects; the run says so. To keep every tool away from a
  host, exclude the host by its name.
- **Other names of an asset.** A domain or repository exclusion
  also leaves out an asset that had the excluded name before a rename, that an
  asset with the name was merged into, or that records it as its host name, with
  its addresses. The run, the preview and the asset page say which name it was.
  Closing findings goes by the present name only.
- **A shared CDN or edge address.** An address inside a range a CDN, edge or
  hosting provider publishes for a shared front end serves many
  organizations. Its exclusion stays on the address: it blocks the address
  itself (bare, `host:port`, URL, and inside range targets), and the names
  served through it keep being scanned through the edge, with their port
  scans capped to the web ports. An address labeled an edge only by its
  network holder or its CDN record counts as dedicated here.

The platform labels such addresses and you decide. A scope entry on one is on
hold until you answer it ([scope policy](#scope-policy-settings)); an address
without an entry is excluded with one click (**Add to out of scope** on the label). See
[CDN and edge addresses](easm.md#cdn-and-edge-addresses).

Addresses in a published edge range are not offered for scope. On the
**Review** tab, the one-click add takes only addresses with strong ownership
evidence; every other address is added from its own row after you read it.

The bulk exclusion preview (`POST /api/v1/scope/exclusions/bulk/preview`)
says what an exclusion would stop before you save it: `resolving_names` and
`resolving_sample` (names in your data scope that it also stops), for a
shared front end `edge` and `names_unaffected`, `open_findings`, and
`closing_needs_full_access`.

## Members who see only part of the assets

A member whose data access is limited cannot decide for the whole
organization.

| What they do | What happens |
|---|---|
| Add a pattern, a network, a target that discovers names, or an exact name or address that matches no asset they can see | It **waits** for approval by someone with access to all assets, in every scan approval mode. Owners and administrators can always approve. Only those who can approve are told. |
| Add one exact name or address that matches an asset they see, and none they do not | It follows the scan approval mode, as for anyone else. |
| Add an exact name | It does not discover further names unless they ask for it. An administrator can turn discovery on. |
| Add a permanent **Not ours** or **Retired** exclusion for one exact name or address that matches nothing they can see, or also something they cannot | It waits for approval. An exclusion that only stops scans follows the scan approval mode. |
| Change, activate, lift or remove an existing target or exclusion | Only for one exact name or address that matches an asset, where they see every asset it matches. Otherwise `SCOPE_ENTRY_NEEDS_FULL_ACCESS`. They can still correct their own waiting request, or delete it to take it back. An exclusion of one exact name counts as matching the dedicated addresses recorded for the name too. |
| Change the scope settings | Refused (`SCOPE_SETTINGS_NEED_FULL_ACCESS`), also when they may approve scope targets. |
| Add or remove a network, or answer **Ours** or **Not ours** for one | Refused (`NETWORK_NEEDS_FULL_ACCESS`). |
| Import or reactivate a [bug bounty program](../how-it-works/integrations/bug-bounty.md) | Entries that overlap your organization's own scope wait for approval. |

A waiting entry takes effect by itself once the member who asked for it sees
everything it reaches. Entries already in effect stay in effect.

An API key never has access to all assets, whoever created it. A script can get
`status: pending` (approve it in the console), and a change to a wider entry
gets `403`.

An exclusion in effect is **lifted**, not removed, so it can be put back.

## Two people change one entry

When two people change the same scope entry or exclusion at the same
time, the later save is refused (`409 SCOPE_ENTRY_CHANGED`). The page loads the entry
again and says that somebody changed it. A script reads the entry again and repeats
the change. Removing an exclusion follows the same rule.

## Entries

Each entry has a status and a tier ceiling:

- **Status.** Only `active` authorizes. The others are `inactive`, `expired`,
  `rejected`, `superseded` (replaced) and `pending` (waiting for
  approval, under Strict scan approval or for a
  [limited member's wide change](#members-who-see-only-part-of-the-assets)).
- **Permanent or one-off.** A one-off entry has an expiry (default 7 days, at
  most the organization's maximum, never more than 30) and a reason. It stops
  authorizing the moment it expires.
- **Intrusive entries** follow their own limit, set by an owner: 7, 30
  (default), 90 or 365 days, or permanent. Long and permanent T2 entries are
  confirmed periodically (see below).
- **Highest tier** (`max_tier`): `t0` passive only, `t1` non-intrusive active
  checks (the default), `t2` intrusive. The tier is a ceiling only while the
  organization's scan approval is **Strict**: then a probe above an entry's
  tier is refused with `tier_exceeds`. In **Off** (the default) and **On** an
  entry is a list of targets, and how hard a target is probed is the scan's
  choice (its intensity and the approval rules).
- **Discovery.** A permanent domain entry with discovery on is a root for
  [attack surface monitoring](easm.md): Certificate Transparency and DNS
  checks watch it, and names found under it join the inventory.

| Tier | Means | Examples |
|---|---|---|
| T0 | No traffic to the target beyond DNS | subdomain discovery, DNS resolution, code and dependency analysis |
| T1 | Non-intrusive active checks | port scans, HTTP probes, crawling, nuclei templates (intrusive, DoS, fuzzing and brute-force templates are always excluded) |
| T2 | Intrusive | DAST. Derived targets are never fed to it. Needs a verified domain when the platform requires proof, and a T2 entry under Strict |

![The Scope page: the Scope, Programs and Letters tabs, the counts In scope, Out of scope, Not decided and Waiting, and the list of scope entries with their kind, status and intensity]({{ site.baseurl }}/assets/images/scanning/scope-entries.png)
*Figure: Scope entries in effect.*

An exclusion that is in effect and gets a **later end date** stays in effect in
every scan approval mode, with no new approval. The change
is audited with the old and the new end date, and the exclusion approvers and
administrators get an in-app notice, "Scope exclusion extended". An earlier end
date keeps its rules (under Strict, another exclusion approver with a recent
sign-in).

### Changing many entries at once

Select entries with their checkboxes (or the header checkbox for the page,
then **Select all N that match** while a filter or search is on, up to 200)
and pick an action in the bar: **Activate**, **Deactivate**, and under
**More**: **Move out of scope**, **Set highest intensity**, **Set end date**,
**Add tags**, **Remove tags**, **Export selected (CSV)** and **Delete**.

- Before anything changes, the confirm says what the change does to scans,
  for example "Removes 37 assets from scans" or "Adds 12 assets to scans".
  It counts only the assets you can see. On a very large inventory it may
  say the assets could not be counted in time.
- Each entry follows the same rules as changing it alone: under Strict scan
  approval a widening entry waits for approval, and an entry a CI trust
  manages changes only through the trust (its checkbox is disabled).
- A change that widens testing (activating, a higher intensity, a later or
  no end date) may ask you to confirm your identity
  ([below](#widening-scope)), once for the whole batch.
- Entries that did not change are listed with the reason. Each changed entry
  is audited on its own, with an id shared by the batch.
- **Move out of scope** adds an exclusion for what each entry names, then
  deactivates the entries.

The **Filters** button has **Kind**, **Status** and **Shared provider**
("&lt;provider&gt; shared" or "&lt;provider&gt; edge"), which lists the entries on a
provider's shared addresses.

API: `POST /api/v1/scope/targets/bulk/actions` (`attack_surface:scope:write`)
applies one action to up to 200 entries and answers a result per entry;
`POST /api/v1/scope/targets/bulk/preview` (`attack_surface:scope:read`)
answers `assets_entering` or `assets_leaving`; `GET
/api/v1/scope/targets/providers` and `GET /api/v1/scope/targets?provider=`
serve the provider filter.

## Widening scope

Creating, activating, extending or raising the tier of an entry, and removing
or shortening an exclusion, **widen** scope. Every widening needs the scope
write permission (`attack_surface:scope:write`), is audited and notifies every
owner and administrator. It is a sensitive action: you are asked to confirm
your identity only when your organization turned that on (off by default, see
[Re-verification policy](../identity/two-factor.md#re-verification-policy)).
Narrowing (deactivating, deleting, an earlier expiry, a lower tier) is always
one step.

Whether a second person must agree follows the organization's **scan
approval** setting (**Settings > Scanning > Scan approval**, owner only), or
the platform administrator's policy when the platform forces one:

| Scan approval | Scope changes |
|---|---|
| **Off** (default) | A widening takes effect at once. No requests, no approvals, no tier ceilings. A wide change by a [member who sees only part of the assets](#members-who-see-only-part-of-the-assets) still waits. |
| **On** | The same for scope. Approval rules apply to **scans** (for example intrusive scans, or active scans of production assets), not to scope entries. |
| **Strict** | A widening waits for approval by other approvers (the organization's approval count; by default one when the organization has two or more administrators, and always at least one for a T2 entry). Members only **request** a one-off entry. New exclusions wait for another approver. Entry tiers are ceilings. |

Under Strict, a pending entry shows how many approvals it still needs and who
can give them (owners, administrators and members with the scope approval
permission, never the person who asked). They are told in-app, by email and
on the organization's notification channels; **Remind approvers** sends the
request again, at most once an hour. When nobody else can approve (an
organization with a single owner), the owner who asked may approve the
entry themselves with a reason and a code from their authenticator app.
This is recorded in the audit log and every administrator is told; nothing
is ever approved automatically.

![The Waiting view of the Scope page: a network, a domain, a cloud account and an out-of-scope rule that wait for a decision, with Approve and Reject]({{ site.baseurl }}/assets/images/scanning/scope-approvals.png)
*Figure: Under Strict scan approval: a cloud account and an exclusion waiting for approval.*

When an organization leaves Strict, entries and exclusions still pending are
put into effect by an hourly job, audited as a system decision, and the
administrators are told once.

### Confirming intrusive (T2) entries

A T2 entry that lasts longer than the confirmation period (every 90 days by
default; an owner sets 30 to 180) is confirmed by an approver: "Keep T2 for
`<pattern>`?" arrives in-app, by email and on the channels, and the
**Waiting** view offers **Keep T2**. Without a confirmation within 14 days
the entry falls back to non-intrusive (T1) probes. It is not removed;
raising it to T2 again is a widening. These limits apply to entries marked T2
under every scan approval setting.

### Scope policy settings

The page has three sections, plus the proved domains list:

- **Changes**: who must agree to widen scope, one-off entries, and the
  deepest probe for new entries.
- **Found assets**: what happens to assets in neither list and to names
  and addresses that discovery finds.
- **Limits**: the widest range one entry may name. Automatic coverage, info
  checks, the CI proof rule and **Path discovery** (the search for hidden paths
  on web services) are under **Advanced** there.

| Section | Setting | Values | Default |
|---|---|---|---|
| Changes | Approvals for widening (Strict only) | default, 0, 1, 2 | default: `min(1, administrators - 1)` |
| Changes | One-off entries (requests: Strict only) | approvers only; approvers, and members request; off | approvers, and members request |
| Changes | Longest one-off entry | 1-30 days | 7 |
| Changes | Default deepest probe (of new entries) | `t0`, `t1` | `t1` |
| Changes | Longest intrusive (T2) entry (owners only) | 7, 30, 90, 365 days, permanent | 30 days |
| Changes | Confirm long intrusive entries every (owners only) | 30-180 days | 90 days |
| Found assets | Scan unclassified assets | Off (passive only), Low-impact, Full | Low-impact (Off under Strict scan approval). What each value does depends on the sensor ([below](#unclassified-assets)) |
| Found assets | Addresses your names resolve to | Add automatically, Ask for each, Never suggest | Add automatically (nothing is added under Strict) |
| Found assets | Add discovered names automatically | on, off | on |
| Found assets | Confirming an asset adds it to scope | on, off | on |
| Found assets | Review discovered assets first | on, off | off |
| Found assets | Hold shared provider addresses until answered | on, off | on |
| Limits | Widest range one scan target may name | /8 to /24 | /16 |

Settings search finds each section by name.

- **Hold shared provider addresses until answered**: on by default. This is a
  safety floor, not an approval step: until someone answers them in the
  **Not decided** view of the Scope page, scans skip the scope entries on a
  provider's shared addresses. Names that point at them are still scanned.
- **Addresses your names resolve to**: with **Add automatically**, an address
  joins scope as its own entry only when a network you declared holds it (your
  AS number or a range it announces) and more evidence agrees. Two or more
  such addresses in one of your ranges add that range. Without a declared
  network nothing is added, and shared, CDN and hosting addresses never are.
  Each entry follows your approval rules and is audited, and administrators
  are told. An entry you remove is not added again. The other addresses wait
  on **Attack surface > Review**.
- **Add discovered names automatically**: a name discovery finds under a
  permanent scope entry is confirmed as yours. Off: such names stay
  *discovered* until a person confirms them (a scope entry still lets scans
  reach them).
- **Widest range one scan target may name**: a /16 by default. Choose a
  wider range (down to a /8) only to scan whole internal networks. Raising it
  is recorded in the audit log at high severity and every administrator is
  told. Saved scans
  with a range wider than the new limit are refused at their next run.
- **Review discovered assets first**: off (the default), what discovery
  finds joins the inventory at once. On, names outside every permanent entry
  wait in **Attack surface > Review** before they join the inventory.
  This also applies to names pasted into an asset group and hosts of an
  imported recon directory. It never changes what may be scanned.
- **Confirming an asset adds it to scope**: a person who confirms a domain,
  subdomain or public address as yours also adds the scope entry for exactly
  that name, with the same checks, notice and audit. Addresses
  behind your names are never added this way. Under Strict scan approval
  confirming records ownership only.

## Ownership of discovered names

Discovered assets join the inventory at once; scope decides what is
actively scanned. Besides scope, an asset must not be refused by its
**attribution**:

- names the organization marked "Not ours", and every name below them, are
  never actively probed;
- dependencies and monitor-only names, and names a person put back to
  `needs_review` or `candidate`, are not actively probed;
- names discovery found that nobody has decided on yet are
  [unclassified](#unclassified-assets);
- a name that resolves only through a wildcard DNS record is passive
  (`wildcard_only`) until an active scope entry covers it or a person confirms
  that very name (**Confirm and allow scanning** on the asset). The platform
  sensors of the hosted service always need the confirmation.

Names covered by a permanent scope entry are confirmed automatically.
Decisions on the rest, and on the addresses your names resolve to, are on
**Attack surface > Review**. See
[Attack surface monitoring](easm.md#review).

## Unclassified assets

An inventory asset is **unclassified** when no scope entry covers it and
nobody excluded it, marked it "Not ours" or held it for review. (The scan
target filter uses the same word for an asset without a type; that is
unrelated.) **Settings > Scanning > Scope policy > Scan unclassified
assets** decides what it gets:

| Value | Unclassified assets get |
|---|---|
| **Off (passive only)** | Passive checks only, until an entry covers them, on every sensor. Strict scan approval always means Off. |
| **Low-impact (default)** | On your own sensors, and on every sensor of a platform you host yourself: the same as **Full**. On the platform sensors of the hosted service, low-impact active checks: the tools naabu, httpx, nuclei, dnsx, tlsx, subfinder, rdap and asn; the ports 21, 22, 25, 53, 80, 110, 143, 443, 465, 587, 993, 995, 3306, 3389, 5432, 8080 and 8443; at most 10 requests per second and 2 at a time; HTTP requests to `/` and `/.well-known/` only; nuclei templates tagged `tech` or `exposure` at severity info. Never custom templates, callbacks (interactsh) or top-ports lists, and never an intrusive (T2) job. When a sensor claims a job beyond this profile, the platform fits the job to it or refuses it with `low_impact`. |
| **Full** | The scan's own intensity. |

`GET /api/v1/scope/settings` says what applies now in `not_decided_scans`: `own_sensors` (`off` or
`full`) and, on the hosted service, `platform_sensors` (`off`, `low_impact` or `full`).

**Platform guardrails** keep an unclassified asset passive in Low-impact and
Full alike (refusal `guardrailed`); no organization setting turns them off:

- an address in a CDN, shared-hosting or cloud-provider network (its own
  record says CDN, its network's holder is a provider, or it is in a
  published CDN edge range);
- an address nothing is known about (no network data);
- an address that names of three or more registrable domains resolve to
  (shared hosting);
- a name under none of the organization's registrable domains (its scope
  entries and verified domains);
- anything that cannot be placed, and every asset when a lookup fails (fail
  closed).

Before the guardrails, the gate itself refuses the platform deny list,
names under a rejected name, wildcard-only names and exclusions. An
unreadable setting counts as Off. The exact scope entry always makes a
guardrailed asset scannable.

**Port scans of names.** A port scan of a name reaches only the web ports
(80, 443, 8080, 8443) while an address the name resolves to may not be
probed on its own, or nothing is known about its addresses (refusal
`web_ports_only`). This applies to names in scope too. A name served
through a CDN or edge provider's shared front end gets only the web ports
even when a scope entry covers the edge address. Add the address, or
your own prefix offered on **Attack surface > Review**, to scope for a
full port scan.

## Web paths

A path exclusion (**Scoping > Scope**, **Out of scope**, **Path prefix**) keeps web
tools away from part of a host. It has a **Testing mode**: **Blocked**,
**Read-only** or, for at most 90 days, **Allowed**. Web jobs carry these
rules as their web scope, and the sensor's forwarder enforces them on every
request. nuclei, validation and retest jobs with a web scope run only on a
sensor that confines its tools' network. See
[How a path exclusion becomes web scope](scope-to-sensors.md#how-a-path-exclusion-becomes-web-scope).

## Proof of control

A **verified domain** proves that your organization controls a domain's DNS.
It is proof, not authorization: a scope entry is still required. Proof is
needed only when the platform administrator turns on **Require a verified
domain before platform sensors scan a target** (in the platform console,
**Scanning > Platform scanning**; off by default). Then:

- a job goes to shared platform sensors only when every target is at or under
  a verified domain;
- an intrusive (T2) probe needs one on any sensor.

The **In effect now** section of the scope policy shows whether the platform
requires proof.

![The Proved domains section of the Scope policy settings: Prove a domain, two verified domains and one waiting for its TXT record]({{ site.baseurl }}/assets/images/scanning/scope-domain-proof.png)
*Figure: Proved domains.*

To verify a domain, open **Settings > Scanning > Scope policy**,
section **Proved domains** (needs the Attack surface module and
`attack_surface:scope:write`), add the domain and publish the TXT record
shown:

| Host | Value |
|---|---|
| `_openctem-verify.example.com` | `openctem-domain-verification=<token>` |

Then choose **Check now** (up to 10 checks per organization per hour). The
platform checks every verified domain again about every 12 hours; a domain whose
record is gone becomes **failed** and stops counting as proof. Verifying a
domain here never enables sign-in for it: SSO domains are set up by the
platform administrator. Public suffixes and shared consumer domains are
refused.

## Platform guardrails

The platform operator sets these; no organization can change them.

| Setting | Effect |
|---|---|
| Require a verified domain before platform sensors scan a target | Platform console, **Scanning > Platform scanning**. Off by default. On: platform sensors scan only targets at or under a verified domain of the organization, and intrusive (T2) probes need one on any sensor. Changing it needs a super administrator, a fresh authenticator code and a reason; it is audited and the other platform administrators are emailed. The environment variable `SCOPE_ACTIVE_PROOF` is retired: the API refuses to start while it is set. |
| Scan approval policy | Platform console, **Settings > Scan approval**: the platform default or a per-organization override (`tenant_controlled`, `off`, `on`, `strict`). |
| Public suffixes | No entry may be, or wildcard, a public suffix (`*.com`, `*.co.uk`, `*.azurewebsites.net`) |
| Government and military names | Refused. An organization that has verified such a domain (**Settings > Security > Sign-in**, section **Verified domains**, DNS proof) may add that domain and its subdomains to its own scope without a platform exception; other organizations are not affected, a lapsed proof stops lifting the rule within seconds, and the entry is audited as `government_rule_lifted_by_verified_domain` |
| Shared provider apexes | Refused as wildcard roots (`*.amazonaws.com`); exact names under them stay allowed |
| `0.0.0.0/0`, `::/0`, link-local and metadata addresses | Refused |
| `SCOPE_DENY_EXTRA` | The operator's own comma-separated domains and CIDRs that no organization may target |
| `SCOPE_MAX_PUBLIC_CIDR_V4` / `_V6` | Largest public range an entry may cover: `/16` and `/32` by default |

A deny-listed target is refused at dispatch too, even inside an
organization's own entry.

## Private networks

Private addresses and internal names are not authorized by scope entries but
by [scan zones](../sensors/zones.md): a private target is accepted only when
one of your zones covers it, and is scanned only by that zone's sensors.
When the platform operator allows it, a private range can also be an
[instance scan zone](../sensors/shared-sensors.md#instance-scan-zones)
assigned to your organization, which shared sensors scan for you.

## The gate, check by check

Every target goes through the same ordered checks before a sensor may receive
it. The first check that fails refuses the target with its code (table below).

```mermaid
flowchart TD
    T(["Target: name, address, URL or asset"]) --> V["1. Valid target?"]
    V -- no --> R1["invalid_target"]
    V -- yes --> X["2. Matches an exclusion?"]
    X -- yes --> R2["excluded"]
    X -- no --> D["3. On the platform deny list?"]
    D -- yes --> R3["deny_list"]
    D -- no --> A["4. Attribution allows active probes?"]
    A -- no --> R4["rejected, needs_review, candidate,<br/>dependency, monitor_only, wildcard_only"]
    A -- yes --> E["5. An active scope entry covers it?"]
    E -- no --> U["Unclassified asset the setting<br/>and the guardrails allow?"]
    U -- no --> R5["no_entry, entry_pending, entry_expired,<br/>entry_inactive, guardrailed"]
    U -- yes --> P
    E -- yes --> P["6. Proof needed and missing?"]
    P -- yes --> R6["proof_required"]
    P -- no --> DS["7. Outside the person's data scope?"]
    DS -- yes --> R7["out_of_data_scope, not_an_asset"]
    DS -- no --> TI["8. Tool tier above the entry's tier?"]
    TI -- yes --> R8["tier_exceeds"]
    TI -- no --> Z["9. Routed to a zone with sensors?"]
    Z -- no --> R9["zone_none, zone_no_sensor,<br/>zone_sensor_mismatch"]
    Z -- yes --> OK(["Queued for the zone's sensors"])
    OK --> SG["On claim: this gate again (SCOPE_CHANGED if nothing is left),<br/>the sensor's grant, zone and scan windows;<br/>then the sensor's local policy and target guard"]
```

1. Malformed, loopback, link-local and metadata addresses are invalid;
   private addresses are valid only inside one of your scan zones.
2. Exclusions always win.
3. The operator's guardrails (below).
4. Names marked "Not ours", awaiting review, dependencies, monitor-only
   names and wildcard-only names are never actively probed
   ([Ownership](#ownership-of-discovered-names)).
5. Only `active` entries authorize. A target no entry covers goes on only
   when it is an unclassified inventory asset that the setting and the
   guardrails allow ([Unclassified assets](#unclassified-assets)). On the
   hosted service's platform sensors its jobs are held to the low-impact
   profile unless the setting is Full.
6. When the platform requires proof, a job on platform sensors and a T2 probe
   need a verified domain ([Proof of control](#proof-of-control)).
7. The person who triggered the run (or the scan owner, for scheduled runs)
   must be allowed to act on the asset. This check comes before the tier check,
   so a target the person may not scan is reported as out of their data scope
   and reveals nothing about the scope entries that cover it.
8. Under Strict scan approval, each entry's highest tier caps the probes it
   allows.
9. See [Scan zones](../sensors/zones.md#how-a-target-is-routed).

The gate runs when a scan is created or edited, when a run is triggered, for
every target a workflow step derives from an earlier step, for validation and
retest jobs, and for `POST /api/v1/scope/check` (which dispatches nothing).
When a sensor claims a task, the platform runs this gate again on the task's
targets with the inputs recorded at dispatch: targets that left scope since the
task was queued are removed, and a task with none left fails with
`SCOPE_CHANGED` ([Scans and scan runs](scans-and-runs.md)). It also checks the
sensor's grant, its zone and the scan windows, and the sensor then applies
its own local policy and target guard before any tool starts. Every point
where an exclusion is enforced is listed in
[How scope and exclusions reach sensors](scope-to-sensors.md).

## Check before you scan

`POST /api/v1/scope/check` (`attack_surface:scope:read`) runs the whole gate for up to 200
targets or asset ids without dispatching anything, and answers for each one
whether it is allowed, why not, and what would fix it. Every refusal on any
path carries the same codes.

- A target no entry covers is shown as **Not decided**, with what it gets
  under the organization's setting, not as refused. Its `via.kind` is
  `undecided`.
- A person who may read scope but not run scans gets the scope answer only:
  no name is resolved and no address is shown.
- Checks are limited per person and per organization (30 and 120 a minute);
  past the limit the API answers `429` with `Retry-After`.
- The reason names the entry that matters even in a scope of thousands of
  entries.
- A target that only a private bug-bounty program covers answers
  `no_entry` to a person outside that program. Its members and the organization's
  owners get the full answer. What a scan may do is unchanged.

In the console, **Is it in scope?** on the Scope page runs this check for up
to 50 targets and shows, for each one, the answer (Tested, Not decided,
Waiting for approval, or what stops it) and the steps a scan goes through:
platform rules, out of scope, in scope, proof, and for a private target the
scan zone it runs from. The step that stopped it is marked, and the fixes the
check offers are buttons on the row. It also opens from an asset's row menu,
from the command palette, and from a link such as
`/scope?check=app.example.com`.

The codes:

| Code | Meaning | Typical fix |
|---|---|---|
| `no_entry` | No scope entry covers the target, and it is not an unclassified asset the setting allows | Add an entry, or request a one-off |
| `guardrailed` | No entry covers it and a platform guardrail keeps it passive | Add its exact scope entry, if it is yours |
| `low_impact` | No entry covers it, so the hosted service's platform sensors give it low-impact checks only, and this job goes beyond them | Add it to scope for the full scan, or use your own sensor |
| `web_ports_only` | An address the name resolves to is not in scope, so a port scan of the name reaches only the web ports | Add the address to scope |
| `wildcard_only` | The name resolves only through a wildcard DNS record | Confirm that name on the asset (**Confirm and allow scanning**) |
| `provider_address` | Only entries on a provider's shared address cover it, and nobody has answered them yet | Answer them in **Not decided** on the Scope page |
| `constrained` | Only port- or path-limited entries cover it, and the job could reach other ports or paths | Narrow the job, or widen the entry |
| `program_platform` | Only bug-bounty program entries cover it, and platform sensors never probe those | Use your own sensor |
| `entry_pending`, `entry_expired`, `entry_inactive` | Covered only by an entry that is not in effect | Approve, renew or activate it |
| `tier_exceeds` | Covering entries allow a lower tier (Strict only) | Raise the entry's tier |
| `excluded` | An exclusion matches | Remove the exclusion |
| `rejected`, `needs_review`, `candidate`, `monitor_only`, `dependency` | The asset's attribution does not allow active probes | Review the asset |
| `proof_required` | Proof is required and the target is not under a verified domain | Verify the domain |
| `deny_list` | Platform policy | Contact the platform operator |
| `invalid_target` | Malformed, loopback, link-local, metadata, or private outside a zone | |
| `unresolved` | The name has no DNS answer from the platform or your sensors | Check the name |
| `zone_none`, `zone_no_sensor`, `zone_sensor_mismatch` | Scan-zone routing | Add or fix a zone |
| `zone_sensor_new` | Every sensor of the zone is still New and takes passive work only | Raise the trust of one |
| `zone_sensor_no_private` | The zone's sensor does not allow private targets on its host | Allow them there |
| `ambiguous_zone` | Several zones with different sensors hold the address | Pick the scan zone |
| `vantage_out_of_scope` | A sensor resolves the name to a private address that is excluded or rejected | Review that address |
| `out_of_data_scope`, `not_an_asset` | The person may not act on this target | |

A target typed as a URL or `host:port` follows the rule of a bare name: a host that is
a single label (`https://db`, `https://cache:6379`) is `invalid_target`, in the scope check, scan
create and every dispatch. The platform never resolves a name only a network knows (a single label, a
special-use suffix such as `.local`, `.internal` or `.svc`, a name in its own hosts file), and looks
every other name up without its resolver's search domains. Zone routing treats such a name as
unresolved unless one of your sensors resolves it, and the shared-sensor check treats it as internal.
The answer never shows the address a refused name resolved to (`resolved` is not set).

A scan that picked its scan zone is checked inside that zone: a target that several sites' zones hold
(the same private range at two sites) is not refused as ambiguous once the zone is picked
(`scan_zone_id` on `POST /api/v1/scope/check`).

For each refused target the answer also lists `remedies`, best first: run
on your own sensor (when one is online), verify the domain, lower the
intensity (when the target is allowed at that tier), and remove it. The
**Targets** step of the scan form shows them in that order.

A scan that names refused targets is refused as a whole at creation
(`TARGET_OUT_OF_SCOPE`, with each target and its code). At run time, refused
targets are skipped with a warning on the run.
