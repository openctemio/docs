---
title: Closing findings
parent: User guide
nav_order: 5.6
---

# Closing findings

A finding can close because a scan no longer finds it. This page explains when
that is allowed, how your organization controls it, and where people review
the closes that wait for a decision.

See how it works: [Automatic closing](../how-it-works/results/auto-close.md).

## The principle

A finding closes only when the same check looks again and the issue is gone.
Nothing else counts as proof of a fix. These never close a finding:

- A scan that was blocked (for example by a WAF or CDN), could not reach the
  target, or was rate limited.
- A partial or interrupted scan.
- A proxy or sensor failure.
- A scan from a different tool than the one that found the issue.
- A scan whose template release changed since the finding was raised. The
  results of two releases are not comparable, so this does not prove a fix.

For a finding on an internal address, also a scan that took another way through the network than the scan
that last saw it: directly, or through another [proxy pool](../sensors/proxies.md#where-a-pool-leads). The timeline says
why the finding stays open. An automatic retest that took another way is inconclusive; a retest a person starts counts. An organization that
never had a proxy pool sees no change.

Two kinds of finding are never closed by absence at all:

- **Leaked secrets.** A secret that is no longer visible has not been made
  safe. It closes when it is rotated.
- **Findings from people** (pentest, red team, bug bounty, audit, incident and
  manual findings). A person closes them. **Audit** is a finding of an internal
  or external audit; **Incident** is the follow-up of a security incident.

## Ready to close

**Findings > Ready to close** lists the closes that wait for a person, with
critical findings first. Each row shows why the finding can close:

- the method, **Scan checked the asset**;
- the tool, the scan and when it ran;
- **Held for review**, shown when many findings disappeared in one scan. This
  is a safety guard against a scanner that is broken or blinded, so a person
  looks before anything closes.

![The Ready to close list: findings that a scan which checked the asset no longer finds, each with Confirm close and Keep open]({{ site.baseurl }}/assets/images/user-guide/ready-to-close.png)
*Figure: Findings, Ready to close.*

For each finding you choose one of two actions:

- **Confirm close** closes the finding as fixed. You are recorded as the
  person who confirmed it.
- **Keep open** needs a reason: still there (checked by hand), the scan cannot
  be trusted, wrong asset, or other with a note.

**Keep open** holds: no later scan closes the finding, and it is
not offered here again after each scan. The finding shows **Kept open by** with
the person, the time and the reason. It ends when:

- a scan finds the issue again;
- a retest somebody asked for passes;
- a person closes the finding, or chooses **Stop keeping open** on it (needs
  `findings:verify`). After **Stop keeping open** the finding stays open, and the
  next scan that does not find it can close it.

Some larger decisions still close a finding that was kept open: taking its asset
out of scope, retiring its source or its pipeline (the confirmation says how many
were kept open by a person), and approving an [exception](exceptions.md) that
matches it. **Reopen: not fixed** is not **Keep open**: a later scan can close
that finding again.

To decide many at once, select several rows. A bulk action covers up to 200
findings. Confirming asks for a recent sign-in; keeping open does not. Each
finding's eligibility is checked again when you decide.

A finding that was seen again after the scan, or changed by someone in the
meantime, is skipped and stays open.

The list also holds findings of repositories. Only findings of the
default branch are offered, and not one that a protected branch still has open.
While a repository has several default branches, none of its findings is offered.
Proposals that are no longer true are withdrawn.

### Who can see and decide

- Anyone with `findings:read` sees the queue for the assets in their data
  scope.
- Confirming or keeping open needs the `findings:verify` permission.
- The sidebar shows a count next to **Ready to close** for people who can
  decide.
- API: `GET /api/v1/findings/closure/proposals` and
  `POST /api/v1/findings/closure/proposals/decide` (confirm or dismiss up to
  200), `GET /api/v1/findings/closure/auto-closed` (the last 7 days) and
  `POST /api/v1/findings/{id}/reopen`.
- `GET /api/v1/findings/{id}/kept-open` says who keeps a finding
  open, and `DELETE` on the same address ends it.

## Recently auto-closed

The second tab, **Recently auto-closed**, lists findings the platform closed by
itself in the last 7 days, with the scan behind each close.

If a close was wrong, choose **Reopen: not fixed** (needs `findings:status`).
The finding reopens as confirmed, the platform records that the automatic close
was wrong, and the reopening does not count as a regression.

## Closing mode

Owners and administrators choose how the platform handles a close in
**Settings > Findings and assets > Finding lifecycle > Closing findings**.

| Mode | What happens |
|---|---|
| **Automatic** | A covered scan that no longer finds an issue closes it. Critical findings wait for review. This is the mode of an organization that never saved one (older organizations included); when the closing policy cannot be read, the platform uses **Review first**. |
| **Review first** | Every close the platform would make waits in **Ready to close** until a person confirms it. |
| **Off** | Only a person closes findings. |

How the platform decides, from a scan that no longer finds an issue to a closed
finding. Valid proof means the same tool, a complete scan that was not blocked, and
the same template release ([the principle](#the-principle)).

```mermaid
flowchart TD
    A["A covered scan no longer<br/>finds the issue"] --> B{"Valid proof?"}
    B -->|no| K["Stays open"]
    B -->|yes| S{"Leaked secret or<br/>finding from a person?"}
    S -->|yes| K
    S -->|no| M{"Closing mode"}
    M -->|Off| K
    M -->|Review first| R["Ready to close"]
    M -->|Automatic| C{"Critical, P0 or<br/>known exploited?"}
    C -->|"yes, unless the owner<br/>allows it"| R
    C -->|no| H{"Many findings gone<br/>in one scan?"}
    H -->|yes, held for review| R
    H -->|no| X["Closed as fixed"]
    R -->|Confirm close| X
    R -->|"Keep open, with a reason"| K
```

Organizations that never chose a mode start in **Automatic**. The API is
`GET` and `PUT /api/v1/organization/settings/closure` (owners and
administrators).

In Automatic mode, a finding counts as critical when its severity is critical,
it is P0, or it is known to be exploited. Only the organization owner can let
covered scans close critical findings without review. This hold is for covered
scans: in **Automatic** mode, a confirmed retest, a fix a source reports (a
connector, or a changed version) and a default-branch CI run close critical
findings too.

### Making the setting looser

Moving to a looser setting is a sensitive change. These changes are loosening:

- Off to Review first or Automatic.
- Review first to Automatic.
- Letting critical findings close without review.

A loosening change:

1. asks you to sign in again;
2. takes effect 24 hours later;
3. notifies the owners and administrators.

Until it takes effect, the stricter setting stays in force. The settings page
shows the waiting change ("A change takes effect on ..."), and anyone allowed
to change the setting can cancel it with **Cancel this change**
(`DELETE /api/v1/organization/settings/closure/pending`). Making the setting
stricter applies at once.

### Platform ceiling

The operator of the platform decides whether scans may close findings at all
on the installation. Scans close by default; while an operator keeps
automatic closing in a dry run, nothing closes automatically, whatever your
organization chose: the platform only records what it would have closed.

Self-hosted operators set this with the environment variable
`INGEST_COVERAGE_AUTO_RESOLVE` (see
[Environment variables](../configuration/environment-variables.md)):

| Value | Meaning |
|---|---|
| `off` | No automatic closing anywhere. |
| `dry_run` | Dry run: the platform logs, counts and audits what it would close, and closes nothing. |
| `enforce` (default), or its alias `tenant` | Each organization's closing mode applies: in **Automatic**, a covered scan closes standard and high findings and proposes critical, P0 and known exploited ones; in **Review first**, every close is proposed; in **Off**, nothing closes. |

Proposed closes are stored in **Ready to close** only with `enforce` (or
`tenant`).

`INGEST_SOURCE_RESOLVE` (a connector such as Tenable.sc reporting a finding
mitigated) and `INGEST_VEX` (a VEX `not_affected` statement) also default to
`enforce`, and a source's mitigated finding passes the same
closing mode: **Automatic** closes it, **Review first** proposes it, **Off**
keeps it. A Tenable.sc finding also needs a check of the same machine
that proves the fix, which connector v0.4.0 or later reports
([Connectors](../how-it-works/integrations/connectors.md#security)).
A VEX statement opens a false-positive request that a person with
`findings:approve` decides. An installation that set a value keeps it.

**A confirmed retest** follows the closing mode too when the organization never saved
its retest settings: **Automatic** resolves the finding, **Review first** proposes
it in **Ready to close**, **Off** keeps it open. The switch **Close
confirmed fixes** (**Finding lifecycle**, **Automatic retests**) turns this off, and a
saved value is kept.

### Proof needed to close

**Settings > Findings and assets > Finding lifecycle**, **Proof needed to close**, decides what a person
needs to close a finding by hand: **A note is enough** (the default),
**Proof for critical findings**, or **Proof for high and critical findings**. With the default, a person who holds **Verify findings**
closes a critical, P0, known exploited, high or P1 finding with a note. The close
is recorded as **Closed without proof**, a re-check is queued where one exists,
and a re-check or later scan that still finds the issue reopens it. Lowering the
level asks for a recent sign-in, is audited high and tells owners and
administrators; raising it applies at once.

## What counts as a covered scan

A scan closes a finding it no longer reports only when it covered the
finding's host:

- **Per target.** When the sensor reports how each target ended, a target
  counts as covered only when it finished (`done`) and no coverage gap,
  unreached target or refused target names its host. One host that stopped
  answering, sat behind an edge block, hit the rate floor or timed out no
  longer stops the other hosts of the run from closing their findings; it
  closes nothing itself. An asset whose host or address the result names as
  uncovered never closes, whichever target it falls under (a subdomain of a
  domain target, an address inside a range). A target without an outcome, or
  a cut-short gap list, counts as not covered.
- **Hosts with nothing found.** With per-target outcomes, a covered target's
  own host can close its old findings of the same tool even when the run
  reported nothing there.
- **Uncovered hosts.** A run that reported coverage gaps (hosts it gave up
  on or that blocked it), unreached targets or targets its local policy
  refused closes nothing on those hosts.
- **Same check.** The same tool and scan profile as the last sighting, and
  the same template release. A finding that recorded no template release is
  marked stale (not seen recently) by a run that reports one, not resolved.
- **Older sensors.** A sensor that does not report per-target outcomes keeps
  the earlier rule: only a full, clean run closes, and only on the assets its
  report named.
- **Held for review.** When many findings disappear in one scan (more than
  100, and more than half of the tool's open findings on those assets), nothing
  closes: every candidate is proposed in **Ready to close** instead.

- **Every tool that reported it.** When several tools report the same problem, it is one finding. It closes only when
  every tool that reported it no longer does, in whichever order they stop. The finding page shows for each source
  whether it still sees the finding. When the tools that still run no longer see it and the others have not run on
  the asset for 30 days, it goes to **Ready to close**; it never closes by itself.
- **Seen again after closing.** When an automatic close was undone in the last 30 days, a scan that does not report the
  finding no longer closes it, unless the scan says that the check ran and got an answer.
- **Held findings** (**Held for a check**) never close by an automatic rule.

- **Repository scans ran the same rules**. When a tool's rules or
  version changed since a code finding was last reported, a CI run or sensor scan
  that no longer reports it leaves it open, marks it **Not seen recently** and
  says why on its timeline. When the new rules report it and then stop, it closes
  as before. The same applies when the record of the scan that last reported it is
  no longer kept (30 days for sensor reports, 90 for CI runs). Dependency and
  container image findings close as before. To find fixed findings that stayed
  open, filter by **Observation**, **Not seen recently**, and close them by hand.

- **Same settings and place**. The later scan ran with the same
  checks, severities, tags, own templates, excluded paths, intensity and depth,
  at the same address and port, with the same or a higher timeout and retries.
  Pace settings may differ. For an internal address it also ran in the same scan
  zone. Otherwise the finding stays open and its timeline says why.
- **Same branch**. A repository scan closes only findings of the
  branch it scanned. Nothing closes while a repository has no default branch or
  several: set one on the repository.
- **Several jobs with one tool**. When a pipeline runs one tool in
  several jobs, for example one per folder, a finding closes when no job reports
  it and as many clean scans ran as when it was last reported. With fewer scans it
  stays open. Scans are counted, not told apart: after somebody ran a finished job
  again by hand, a fixed finding can stay open until a person closes it. A finding
  can also close before its own job has ended, when another job was repeated or
  added; the next report reopens it. One shared run for all jobs (`--aggregate`)
  avoids both.

Imports follow their own rules: a full-coverage import closes findings only
for an uploader who also holds `findings:verify` (otherwise it imports and
closes nothing, and the receipt says `needs_verify`), leaves critical and
known exploited findings open, and closes only findings whose latest
sighting was an upload, never one a platform sensor saw last. A recon
results import never closes findings.

Retests also need evidence that survives a second look:

- A CDN or WAF challenge or block at the finding's endpoint is
  `edge_blocked`, not a fix.
- A retest answered with a refusal (a 4xx status) can be a block and not a fix. It waits in
  **Ready to close** for a person, also in auto mode. An exposed page that now answers 404 or 410
  closes as before.
- A retest of a finding that a scan sighted again after the check ran is
  recorded inconclusive (`seen_after_check`), and the finding stays open.
- A retest answered by a redirect to another page (a login) is inconclusive
  (`auth_changed`), unless the check is about exposure.
- A report observed before a finding was resolved no longer reopens it; a
  report observed after the fix still does.

### A check without a result

A finding stays open when the check that found it has no result, because it was not sent or got no answer. Its
timeline says why.

- A sensor that confines its tools sends only web checks with nuclei: findings of other ports and protocols, and of your own
  templates, stay open unless the sensor says that the check ran. The run log says how many checks could not be sent, and why.
- A retest a sensor cannot send says so, and the finding does not change.
- A host where too many checks got no answer is shown as not fully covered; the other hosts of the run are judged as usual.
- Sensors report unanswered checks from v0.46.0.

## When a detected version changes

Findings matched from your software inventory (a product and version that a
scan, an import or an SBOM reported on an asset, checked against the
vulnerability feed) close when the asset runs another version. The platform
keeps every version each source reported at each place on an asset (a port
such as `tcp/443`, or the host itself), so that one odd reading cannot close
a finding.

- **A new version starts as a candidate.** It replaces the version in use
  only on strong evidence (an authenticated inventory, an SBOM, or an active
  probe at confidence 80 or more, and never weaker than the evidence for the
  current version), or after it was the reading of three scans in a row over
  at least 12 hours.
- **Alternating readings never switch.** Behind a load balancer, a stale
  cache or a blue/green deployment the two versions take turns, the streak
  restarts each time, and the version in use stays.
- **Two versions in one scan are both kept** (for example two copies of a
  library on one page).
- **Some readings never move the version:** a report older than one already
  read, the same report imported again, a partial version ("7.1" against
  7.1.3), a missing version, and a distribution build of the same upstream
  version (a back-port is not an upgrade).
- **Not seen is not gone.** A version that scans stop reporting is not
  replaced; after 30 days without a recent reading its findings become stale,
  never fixed.

Findings are built only on the version in use; a candidate never creates a
finding. A finding closes as "version changed" only when another version
became the one in use at its place, and that close follows the
[closing mode](#closing-mode). In Ready to close it shows as **Reported fixed
by its source**; the proposal's evidence (in the API) names the product, the
old and the new version, the source, the evidence class, the confidence and
the number of sightings. If the old version is seen again before anyone
decides, the proposal is canceled and the finding stays open.

How it works in detail:
[software version history](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/software-version-history.md).

## Out of scope is not fixed

A permanent **Not ours** or **Retired** exclusion, or a "Not ours" decision,
closes the open findings of what it matches with the reason "Asset out of
scope". These closes never count as fixed, and lifting the exclusion reopens
the findings. A **Do not scan** exclusion leaves findings open. See
[Exclusions](../scanning/scope.md#exclusions).

- **No SLA.** Such a finding leaves the SLA (`sla_status` `not_applicable`) instead of counting as
  met or missed, and it is left out of MTTR, fix rate, program, CTEM cycle and risk snapshot
  figures. Re-including the asset reopens it with the deadline it had.
- **Critical findings need a confirmation.** An exclusion that would close open critical, P0 or
  known exploited findings is refused (`409 EXCLUSION_CLOSES_CRITICAL_FINDINGS`, listing them)
  until you confirm; both out-of-scope dialogs ask for it.
- **Tickets.** A linked Jira issue gets a comment and is not moved to done; a linked GitHub issue
  stays open.
- **Audit.** Every such close and reopen is audited (`finding.status_changed`) with the exclusion
  that caused it.

## On a finding

When scans no longer find a finding, its page says so at the top: how many scans, for how long, and how often it came
back. A person who may verify findings closes it or keeps it open there.

The **Proof of fix** block of a finding has a **Covered scan** row. It says why a
scan will or will not close this finding, for example:

- Critical findings wait for review in auto mode.
- Your organization reviews every automatic close.
- Automatic closing is off for your organization.

## Audit

Every confirm, keep open, reopen and change of closing mode is recorded in the
audit log. A loosening change is logged at high severity.

## Related pages

- [Exposures and findings](05-exposures-and-findings.md)
- [Known false positives](known-false-positives.md)
- [Automatic coverage](../scanning/asset-coverage.md)
