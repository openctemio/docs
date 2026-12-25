---
title: Scan profiles, windows and approvals
parent: User guide
nav_order: 4.8
---

# Scan profiles, windows and approvals

Three organization settings decide whether a scan's results pass, when a scan
may touch its targets, and whether a person must approve a scan first. This
page sets up all three and explains every message a scan shows when one of
them holds it back.

| Setting | Answers | Where |
|---|---|---|
| Scan profile | Do the results of this scan pass or fail? | **Organization settings › Scanning › Scan profiles** (`/settings/scanning/profiles`) |
| Scan windows | When may scans touch these targets, and how fast? | **Organization settings › Scanning › Scan windows** (`/settings/scanning/scan-windows`) |
| Scan approval | Does a person approve this scan before it runs? | **Organization settings › Scanning › Scan approval** (`/settings/scanning/scan-approval`), and the inbox **Discovery › Scans › Approvals** (`/scans/approvals`) |

How they work inside: [Scan windows](../how-it-works/scans/scan-windows.md)
and [Scan approvals](../how-it-works/scans/scan-approvals.md).

## Who can do it

| Action | Needs |
|---|---|
| See profiles | `scans:profiles:read` |
| Create, edit and clone profiles | `scans:profiles:write` |
| Delete a profile | `scans:profiles:delete` |
| Set the default profile, change a pass/fail rule | `scans:profiles:write` and the owner or admin role |
| See window policies and why a target waits | `scans:read` |
| Create, edit and delete window policies | `scans:windows:manage` |
| Override windows in an emergency | `scans:windows:override` and a recent re-verification of your sign-in |
| See the approval mode, rules and requests | `scans:read` |
| Change the approval mode | the owner role, after confirming your identity |
| Change the approval rules | the owner or admin role, after confirming your identity |
| Submit a scan for approval, remind, withdraw | `scans:write` |
| Approve or reject a scan | `scans:approve` (approving asks you to confirm your identity if you have not signed in recently) |
| Start an emergency run | the owner or admin role, `scans:approve` and `scans:execute` |

Owners and admins hold all of these by default.

## Before you start

- At least one sensor that can run the scan's tools (see
  [Sensors](../sensors/index.md)).
- For the sole-owner approval path: an authenticator app on your account. A window
  override needs only that you confirm it is you (below).
- Decide your time zone and your maintenance or change-freeze periods before
  you write window policies.

## 1. Choose how results pass or fail: scan profiles

A scan profile is a pass/fail rule for scan results. Tools and intensity are
not set here; they are set on the scan and its workflow.

1. Open **Scan profiles** and click **Add profile**.
2. Choose **Add preset profile** for a ready one (**Discovery**, **Quick
   check**, **Full assessment**, **Compliance audit**), or **Create custom
   profile**.
3. For a custom profile, in **Create scan profile** enter a **Name** (for
   example `Release gate`) and a **Description**, then the **Pass/fail rule**:
   turn on **Enforce a pass/fail rule**, then **Fail on any critical
   finding**, **Fail on any high finding**, and the limits **Max critical**,
   **Max high**, **Max medium** and **Max total** (each **Unlimited** or a
   number). When the rule is off, results of scans using this profile are
   never failed.
4. Choose **Detection rules**: **Platform and organization rules**,
   **Platform rules only** or **Organization templates only**.
5. Turn on **Set as default** if new scans that do not choose a profile should
   use this one (owners and admins only), and save.

The row menu has **Set as default**, **Edit**, **Clone** and **Delete**.
**Clone** asks for a **New profile name** and shows **Profile cloned as
"..."**. System profiles (marked **System**) cannot be edited or deleted;
clone one to customize it.

A profile that a scan uses cannot be deleted: the request is refused with
`SCAN_PROFILE_IN_USE`, so a scan never loses its quality gate, tool settings
or rule sources without anyone choosing it. Choose another profile on those
scans, or delete them, then delete the profile. Only an owner or admin may
delete the default profile, as only they may change it. The audit entry of a
deleted profile records its name and settings as they were.

