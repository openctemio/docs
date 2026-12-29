---
title: Exceptions (suppression rules)
parent: User guide
nav_order: 8.5
---

# Exceptions (suppression rules)

An exception is a suppression rule: your organization's decision that a whole
class of findings is a false positive or an accepted risk. One person asks for
the rule, and the approval levels of your organization decide whether another person approves it (by default one person with the approve permission may decide). From then on it closes the matching
findings, today's and those that arrive later. Every rule ends, and when it
ends or is deleted the findings it closed come back.

Use a rule for a class of findings (for example every secret found under
`tests/**`). For a single finding, mark that finding instead; see
[Known false positives](known-false-positives.md).

## Who can do it

| Action | Permission |
|---|---|
| See **Exceptions** and open a rule | `findings:suppressions:read` |
| Ask for a rule (**New exception**), edit a pending rule | `findings:suppressions:write` |
| Approve or reject a rule, see how many findings an approval closes, mark a flagged rule as reviewed | `findings:suppressions:approve` |
| Delete a rule | `findings:suppressions:delete` |

Owners and admins hold all four. Members and viewers can see rules but not
ask for, approve or delete them unless a custom role gives them the
permission. No built-in role template gives the same person both the ask and
the approve permission.

A rule for the whole organization needs full data access to create, edit,
approve or delete. A rule bound to one asset needs that asset in your
[data scope](02-team-and-access.md#teams-and-assignment-rules); you do not see
rules bound to assets outside it.

## Before you start

- The **Suppressions** module is part of the core and always on. Its sidebar
  entry is **Mobilization › Exceptions** (`/exceptions`).
- You know what to match: the scanner's rule id (for example
  `generic-api-key`), a file path pattern, or both. Open one of the findings
  and copy its rule id and file path.
