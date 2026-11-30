---
title: Exploration
parent: User guide
nav_order: 4.9
---

# Exploration

**Discovery › Exploration** (`/exploration`) lists the next steps the platform
plans to learn more about your attack surface, and what they found. A step
answers one question about one asset, for example "Can this dangling alias be
claimed by someone else?". The platform opens steps on its own when a scan
leaves such a question, runs the safe ones, and asks you before it runs an
active one.

## The questions it asks

| Step | Question | Opened when |
|---|---|---|
| **Takeover check** | Can this dangling alias be claimed by someone else? | The platform's DNS check found an alias (CNAME) whose target no longer answers |
| **Confirm the version** | Is the version that matched a critical vulnerability really running? | A known exploited or critical vulnerability matched a version that is not confirmed yet |
| **Check it is gone** | Is this asset really gone, while findings stay open on it? | An asset was reported gone but findings are still open on it |

Steps are opened only from what the platform derived itself, never directly
from an imported report. A question that was answered is not asked again for
30 days. Each step is tried at most twice.

Each step has a tier, shown on its row:

- **Passive**: looks without touching the target in a way it would notice
  (for example a DNS lookup). Starts at once.
- **Active**: sends traffic to the target (for example an HTTP probe). Starts
  at once when **Automatic coverage** is on (the default; see
  [Automatic coverage](../scanning/asset-coverage.md)); otherwise it waits for
  your approval.
- **Intrusive**: never started by the platform, even when approved; a person
  must run it as a scan.

A step runs as a coverage scan on the step's asset, through the same checks as
every scan: your scope and exclusions, scan windows, guardrails and the
sensor's own policy. Approving a step does not add anything to scope, create an
asset or bypass those checks. At most 4 steps run at once for an organization,
and steps share the daily budget of automatic coverage.

## Who can do it

| Action | Permission |
|---|---|
| See **Exploration**, a step and the figures | `assets:read` (and the **Scans** module on) |
| Ask a question about an asset | `scans:execute` |
| Approve steps | `scans:approve`, after confirming your identity if you have not signed in recently |
| Dismiss steps | `scans:approve` |
| See the scan run a step ran as | `scans:read` |

You see only steps about assets in your data scope.

## Before you start

- At least one sensor that can run the checks, and the step's asset in scope.
- Automatic coverage on, unless you want to approve every active step by hand.

## Review the next steps

1. Open **Discovery › Exploration**. The line under the title sums up the
   state, for example "3 next steps, 1 waiting for your approval, 1 running,
   last step 2 hours ago", and how many were answered in 30 days. It says
   **Organization-wide** or **Your scope**, depending on what you may see.
2. Use **Steps** to switch between **Waiting for you** (the default),
   **Next**, **Running** and **Done recently**. Clicking an asset name filters
   to that asset (**Asset: ...**; **Show every asset** clears it).
3. Each row shows the question, **Rank** (why it is ordered here), its state,
   the asset, the reason and the tier. Click a row to open it: **Opened by**
   (a rule or a person), **Why**, **Asset**, **Because**, **Opened**,
   **Attempts**, **Approved**, **Answers** and **Why it ranks here**, and the
   links **Came from**, **Ran as** and **Produced**.

States: **Waiting for approval**, **Scheduled**, **Running**, **Blocked**,
**Confirmed** (the answer was yes), **Nothing found**, **No answer** (the
attempts ran out), **Dismissed** and **No longer needed** (the asset was
archived or removed).

## Approve or dismiss steps

1. In **Waiting for you**, tick the steps (or open one).
2. Click **Approve 2** (the number you selected) to let active steps run. You
   see **2 steps approved**; they move to **Next** and run when their turn
   comes.
3. Or click **Dismiss 2**, give an optional **Reason** in **Dismiss 2
   steps?**, and click **Dismiss**. Nothing more runs for a dismissed step;
   the reason is kept in the audit log. You see **2 steps dismissed**.

Only steps **Waiting for approval** can be approved. A **Blocked** step is
also listed under **Waiting for you**; it cannot be approved, only dismissed.
A running step cannot be dismissed. A step that changed meanwhile is skipped
and you see "1 step was not changed: it changed meanwhile or is no longer
waiting."

## Ask a question yourself

1. Open the asset. Its **Next steps** card lists the steps planned for it.
2. Click **Ask**. In **Ask a question about this asset**, choose the
   **Question**, add **Why (optional)**, and click **Ask**.
3. You see **Question asked:** with the state it starts in. A passive step
   starts at once; an active step may wait for approval.

## What the answers change

A step's result comes from the scan it ran: a takeover check can add a
finding, a version check confirms or refutes the version match, and a gone
check updates whether the asset is live. The step links to what it produced
under **Produced**. Each answer says how it was reached: **Checked by a scan**,
**Decided by a person**, **Heuristic, not verified** or **AI suggestion, not
verified**.

## Why a step is blocked

| Shown | Meaning | What to do |
|---|---|---|
| **Excluded by a scope exclusion** | A scope exclusion covers the asset | Nothing, or change the exclusion |
| **Out of scope** | The asset is not in your scan scope | Add it to scope if it is yours |
| **Intrusive: a person must run it** | The check is intrusive | Run it as a scan yourself, or dismiss it |
| **No check applies to this asset type** | No check fits this kind of asset | Dismiss it |
| **Refused by the scan checks; checked again later** | Windows, guardrails or sensors refused it for now | Wait; the platform checks it again later |

## Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| No **Exploration** in the sidebar | The **Scans** module is off, or you lack `assets:read` | Ask an admin |
| No checkboxes or **Approve** / **Dismiss** | You lack `scans:approve` | Ask an approver |
| **This question is already open for this asset, or too many questions are open. See the Exploration page.** | The same question is open, or the asset (5) or organization (500) already has too many open steps | Wait for the open steps to finish, or dismiss some |
| **This question does not apply to this kind of asset. Choose another question.** | The question does not fit the asset type | Choose another |
| **You need permission to run scans to ask.** | You lack `scans:execute` | Ask an admin |
| **This asset is no longer in your scope.** | The asset left your data scope or was removed | Check the asset |
| **Could not approve** or **Could not dismiss** | The request failed (`The question cannot change that way now` when the step changed) | Reload the page |
| You are asked to confirm your identity on **Approve** | Approving needs a recent sign-in | Confirm; the approval is sent again |
| Active steps always wait for approval | **Automatic coverage** is off (it is off by default when scan approval is **Strict**) | Turn it on, or approve steps here |

## Security notes

- **Nothing out of scope is touched.** A step always targets the asset's own
  stored name, never anything the step carries, and it passes the same scope,
  exclusion, window, guardrail and sensor-policy checks as any scan.
- **Approval is not a bypass.** Approving only lets the step be scheduled; it
  is still checked when it starts. Intrusive steps are never started by the
  platform.
- **Bounded.** At most 4 steps run at once, 5 open steps per asset, 500 per
  organization, and the daily budget of automatic coverage.
- **Recorded.** The audit log records questions asked, approvals, dismissals
  (with the reason), state changes and answers.
- **Data scope applies** to every list, step and figure.