## 2. Decide when scans may run: scan windows

With no policy, scans run at any time. A policy is one of two kinds:

- **Allow: scan only inside the windows**, for testing windows such as
  business hours.
- **Blackout: never scan inside the windows**, for maintenance and change
  freezes.

1. Open **Scan windows** and click **Add policy**.
2. In **New scan window policy**, fill in:
   - **Name** (for example `Production business hours`) and **Description**.
   - **Kind**: allow or blackout.
   - **Applies to**: **Every tool**, **Active and intrusive tools** or
     **Intrusive tools only**. Passive work (for example DNS lookups) keeps
     running under a policy for active tools.
   - **Time zone**.
   - **Weekly windows** (**Add weekly window**: days and a start and end
     time; an overnight window is allowed) and **Dated windows** (**Add dated
     window**: one-off, at most 31 days each). At least one is required.
   - **Grace (minutes)**: how long running work may finish after its window
     closes (15 by default, at most 240).
   - **Limits** (allow policies only): **Rate limit (requests/s)** and **Max
     concurrent jobs**, or **No limit**.
   - **Targets**: **Tags**, **Groups**, **Asset types**, **Criticality**,
     **Business units**, **Scope entries**, **Zones** or **Programs**. A target
     must match every filled field; with no filter the policy governs every
     target of the organization.
3. Check the **Preview**: matching assets, **Next openings** and whether the
   policy is open or blocking now. Then click **Create policy**.

The form opens with a **Suggested** list on top. Each line reads
**Tighten: ...**: a blackout on weekdays 08:00 to 18:00 for active scans of the
production-like or regulated tags you use and of your critical assets, and no
intrusive scans in those hours. **Use** fills the form; nothing is saved until
you save it. A policy an existing policy already covers is left out, and counts
cover only the assets you may see.

The list shows each policy's state: **Open now**, **Closed, opens ...**,
**Closed, never opens**, **Blocks now** or **Disabled**. Turning **Enabled**
off makes a policy govern nothing and releases what it held. Deleting a policy
releases the work it holds at once. An organization can have up to 50
policies, each with up to 14 weekly and 20 dated windows. Bug-bounty program
testing windows apply on top of your policies.

### Override windows in an emergency

1. On **Scan windows**, under **Overrides**, click **Override windows**.
2. In **Override scan windows**, choose **Windows to lift** (**Every policy**
   or **One policy**), how long (**For**: 15 minutes to 24 hours), a
   **Reason** (10 to 500 characters). Click **Override**. From v0.33.1 you confirm it is you
   with any way you sign in (a passkey or security key, an authenticator code or your
   password) in the console's re-verification dialog, so an account that signs in with a
   passkey only can override too.
3. You see **Scan windows overridden**, and the banner **Scan windows are
   overridden** shows on **Scans**, **Runs** and **Scan windows** until it
   ends. **End now** ends it early.

Every owner and administrator is notified. Bug-bounty program windows are
never lifted.

## 3. Decide which scans need a person: scan approval

The **Standard** and **Strict** presets have a rule for active scans of assets
tagged `production` or `prod`. An asset without one of these tags needs no
approval under that rule.

1. Open **Scan approval**. Under **Mode**, choose (owner only):
   - **Off** (the default): no scan needs approval; members with scan
     permission create and run scans directly.
   - **On**: the rules below decide which scans need approval. Runs of an
     approved scan need nothing more; a change needs a new approval.
   - **Strict**: as On, with two distinct approvers and a justification for
     every caught scan; scope entries need approval too.

   Confirm **Change scan approval?** with a reason. If your platform
   administrator enforces a mode, the page says **In force: ..., set by your
   platform administrator.**
