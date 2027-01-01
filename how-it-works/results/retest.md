---
title: Retesting a finding
parent: Results and findings flows
grand_parent: How it works
nav_order: 6
description: How a retest is requested or scheduled, how a sensor re-runs the check, and how the result moves the finding.
---

# Retesting a finding
{: .no_toc }

A retest runs the check that found an issue again, against the same target,
to see whether it is still there. You can request one on a finding, the
platform queues one when a fix is claimed, and continuous retest re-checks
findings on a schedule. A passing retest closes the finding by default; your
closing mode and your retest settings can make a person confirm it, or keep the
finding open.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
  autonumber
  actor P as Member, fix claim or schedule
  participant F as Platform
  participant S as Sensor
  P->>F: retest this finding
  F->>F: allowed? status, not a secret or a person's finding,<br/>active asset, target in scope
  F->>F: limits: once per 10 min per finding,<br/>3 per asset, 20 manual or 50 automatic at a time
  F->>F: retest queued (one at a time per finding)
  F->>S: check task (and a reachability probe)
  S->>F: result
  F->>F: target answered? same template as the last sighting?<br/>no scan saw it after the check?
  alt still found
    F->>F: reproducible: resolved goes back to confirmed,<br/>fix applied goes back to in progress
  else not found
    F->>F: not reproducible: closing mode Automatic resolves,<br/>Review first proposes, Off keeps it open
  else unreachable, blocked at the edge, changed template or no answer
    F->>F: inconclusive: nothing moves
  end
```

1. A retest needs the verify permission. The finding must be open or
   resolved, not a leaked secret or a finding from a person, on an active
   asset whose target passes the scope gate. A scanner's report you imported
   from a file (a Nessus export, for example) is not a person's finding: it is
   re-checked by importing a newer report of the same scan (the **Retest**
   row of **Proof of fix** offers **Import newer results**), or by a retest
   check you attach (**Add check** in the same row).
2. Limits keep retests from flooding a host: one per finding every 10
   minutes, 3 in flight per asset, and per organization 20 manual and 50
   automatic at a time.
3. The platform queues a task for a sensor, with a reachability probe for
   template checks. The task is taken and signed like any scan task.
4. A retest that does not settle within 30 minutes (2 hours for a version
   check) is inconclusive.
5. **Still found** moves the finding back to work. **Not found** stamps it
   not reproducible, and your [closing mode](../../user-guide/closing-findings.md#closing-mode)
   decides: **Automatic** (the default) resolves it, **Review first** puts it in
   **Ready to close**, **Off** keeps it open. With **Close confirmed fixes**
   turned off (under **Automatic retests**), it always stays open for a person.
   **Inconclusive** moves nothing.
6. Continuous retest is off until an owner or administrator turns it on
   (**Settings > Findings and assets > Finding lifecycle**,
   **Automatic retests**). It then picks findings every 24 hours by default
   (6 to 168), up to 200 a day by default (1 to 2,000).

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The retest cannot be sent | Retest inconclusive at once | Check that a sensor with the tool is online |
| The target does not answer | Inconclusive: unreachable | Check the target and the sensor's network |
| A CDN, a WAF or a sign-in page answers in place of the service | Inconclusive, with the reason | Allow the scanner addresses there, or check by hand |
| The template changed since the finding | Inconclusive: template changed | Wait for the next scan to re-baseline |
| A scan saw the finding after the check | Inconclusive | Nothing; the newer sighting wins |
| The sensor cannot send this check | Inconclusive, and the reason says so | Use a sensor that can, or check by hand |
| An automatic retest reached an internal address over another network path (with or without a proxy pool) than the scan that last saw the finding | Inconclusive | Retest by hand, or scan over the same path |

## Security

- A retest is limited to your organization and your data scope, and its
  target passes the scope gate when queued and again when a sensor takes it.
- A custom retest check that probes intrusively needs another person's
  approval before it can run.
- Every status a retest moves is on the finding's timeline and in the audit log.

## Related

- [Re-verify a finding](../../user-guide/07-validation.md#re-verify-a-finding)
- [Retest queue](../../user-guide/07-validation.md#retest-queue)
- [Finding status lifecycle](finding-lifecycle.md)
