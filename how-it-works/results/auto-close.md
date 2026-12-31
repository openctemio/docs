---
title: Automatic closing
parent: Results and findings flows
grand_parent: How it works
nav_order: 5
description: How a scan that no longer sees a finding closes it, proposes the close for review, or leaves it open.
---

# Automatic closing
{: .no_toc }

A finding closes by itself only when the same check looked again at the same
target, over a healthy path, and the issue was gone. The platform checks that
the scan really covered the host, then your organization's closing mode
decides whether it closes, waits for a person in **Ready to close**, or stays
open.

1. TOC
{:toc}

## The flow

```mermaid
flowchart TD
  A["A scan task finished<br/>and its results are applied"] --> CE{"Operator setting<br/>for automatic closing"}
  CE -- off --> K["Nothing closes"]
  CE -- "enforce (default) or dry run" --> R{"Usable scan? finished cleanly,<br/>nothing quarantined, coverage<br/>declared, one tool"}
  R -- no --> K
  R -- yes --> CA["Covered hosts: the task's targets,<br/>minus hosts not fully covered"]
  CA --> CD["Open findings of the same tool and profile<br/>on those hosts, not in this scan,<br/>not from people (pentest, manual, bounty)"]
  CD --> X{"Leaked secret, or the<br/>template changed?"}
  X -- yes --> ST["Marked not seen recently,<br/>stays open"]
  X -- no --> G{"Over 100 findings and over<br/>half of the tool's open ones?"}
  G -- yes --> RTC["Held: proposed in Ready to close,<br/>unless your closing mode is Off<br/>(dry run: recorded only)"]
  G -- no --> DRY{"Dry run?"}
  DRY -- yes --> LOG["Recorded only"]
  DRY -- no --> M{"Your closing mode"}
  M -- Off --> K
  M -- "Review first" --> RTC
  M -- "Automatic, critical, P0 or<br/>known exploited" --> RTC
  M -- Automatic --> CL["Closed as fixed by a covered scan"]
  RTC --> PER["A person confirms or keeps it open"]
```

1. The operator's setting comes first. It defaults to enforce, so your closing
   mode decides; an operator who keeps a dry run closes nothing, and the
   platform records what it would have closed.
2. The scan must have finished cleanly, with one tool and nothing quarantined,
   and must say what it covered.
3. Only hosts the task really covered count. When the sensor reports how each
   target ended, a partial scan still counts for the targets that finished;
   without that, only a full scan counts. A host that blocked the scan, rate
   limited it or did not answer is never covered.
4. Candidates are open findings last seen by the same tool and scan profile
   on those hosts, that this scan did not report. Findings from people and
   leaked secrets never close this way.
5. One clean look is enough; there is no waiting period.
6. If a scan would close more than 100 findings and more than half of the
   tool's open findings on those hosts, it is held for review: something may
   have blinded the scanner.
7. Your closing mode decides: **Automatic**, the default, closes (critical, P0
   and known exploited findings wait for review unless the owner allows them),
   **Review first** proposes every close, **Off** closes nothing.
8. A closed finding that a later scan reports again reopens.

The scan must also match the one that last saw the finding:

- the settings (checks, severities, tags, own templates, excluded paths,
  intensity, depth), the address and the port. Pace settings may differ;
- the timeout and the retries: the same or higher;
- for an internal address, the scan zone (both in the same one, or both in none).

Otherwise the finding stays open, and its timeline says why. A retest, or a
scan with the earlier settings, settles it. A repository scan closes only
findings of the branch it scanned, and nothing closes while a repository has no
default branch or several. Results of an older commit add findings but close and
reopen nothing (GitHub and GitLab).

Also:

- a check that could not be sent, or got no answer, keeps its findings open;
- a finding a person [kept open](../../user-guide/closing-findings.md#ready-to-close)
  is not closed by a later scan, until a scan finds it again;
- when a pipeline runs one tool in several jobs, what one job reports stays open
  whatever the others report. The finding closes when no job reports it and as many
  clean scans ran as when it was last reported.

In an organization that has or had a proxy pool, a scan closes a
finding on an internal address only when it took the same way through the network
as the scan that last saw it: directly, or through the same pool.

A repository scan (CI run or sensor scan) also needs the rules it
ran: see [what counts as a covered scan](../../user-guide/closing-findings.md#what-counts-as-a-covered-scan).

{: .note }
> A passing [retest](retest.md) and a source that reports an issue as mitigated
> follow the closing mode too. Tenable.sc findings need more: a
> [host check of the same machine](../integrations/connectors.md#security) that
> proves the fix, never only a scan that no longer lists them.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Nothing closes after a clean scan | The run's receipt says why (dry run, partial, another tool, or a closing mode of Review first or Off) | Check the operator setting and the scan's coverage |
| Many findings held | Entries in **Ready to close** marked as held | Check that the scan really saw the hosts, then confirm or keep |
| A finding closed wrongly | **Recently auto-closed** | Reopen it within 7 days with one click |

## Security

- Every step is limited to your organization's findings and hosts.
- Confirming a proposed close needs the verify permission (and a recent
  sign-in when your organization asks for re-verification), and is checked
  again when it applies.
- Every close and proposal is recorded in the audit log.

## Related

- [Closing findings](../../user-guide/closing-findings.md)
- [What counts as a covered scan](../../user-guide/closing-findings.md#what-counts-as-a-covered-scan)
- [Ready to close](../../user-guide/closing-findings.md#ready-to-close)
- [Skipped steps and coverage gaps](../scans/partial-runs.md)