- You know why it is safe. The platform asks for a reason code and a
  description (see [Reason codes](#reason-codes)).
- When your organization asks for a second person, somebody else holds
  `findings:suppressions:approve`. If you are the only one, see
  [Approve your own rule](#approve-your-own-rule-sole-owner).

## Ask for a rule

1. Open **Mobilization › Exceptions** and click **New exception**.
2. In **New exception**, fill in:
   - **Name**, for example `Ignore test-fixture secrets`.
   - **Type**: **False positive**, **Accepted risk** or **Won't fix**.
   - **Reason**: the reason code (see [Reason codes](#reason-codes)). The list
     follows the type, as in the finding dismiss flows.
   - **Description**: why the findings are safe to suppress. Write a real
     sentence: a rule that matches high or critical findings needs at least 20
     characters.
   - The matching criteria, at least one of **Rule ID** and **Path pattern**:
     - **Rule ID**: the scanner's rule id, exact, or a prefix that ends in `*`
       (for example `generic-*`).
     - **Path pattern**: a file path glob; `*` matches within one folder and
       `**` across folders (for example `tests/**`).
     - **Tool name** (optional) narrows the match to one scanner.
   - **Ends**: when the rule stops. It starts at 90 days from now and can be
     at most 365 days ahead.
3. Click **Create exception**. A missing field is marked under it and nothing is
   sent until it is filled. You see **Exception submitted for approval**,
   and the rule is listed with the state **Pending** and **Waiting for
   approval**.

A pending rule closes nothing. Until it is approved you can still change it:
open it, click **Edit**, change the criteria or the end, and click **Save
changes**. An edit voids any approvals the rule had collected.

When you open **New exception**, the form shows a **Suggested** list on top.
A suggestion repeats a decision your organization already made: a scanner rule
with at least three findings you closed as false positive (or accepted as a
risk) and none fixed, with how many open findings of that rule it would hide.
**Use** fills the form; nothing is saved until you save it. The reason, the note
and the approval are still yours. A rule an existing exception already covers
is left out, and counts cover only the findings you may see.

### Reason codes

Every rule carries a reason code from the closure reason list of its type.

| Type | Reason codes |
|---|---|
| False positive | `component_not_present`, `vulnerable_code_not_present`, `vulnerable_code_not_in_execute_path`, `vulnerable_code_cannot_be_controlled_by_adversary`, `inline_mitigations_already_exist`, `detection_error`, `test_or_example_code` |
| Accepted risk, Won't fix | `risk_accepted`, `compensating_control`, `wont_fix`, `no_fix_available` |

Before v0.32.0 the form did not ask for a reason code, so every create from it
was refused; from v0.32.0 it asks for one. With the API:

```bash
curl -X POST https://openctem.example.com/api/v1/suppressions \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{
    "name": "Ignore test-fixture secrets",
    "suppression_type": "false_positive",
    "reason_code": "test_or_example_code",
    "description": "Keys under tests/ are generated fixtures, never real credentials.",
    "path_pattern": "tests/**",
    "rule_id": "generic-api-key"
  }'
```

Leave out `expires_at` for the 90-day default, or give an RFC 3339 time at
most 365 days ahead. The rule then appears on **Exceptions** as **Pending**,
like one made in the console.

## Approve or reject a rule

From v0.33.1 a rule follows **Organization settings > Organization > Approval rules** like a decision on
one finding: the **False positives** level for a false-positive rule, the **Accepted
risks** level for an accepted-risk or won't-fix rule, judged on the worst open
finding the rule matches. Where the level lets you decide alone (you may approve
rules, you own no matched asset, and the rule was not made by automation or an AI
agent), your rule is approved at once and applies to the matching findings. Set both
levels to **Always** to make every rule wait for a second person. Rules made by
automation always wait for a person.

1. On **Exceptions**, click **Pending approval** in the strip at the top to
   list the rules that wait. The strip also shows **Ending in 7 days**,
   **Ending in 30 days**, **Approved** and **Expired**.
2. Click a rule to open it. Check **Description** and **Matching criteria**
   (**Tool**, **Rule ID**, **Path pattern**, **Asset**).
3. Click **Approve**. The dialog **Approve the exception "..."?**
   counts what the approval does now, for example **This will close 12 open
   findings.**, and lists examples within your access. Findings on assets you
   cannot see are counted, never listed.
4. Click **Approve** in the dialog. You see **Exception approved; 12 open findings
   closed.** (or **Exception approved.** when nothing matched yet).

When the approval policy does not let you approve (you asked for the exception,
you own the asset it matches, or you already approved), the sheet and the row
menu say **You cannot approve this exception** with the reason, and offer no
**Approve**. The API still checks everything when an approval is sent.

To refuse, click **Reject**, give a **Reason for rejection** in **Reject
exception** and click **Reject**. You see **Exception rejected**, and the rule
never applies.

On a phone each card opens the exception on a tap and carries the same menu as
the table row.

Some rules need more than one approver. How many depends on the worst open
finding the rule matches and on your organization's approval policy
(**Organization settings › Organization › Approval rules**): a rule that matches high or critical
findings goes to the security approvers, and those approvers confirm their
identity again before approving. The rule stays **Pending** until the last
required approval; the earlier ones are recorded.

You cannot approve:

- a rule you asked for, while someone else could approve it;
- a rule that matches findings on an asset you own;
- a rule that changed after you opened it. Reload the page and review the
  current version.
- from v0.36.4, a rule whose rule id, tool or path you changed while it waited.
  Like its requester, you need somebody else. The only active owner can still
  approve with a reason and a fresh code.

### Approve your own rule (sole owner)

When the owner is the only person who can approve, the owner may approve
their own rule. Clicking **Approve** on your own rule opens **Approve your own
request**: enter why the rule may take effect without a second person, then click
**Approve** and confirm it is you with any way you sign in: a passkey or
security key, an authenticator code, or your password (from v0.33.2 an
authenticator code is no longer the only one). It is not allowed within 7 days
of a member being suspended or removed, and is recorded in the audit log as a
critical event.

## What happens to the matching findings

When a rule is approved:

- Open findings it matches are closed in the same step: **False positive**
  for a false-positive rule, **Accepted** for an accepted-risk or won't-fix
  rule. Each one gets an activity naming the approver and the rule. An
  accepted finding takes the rule's end date.
- A false-positive rule closes findings that are new, confirmed, in progress
  or fix applied. An accepted-risk or won't-fix rule closes only new and
  confirmed findings; work in progress is left alone because someone chose to
  fix it.
- Never changed: findings already closed or decided, findings a person
  reported (pentest, manual, bug bounty, red team, audit, incident), findings on other assets
  when the rule is bound to an asset, and findings without a file path when
  the rule has a path pattern.
- One approval closes at most 10,000 findings. If more match, the dialog says
  **More than 10,000 open findings match.** The rest stay open, but the rule
  still applies to them in the CI gate.

While the rule is active:

- A new finding that matches arrives already closed, so it raises no
  notification, no ticket and no SLA deadline.
- The CI gate does not count a finding an active rule covers, when the rule has the
  [approvals your organization asks for now](#when-the-approval-level-is-raised).
- Sensors receive the organization's active rules.

### When the approval level is raised

From v0.36.4 a rule closes a new finding only when as many people approved it as
your approval levels ask **now** for a finding this serious. This matters when the
level for false positives or accepted risks is "serious only" or "always". With both
levels off nothing changes.

- A rule approved by too few people shows **Needs another approval** on
  **Exceptions**. Open it to see what it has, what it needs, and how many of the
  open findings you can see wait for it. A rule that lacks an approval only for
  serious findings says so when you open it.
- Somebody else opens the rule and chooses **Approve**. The person who asked for it
  or changed what it matches does not count, and nobody counts twice. The last
  approval closes the open findings that waited.
- Until then new findings stay open, and the CI gate counts them. An open finding
  says **Its exception needs another approval**. Findings already closed stay closed.
- In the API: `below_level` in the list, `needs_tier`, `waiting_findings` and
  `waiting_capped` on the rule, `approval_short` on the finding.

## When a rule ends

The platform checks every hour for rules past their end and marks them
**Expired**. The **Ends** column and the **Ending in 7 days** and **Ending
in 30 days** counts show what ends soon. A rule cannot be extended: to keep
suppressing, ask for a new rule and have it approved again.

When a rule expires, each finding it closed is checked again. If another
active rule matches it, that rule takes it over; otherwise it reopens as
**New** with a reopened activity. A finding someone changed since the rule
closed it is left alone.

Rules made before every rule had to end were given an end 90 days after the
upgrade and show a **Review** badge. Open one and read **Review this exception**;
if it is still right, an approver clicks **Mark as reviewed** (the rule keeps
its end).

## Delete a rule

1. On **Exceptions**, open the rule's actions menu (or the rule) and click
   **Delete** (**Delete exception** in the rule).
2. Type the rule name to confirm and click **Delete exception**. You see
   **Exception deleted**.

The rule stops matching at once, and the findings it closed come back exactly
as when a rule expires. From v0.29.0 the platform does not erase the rule: it keeps it,
marked deleted, with who deleted it and when, every criterion, and the list of
findings it closed. Deleted rules are hidden from **Exceptions**; read them
with `GET /api/v1/suppressions?status=deleted` or by id. A deleted rule cannot
be edited, approved or deleted again (`409`). Before v0.29.0 the rule was removed.

## Rules that come from repositories

An exception in a repository's `.openctem.yml`, an inline ignore comment or a
scanner ignore file becomes a pending accepted-risk rule for that repository
when CI runs on the default branch with a verified commit, and the gate policy
allows the repository's own file. A rule from a comment or an ignore file ends
in 90 days; a `.openctem.yml` exception gives its own date, at most 90 days
ahead. The rule names the CI identity as its requester; approve it like any
other rule. See
[Known false positives](known-false-positives.md#claims-in-the-repository).

## Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| `validation error: reason_code is required: one of [...]` (API) | The request has no reason code | Send a `reason_code` (see [Reason codes](#reason-codes)); the console form asks for it from v0.32.0 |
| `validation error: description is required: say why the rule is safe` | The **Description** is empty | Write why the findings are safe to suppress |
| `validation error: this rule needs a description of at least 20 characters (security tier)` | The rule matches high or critical findings | Write a longer description |
| **Provide a rule ID or a path pattern so the exception can match findings.** | Neither criterion is set | Fill in **Rule ID**, **Path pattern** or both |
| **An exception ends within 365 days.** or **The end must be in the future.** | **Ends** is out of range | Pick a date within the next 365 days |
| `Rule is not in pending status` | Only a pending rule can be edited | Ask for a new rule instead |
| `forbidden: a suppression rule must be approved by someone other than its requester` | You asked for this rule | Another approver must approve it |
| `you own the asset of this finding; another person must approve` (`APPROVER_NOT_ELIGIBLE`) | The rule matches findings on an asset you own | Another approver must approve it |
| `you already approved this request; another person must approve it too` | The rule needs more than one approver | Wait for the next approver |
| `this request needs an approver from the security pool` | The rule matches high or critical findings | A member of the security approvers must approve |
| `NO_ELIGIBLE_APPROVER` (409) | Not enough people may approve under the approval policy | Change the policy under **Organization settings › Organization › Approval rules** or give the approve permission to another person |
| **Confirm your identity to continue** (`STEP_UP_REQUIRED`) | Security-tier approvals need a recent sign-in check | Confirm your identity and approve again |
| `conflict: the rule changed since you reviewed it; review it again` | The rule was edited after you opened it | Reload the page and review it again |
| `forbidden: approving your own rule needs an authenticator app; set one up first` | Sole-owner approval needs a way to confirm your identity again, and none is set up on your account | Set up two-factor authentication or a passkey on your account |
| `forbidden: a member of the organization was suspended or removed in the last 7 days` | Sole-owner approval is paused after a removal | Wait 7 days, or have another person approve |
| `Suppression rule not found` | The rule is in another organization or bound to an asset outside your data scope | Check the organization you are in and your data scope |
| `conflict: the suppression rule was deleted` (409) | The rule was already deleted; deleted rules are kept read only | Ask for a new rule if you still need one |

## Security notes

- **A second person when it matters.** By default one person with the approve
  permission may decide a rule. When your organization asks for a second person,
  the requester never approves their own rule while anyone else can. An asset
  owner never approves a rule that closes findings on their asset. The sole-owner
  path needs a reason and a re-verification (any way the person signs in: a
  passkey, an authenticator code or the password), and is audited as critical.
- **The approver sees exactly what they approve.** The approval names the
  version reviewed; an edit afterwards voids it.
- **Broad rules are bounded.** A rule such as rule id `*` closes at most
  10,000 findings per approval, and every closed finding names the rule.
- **Everything is undoable and recorded.** Every rule ends. Deleting or
  expiring a rule reopens what it closed. The rule keeps its own history, and
  the audit log records each request, sign-off, approval, rejection, review
  and deletion.
  From v0.36.4 it also records an edit, the end date being reached and an approval
  at creation. A rule in force without another person is recorded at high severity
  (`decided_alone`).
- **Data scope applies.** The count in the approval dialog is organization
  wide, because the approval is; the examples only show findings you may see.
