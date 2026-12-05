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
