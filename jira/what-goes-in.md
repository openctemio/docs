---
title: What goes into the CTEM space
parent: Run CTEM in Jira
nav_order: 1.5
description: Which results become Finding issues in the CTEM space, for pre-go-live testing and CI code scans, and how OpenCTEM selects what reaches Jira.
---

# What goes into the CTEM space
{: .no_toc }

The CTEM space is for weaknesses someone must fix and Security must check.
If every raw scanner result becomes an issue, the real work drowns and
reports stop meaning anything. This page sets the line for the two sources
that produce the most noise: testing before go-live and code scans in CI.

1. TOC
{:toc}

## Testing before go-live: yes

Findings from testing a system before it goes live belong in the CTEM space.

- Set **Environment** to the environment that was tested (Staging or UAT).
- Put them under one campaign **Epic** for the release, for example
  `[CAMP-210] Pre-go-live test, customer portal 2.0`.
- **Critical and High findings must be Closed, or covered by an approved
  Risk Exception, before go-live.** The "Go-live blockers" filter below lists
  what is left.
- When the system goes live with a finding still open, **keep the same
  issue**: change Environment to Production and let the due date follow the
  production SLA. Do not close it and open a new one; its history (who knew,
  since when) is the evidence.

## Code scans in CI: only what needs action

CI scanners report on every branch and every pull request. Most of those
results are fixed before anything is merged, so they stay in CI.

| Result | Into the CTEM space |
|---|---|
| Results on feature branches and pull requests | No. They stay in the CI system and block or warn there |
| A secret found in code (key, password, token), on any branch | **Always**, with the `secret` tag. A secret in history is exposed even after the commit is reverted: it must be rotated |
| Confirmed Critical and High code findings on the main or release branch of an application that is deployed | Yes, Finding Source = CI scan |
| Dependency (SCA) findings on the main or release branch of a deployed application, for a CVE that is known exploited or exploited in the wild | Yes, with the `kev` tag and the CVE in Vulnerability ID |
| Medium and lower code findings, dependency CVEs with no known exploitation | No. The development team handles them in its own backlog |

When one change fixes many results (one library upgrade that removes twenty
CVEs, one shared helper used in many places), create **one** finding, or in
Full one Remediation Task linked to the findings it fixes. Count the change,
not the scanner lines.

## With OpenCTEM

OpenCTEM takes in every result from every source, removes duplicates, groups
related results and keeps the full history. Only the findings you select go
to Jira:

- **When to create issues** sets a minimum severity or priority class, always
  includes known exploited findings, chooses the finding status at which the
  issue is created (as soon as found, after triage, or when a fix is under
  way), and caps issues per day. See
  [Connect OpenCTEM](connect-openctem.md#11-decide-when-issues-are-created).
- A person can still create an issue for any finding.
- Remediation tasks file one issue for a fix that covers several findings.

So the line above is enforced in OpenCTEM, and Jira receives only the work
someone has to do.

## Count production separately

Production exposure is what an attacker can reach today. Pre-go-live and CI
findings are important, but they are a different number. Keep them apart in
every dashboard and report:

| Number | Filter |
|---|---|
| Production exposure | `project = CTEM AND issuetype = Finding AND statusCategory != Done AND Environment = Production` |
| Pre-go-live | `project = CTEM AND issuetype = Finding AND statusCategory != Done AND Environment in (Staging, UAT, Dev)` |
| From CI | `project = CTEM AND issuetype = Finding AND statusCategory != Done AND "Finding Source" = "CI scan"` |

Build one gadget per number instead of one total. See
[Boards, filters and dashboards](boards-and-filters.md#dashboards).

## Go-live blockers

Save and share this filter, and check it in the go-live decision:

```text
project = CTEM AND issuetype = Finding AND statusCategory != Done
AND Severity in (Critical, High) AND Environment in (Staging, UAT)
ORDER BY due ASC
```

Add `AND parent = CTEM-210` (the release's campaign Epic) to see one release
only. Findings covered by an approved exception are Risk Accepted, in the
Done category, so they drop out of the list on their own.
