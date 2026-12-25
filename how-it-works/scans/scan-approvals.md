---
title: Scan approvals
parent: Scan flows
grand_parent: How it works
nav_order: 2
description: How a scan that needs approval is submitted, approved or rejected, and how the approval lets its runs start.
---

# Scan approvals
{: .no_toc }

When your organization turns on scan approval, its rules decide which scans
need a second person before they run, for example intrusive scans or scans of
crown jewels. The requester submits the scan; named approvers or roles decide.
An approval is tied to the scan's settings: change them and the next run
needs a new approval.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
  autonumber
  actor R as Requester
  actor A as Approver
  participant P as Platform
  R->>P: Submit for approval (scan settings fingerprinted)
  P->>P: older pending request replaced
  P-->>A: approvers notified (named people or roles)
  alt approver approves
    A->>P: Approve
    P->>P: approved once enough approvers agreed
  else approver rejects
    A->>P: Reject, with an optional note
    P-->>R: requester notified
  else nobody else can approve
    R->>P: owner approves own request with a reason and an authenticator code
    P-->>A: administrators notified, audited
  end
  opt run when approved
    P->>P: run started, every check runs again
  end
  Note over P: Every later run checks the approval: same settings, still valid, enough approvers.
```

1. On the scan page, **Submit for approval** creates a request that records a
   fingerprint of the scan's settings. For a target asset group that fills itself
   from a rule, the rule is part of it: changing the rule needs a new approval.
2. The approvers the matching rule names (people or roles) are notified. You
   can never approve your own request as an ordinary approver. From v0.36.3 an
   approver must have access to **every** target of the scan, including the
   members of its asset groups and what its rule chooses. One who does not can
   still reject (`SCAN_APPROVAL_TARGETS_HIDDEN`). When no approver of the rule
   can approve, the owners are told.
3. When enough approvers agreed, the request is approved; with **run when
   approved**, the run starts and passes every check again. **Approve** asks for
   a recent sign-in only when your organization turned on re-verification for
   sensitive actions (off by default).
4. When nobody else can approve, the organization owner can approve their
   own request with a reason and a code from their authenticator app. This is
   audited and the administrators are told.
5. Each run checks for an approval that matches the scan's current settings,
   is still valid and has enough approvals. An approval for one run is used up
   by that run.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The scan runs without a valid approval | A `blocked` run with `SCAN_APPROVAL_REQUIRED` or `SCAN_APPROVAL_PENDING` | Submit the scan, or remind the approvers |
| The scan changed after the approval | **Changed since the last approval** on the scan page | Submit again; the request shows what changed |
| The approved run cannot start | The request is approved, no run appears | The run hit another check (scope, sensors, windows); run it again to see the reason |
| An emergency | No approver available | An owner or administrator can start an emergency run (1 to 24 hours), audited as critical |

## Scan commands

While the organization's scan approval mode is On or Strict,
`POST /api/v1/commands` with type `scan` answers 409 `SCAN_APPROVAL_REQUIRED`. Run the scan from **Scans** and submit it for approval, or
start an emergency run. With approval Off nothing changes.

## Security

- Requests and approvals are read and written only within your organization.
- Approving needs `scans:approve`. Self-approval always needs a fresh
  authenticator code and is only possible for the owner when nobody else can
  approve.
- Approving a run is separate from approving scope: approved scope entries
  are also recorded by the job signer, which refuses to sign a job outside
  them. See [Signed jobs](signed-jobs.md).

## Related

- [Scan approvals in Discovery](../../user-guide/04-discovery.md#scan-approvals)
- [Scan approval settings](../../user-guide/10-settings-and-integrations.md#scan-approval)
- [Scope approvals](../../user-guide/03-scoping.md#approvals)