2. Under **Approval rules**, click **Add rule**. The form opens with a short **Suggested** list: each line is one rule in plain words with a **Use** button that fills the form (nothing is saved until you save it). Suggestions come from your own data first (production-like asset tags, crown jewels, high and critical assets), then from templates; a rule an existing rule covers is left out, and rules that hold something new read **Tighten: ...**. Or use **Start from a preset**
   (**Light**, **Standard**, **Strict**; it replaces the rules after you give a
   reason). A rule holds a scan when all its conditions match, for example the
   intensity, the tools, asset tags or criticality, crown jewels, more than a
   number of targets, a network range wider than a size, recurring scans, the
   sensor's placement or zone, who asks, or the time of day. The rule says who
   approves (owners, admins or named people, or the asset owners), how many
   approvals (1 or 2), whether a justification or a change ticket is needed,
   and how long an approval lasts (one run, a number of days, or until the scan
   changes).
3. Turn on **Monitor** for a rule to record what it would hold without
   holding anything, and use **Try the rules on existing scans** before you
   rely on a new rule.
4. Save. You see **Scan approval saved**.

With the mode **On** and no rules, no scan needs approval.

### Submit, approve and reject

When a rule catches a scan, its page shows **Needs approval before it runs**
with who can approve. Click **Submit for approval**, add the justification or
change ticket the rule asks for, and optionally tick **Run as soon as it is
approved**. You see **Saved "..." and submitted it for approval**, and the
scan shows the badge **Awaiting approval** and **Waiting for approval** with
**N more approvals needed**.

From v0.36.3, approving needs access to every target of the scan. An approver
without it is told so and can still reject.

Approvers open **Discovery › Scans › Approvals**. The list shows **Awaiting
approval** by default (or **All requests**) with **Scan**, **Requested by**,
**Rule**, **Approvals left**, **Decide by** and **Status**. Open a request to
see **What runs** and the targets, then:

- **Approve** (with an optional note): **Approval recorded**. The scan runs
  when the last required approval is in.
- **Reject** (with a reason): **Request rejected**.
- **Remind** the approvers (at most once an hour): **Approvers reminded**.
- **Withdraw** your own request: **Request withdrawn**.

A request nobody decides expires after 14 days. Submitting again replaces an
older pending request (**Superseded**). Request states: **Awaiting
approval**, **Approved**, **Rejected**, **Expired**, **Superseded**,
**Withdrawn**.

You never approve your own scan while someone else can. When nobody else can,
the owner sees **Approve my own scan**: confirm with a reason and an
authenticator code; every administrator is told.

**Emergency run** on the scan skips the approval for 1 to 24 hours (4 by
default): give a reason and confirm your identity; it is audited as critical
and the administrators are told.

## What a scan shows when it is held

### Waiting for a window

Work outside its windows waits; it is not refused.

| Where | Message | Meaning |
|---|---|---|
| **Run now** toast | **Scan "..." triggered** with **1 target waits for its scan window** | The run started; those targets are scanned when their windows open |
| New scan review | **N targets wait for their scan windows; they are scanned when their windows open** | Same, before you start |
| Task list of a run | **Waiting for scan window ..., opens at ...** | The task is queued until the window opens |
| Task list | **The window closed while it was running; runs again at ...** | The window closed; after the grace the task went back to the queue and its sensor was told to stop |
| Task list | **Waiting: the concurrency cap of ... is reached; tries again shortly.** | The policy's **Max concurrent jobs** is in use |
| Banner on **Scans**, **Runs** and **Scan windows** | **A blackout is active for every target** | Governed scans wait until it ends |

A scheduled run with no target open is moved to the next opening, never
skipped. Waiting does not count against the run's deadline. See also
[Why a task waits](../scanning/why-waiting.md).

### Refused: the window never opens

If the windows that apply to a target never open together (for example an
allow policy and a blackout that cover the same hours), starting the scan is
refused with `SCAN_WINDOW_NEVER_OPENS` (409): "these targets can never be
scanned under the organization's scan windows (the windows that apply to them
never open together): ...; windows: ...". The run shows **Scan window never
opens** with **Check scan windows**, and the task list says **Waiting for scan
window ..., which never opens: fix the policy.** Change the policies or remove
those targets from the scan.

