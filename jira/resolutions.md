---
title: Resolutions
parent: Run CTEM in Jira
nav_order: 3
description: Which resolutions the CTEM space uses, which Jira defaults to reuse, which to add, and where each one is set.
---

# Resolutions
{: .no_toc }

A resolution says how an issue ended. Without one, Jira treats an issue as
unresolved even in a done status, so every "Unresolved" filter and every
resolution-time report is wrong. In the CTEM space every transition that ends
an issue sets a resolution, and every transition that re-opens one clears it.

1. TOC
{:toc}

## Check your site first

Resolutions are shared by the whole site (**Settings > Issues >
Resolutions**). Before you add anything, look at what already exists, and
reuse a resolution whenever its meaning fits. Adding near-duplicates
("Accepted" next to "Risk accepted") confuses every space.

## The list

| Resolution | Where it is set | On your site |
|---|---|---|
| Fixed | Finding: Retest passed. Remediation Task: Done | Jira default on most sites; reuse |
| Duplicate | Finding: Close | Jira default; reuse |
| Done | Risk Exception: Approve. Epic, Sub-task, Task: Done | Jira default; reuse |
| Won't Do | Finding: Close, when the system was retired. Epic, Sub-task, Task, Remediation Task: Cancel | Jira default; reuse |
| Cannot Reproduce | not used by a CTEM transition; leave it | Jira default |
| Declined | Risk Exception: Reject | Jira default on many sites; reuse, add if missing |
| Incomplete | Finding: Close, when nobody answered | Jira default on many sites; reuse, add if missing |
| Cancelled | Risk Exception: Revoke | reuse if present, add if missing |
| False positive | Finding: Mark false positive | add if missing |
| Risk accepted | Finding: Approve | add |
| Out of scope | Finding: Close | add |
| Expired | Risk Exception: Expire | add |

Do not add Approved, Rejected, Revoked, Obsolete or No response: Done,
Declined, Cancelled, Won't Do and Incomplete already say the same.

## How the workflows use them

- **Fixed transitions** set one resolution with a post function **Update
  issue field: Resolution**: Retest passed (Fixed), Approve (Risk accepted),
  Mark false positive (False positive), Expire (Expired) and the others in the
  issue type pages.
- **Close** lets Security choose. Its screen has the Resolution field, and the
  transition property `jira.field.resolution.include` lists only the ids of
  Duplicate, Out of scope, Won't Do and Incomplete. Find an id by opening the
  resolution's edit page; the number is in the address.
- **Re-open, Revert, Renew and Exception ended** clear it with the post
  function **Update issue field: Resolution = None**.
- Setting the Resolution field needs the **Resolve Issues** permission; only
  Security verdicts has it, so only Security can end a finding.

## Data check

Keep a saved filter that must always return nothing:

```text
project = CTEM AND statusCategory = Done AND resolution is EMPTY
```

When it returns issues (for example after a workflow change), re-open them
and end them again with the right resolution.
