---
title: Finding deduplication
parent: Results and findings flows
grand_parent: How it works
nav_order: 2
description: How the platform recognizes a finding it already has, whatever tool or report it comes from, and what a new sighting changes.
---

# Finding deduplication
{: .no_toc }

The same issue is reported again and again: by every scan, by two tools, by a
CI pipeline and an import. The platform computes its own key for each
finding, so each issue on each asset is one finding with one history. A new
sighting updates that finding; it never creates a second one.

1. TOC
{:toc}

## The flow

```mermaid
flowchart TD
  F["A finding in a report"] --> SP["Several CVEs: one finding per CVE"]
  SP --> K["Key computed by the platform:<br/>asset + what the issue is<br/>(rule, location, package, CVE...).<br/>The tool's own fingerprint is only a hint"]
  K --> OLD["Older keys of the same finding<br/>recognized too"]
  OLD --> EX{"A finding with this key<br/>in your organization?"}
  EX -- no --> NEW["New finding (suppression rules applied)"]
  EX -- yes --> CL{"Closed?"}
  CL -- "resolved" --> RO["Reopened (see the lifecycle)"]
  CL -- "false positive, accepted,<br/>duplicate" --> KEEP["Stays as decided,<br/>sighting recorded"]
  CL -- open --> UP["Updated: last seen,<br/>details refreshed"]
  RO --> UP
```

1. A finding that names several CVEs becomes one finding per CVE.
2. The platform computes the key from the asset and what the issue is. The
   tool is not part of it, so two tools that find the same issue on the same
   asset report one finding.
3. Keys from older versions of the platform are still recognized, so an
   upgrade does not duplicate findings.
4. A new key creates a finding, with your suppression rules applied.
5. A known key updates the finding: last seen, scan, branch and commit always;
   title and description take the latest text; severity and score keep the
   highest unless you overrode them; status, assignee and resolution never
   change. A resolved finding reopens; a false positive, accepted risk or
   duplicate stays as decided.

## Two checks of the same thing

Two scanner templates can test the same thing at the same address. For
example, two templates both request `/robots.txt` and match the same answer.
Each gives its own finding, because the template is part of what the issue
is. The platform links the two as one issue:

- each finding keeps its own status, history and evidence;
- the first finding's history says "Also found by the check ...";
- the second raises no new notification, and the dashboard counts the issue
  once;
- on the asset's web paths and in the endpoint panel, the two show as one
  item, at the higher severity, with "Also found by" naming the other check.

Which templates test the same thing is a curated list that ships with the
platform and is updated without a release. You can unlink two findings from
either finding's page; they are not linked again.

## When a decision stays with its finding

A false positive, an accepted risk or a duplicate is a decision about one
problem. From v0.36.2 it does not move to another one:

- a code finding keeps the decision for its own code only; a problem later
  reported on the same line without its code is a new, open finding;
- a decision made on a finding without code does not move to the first code a
  scanner reports on that line;
- a decision made on a secret known by its mask only does not move to a secret
  identified by a keyed hash, and the other way round;
- two weak parameters of one web address are two findings, and a decision on an
  address with several parameters does not cover a result that names one of them.

The decided finding keeps its decision and history, and the timelines of the two
name each other. After the upgrade a false positive may come back once for this
reason: if it is the same problem, decide the new finding the same way.

## Long values

From v0.36.2 a finding is not left out because a value is too long. A web address
up to 16 KB is stored complete; a longer one is stored with its first 16 KB and a
hash of the complete address. A rule id, tool name, branch, correlation id or
resource name that is too long is stored shortened with a hash, and a link that is
too long is left empty; the complete rule id, correlation id, resource name and
link are in the finding's source data, up to 4,096 characters each. A title or a
rule name is cut at 500 characters and no complete copy is kept. The import result
counts the findings stored with a shortened value.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Two reports send the same new finding at once | One finding, sighted twice | Nothing |
| The same issue at a new location (for example a moved line of code) | A new finding | Mark the old one a duplicate of the new one |
| A finding you resolved by hand is seen again on an asset the report may not change | It stays resolved | Check the asset's owner and the sensor's scope |
| A pull request adds another copy of code that is already in the file, and the existing copy was marked not a real issue | The new copy is a new finding: it is shown in the pipeline and counted by the gate | Triage the new copy on its own |

## Security

- Keys are unique per organization; the same issue in two organizations is
  two separate findings.
- Leaked secrets are keyed with a value private to your organization, so the
  key reveals nothing about the secret.
- A report cannot choose which stored finding it updates: the tool's
  fingerprint is only a hint.
- Identical code that appears several times in one file is told apart by its
  order in the file. A scan that saw only some of the copies (a pull request
  scan that reports only what the change added) never takes over the key of
  a copy it may not have seen: its results become findings of their own, so
  a decision on one copy never hides another.

## Related

- [Status workflow](../../user-guide/05-exposures-and-findings.md#status-workflow)
- [Finding status lifecycle](finding-lifecycle.md)
- [Known false positives](../../user-guide/known-false-positives.md)