From v0.32.0 such a scan can still be saved (a workflow or a single check): the
New scan review counts those targets as skipped, with their own reason and the
fix, and the wizard saves the scan without running it. Starting it stays refused
until a policy changes.

A window policy whose saved windows, selector or dates cannot be read (a row an
older release, a restore or an import left) is still listed, and fails closed:
such an allow window is never open and such a blackout is always in force, for
every target. It cannot be edited in place; create it again and delete the
unreadable one.

### Held for approval

| Where | Message | What to do |
|---|---|---|
| **Run now** toast | `this scan needs an approval before it runs; submit it for approval` (`SCAN_APPROVAL_REQUIRED`) | Click **Submit for approval** on the scan |
| **Run now** toast | `this scan is waiting for approval; it runs once approved` (`SCAN_APPROVAL_PENDING`) | Wait, or **Remind** the approvers |
| Scheduled run | Status **Blocked**, "Refused before it started. Open the run for the reason.", with the code and message above | Submit the scan for approval |
| Scan page | **Changed since the last approval: ...** | The scan changed; submit it again |

A refused **Run now** creates no run; a refused scheduled run is recorded as
**Blocked**.

## Troubleshooting

| Message | Why | What to do |
|---|---|---|
| `you requested this scan; another approver must approve it` (`SCAN_APPROVAL_OWN_REQUEST`) | You asked for it | Another approver decides |
| `the approval rule does not name you as an approver for this scan` (`SCAN_APPROVAL_NOT_ELIGIBLE`) | The rule names other approvers | Ask one of them |
| `you already approved this request` | The rule needs a second, different approver | Wait for them |
| `this approval request is no longer pending` | Someone decided it, it expired or it was replaced | Reload the list |
| `the approvers were reminded less than an hour ago` (`REMINDER_TOO_SOON`) | Reminders are limited to one an hour | Wait |
| `you may approve your own scan only as its organization's owner, when no other approver can` | Self-approval is for a sole owner | Ask another approver |
| `The approval rule needs more: ...` | Justification or change ticket missing or in the wrong format | Add what the message names |
| `this scan needs no approval under the organization's rules` | No rule catches the scan | Run it |
| `scan approval is off for this organization` | The mode is **Off** | Nothing to approve |
| `your platform administrator sets scan approval for this organization` (`SCAN_APPROVAL_FORCED`) | The mode is enforced for the installation | Ask the platform administrator |
| `only an owner or administrator may start an emergency run` | Emergency runs are for owners and admins | Ask one of them |
| **That code is not valid. Enter the current code from your authenticator app.** | A code sent with an API override is wrong or reused | Enter the current code, or omit it and re-verify |
| **Confirm it is you** (the re-verification dialog) | The override needs a recent re-verification | Confirm with a passkey, an authenticator code or your password; an organization that asks every time under **Sign-in** asks again for each override |
| `a bug-bounty program's testing windows cannot be overridden` | Program windows are never lifted | Wait for the program's window |
| `an organization can have at most 50 scan window policies` | Policy limit reached | Combine or delete policies |
| **A selected group, unit, zone, scope entry or program no longer exists. Remove it and save again.** | A target filter points at something deleted | Remove it and save |
| `system profiles cannot be modified; clone it first to customize` | System profiles are read only | Clone it |
| `only an owner or admin can change the default scan profile or a quality gate` | Members cannot change organization-wide pass/fail rules | Ask an owner or admin |

## Security notes

- **Two people for risky scans.** The requester never approves their own
  scan while someone else can; **Strict** needs two different approvers.
  Approving asks for a recent sign-in, and an approval covers the scan as it
  was approved: any change needs a new one.
- **Mode changes are owner-only** and rule changes owner- or admin-only, both
  after confirming your identity and with a reason.
- **Overrides are short and loud.** At most 24 hours, with a reason and a
  re-verification of your sign-in; every owner and administrator is notified, and
  bug-bounty windows always stay.
- **Everything is audited**: profile changes, window policy changes and
  overrides, deferred and refused runs, approval requests, sign-offs,
  rejections, reminders, self-approvals and emergency runs.
