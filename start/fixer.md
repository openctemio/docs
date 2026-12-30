---
title: Fixing findings
parent: Start here
nav_order: 2.5
---

# Fixing findings

Someone asked you to fix a security finding. You are a developer, a system owner or
an engineer, and you do not need to know the rest of OpenCTEM. This page tells you
where your work is, what to do with one finding, and what happens after you fix it.

```mermaid
flowchart LR
    C["Confirmed"] -->|"you start"| P["In progress"]
    P -->|"you fixed it,<br/>with a note"| F["Fix applied"]
    F --> V{"Checked<br/>again"}
    V -->|"gone"| R["Resolved"]
    V -->|"still there"| P
    C -.->|"wrong, or cannot<br/>be fixed now"| A["Your request,<br/>someone decides"]
```

## Find your work

Open **My work**. **Assigned to me** lists open findings assigned to you or your
groups, and those on assets you own, the nearest deadline first. **My team** lists
what your groups hold. **My tasks**, when you have it, lists remediation tasks: one
fix that covers several findings.

You may see fewer findings than a colleague. The list holds only what your role and
teams let you open, and a link to anything else says it was not found.

## Fix one finding

1. **Open it.** Read what is wrong, which asset it is on, and the evidence.
2. **Say you started.** Set the status to **In progress**, so nobody does the same
   work twice.
3. **Fix it** where the problem is: the code, the package or the setting.
4. **Choose Mark fix applied** and write what you did, for example "Upgraded the
   library to 2.17.1 and deployed". The person who checks reads this note.

If the finding is still **New**, nobody has confirmed it yet. Ask in a comment on the
finding before you spend time on it.

## Fixed is not closed

**Fix applied** is your word that the work is done. The finding becomes **Resolved**
after a check: a retest passes, a later scan covers the asset and no longer finds the
issue, or a person who may verify closes it. Which of these your organization uses is
its own choice ([Closing findings](../user-guide/closing-findings.md)).

If a retest or the person who checks still finds the issue, the finding comes back to you as **In progress**.
The usual reasons are a fix that is not deployed yet, or one that was deployed to only
some of the servers.

A leaked password or key needs more than deleting it from the code: replace it with a
new one and turn the old one off.

## When you cannot or should not fix it

Set the status to one of these. Each asks for a reason, and someone who may approve
decides. You never approve your own request with the Remediator role.

| Situation | Choose |
|---|---|
| The finding is wrong: the problem is not there | **False positive** |
| It is real, but cannot be fixed now | **Risk accepted**, with the date it ends. The finding comes back on that date |

**My work > Requested by me** shows your open requests. You can remind the approvers
once an hour, or withdraw the request.

Not yours to fix? Say so in a comment and name the right team if you know it. A person
who may assign findings moves it.

## If you work from a Jira ticket

You can stay in Jira when your organization has connected it and turned on changes
from Jira. Unless your organization changed the mapping:

- Moving the ticket to **In Progress** moves the finding to **In progress**.
- Moving it to **Done** moves the finding to **Fix applied**, not to closed. It is
  checked like any other fix.
- If the finding cannot make that move, the ticket gets a comment that says why.

Whether a failed check moves the ticket back depends on the settings of the
connection. See [Ticket sync](../how-it-works/remediation/ticket-sync.md).

## What the Remediator role allows

**Remediator** is a built-in role. Before v0.38.2 it was called **Fixer**.

| You can | Someone else does |
|---|---|
| Read the findings, assets and tasks you may open | Assign findings (a **Remediation lead** can) |
| Comment | Change the severity |
| Start a fix and mark it applied | Verify and close a finding |
| Ask for a false positive or a risk acceptance | Decide the request |

Other roles may allow more. See
[Built-in roles](../identity/roles-and-permissions.md#built-in-roles).

## Read next

- [My work](../user-guide/01-getting-started.md#my-work): every tab of the page.
- [Status workflow](../user-guide/05-exposures-and-findings.md#status-workflow): all statuses and who sets them.
- [Remediation tasks](../user-guide/08-mobilization.md#remediation-tasks): when you own a task.
- [A blocked pull request](../scanning/ci-blocked-pr.md): when a finding stops your pipeline.
