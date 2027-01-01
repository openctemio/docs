---
title: Run CTEM in Jira
nav_order: 7.5
has_children: true
permalink: /jira/
redirect_from:
  - /user-guide/jira-setup/
description: A reusable standard for running a CTEM program in one Jira space, from an empty site to a connected OpenCTEM, in two levels.
---

# Run CTEM in Jira
{: .no_toc }

This guide is for the Jira administrator and the security lead of any
organization that wants to run its Continuous Threat Exposure Management
(CTEM) work in Jira, with or without OpenCTEM. It explains how to set up
**one Jira space** for the whole program from scratch, and how to connect
OpenCTEM to it.

You need to know Jira Cloud administration (company-managed spaces, schemes,
workflows, Automation). You do not need to know CTEM: each page says what a
piece is for before it says how to build it.

1. TOC
{:toc}

## What CTEM work looks like in Jira

A CTEM program finds weaknesses, decides which ones matter, gets them fixed by
the people who own the systems, and checks that the fix holds. In Jira that
becomes:

| Work | Jira issue type |
|---|---|
| One weakness on one system in one environment | **Finding** |
| A pentest, a scan wave, the response to a new CVE | **Epic** (a campaign) |
| A decision to live with a risk for a while, with an approver and an end date | **Risk Exception** |
| One part of a finding handed to another team | **Sub-task** |
| The security team's own program work (prepare a pentest, review the scope list) | **Task** |
| One fix that closes many findings (Full level only) | **Remediation Task** |

Details: [Issue types](issue-types.md).

An AI agent of your own can check a finding in this space, with or without OpenCTEM:
[Work with your own AI agent](../user-guide/work-with-your-ai-agent.md).

## Why one space

Everything lives in one Jira space, for example with the key `CTEM`:

- One set of schemes, one set of Automation rules, one place to report from.
- A developer can open the campaign (Epic) a finding belongs to.
- Findings, exceptions and program work link to each other without
  cross-space permissions.

People still see only their part. Three tools keep the parts apart inside the
one space:

| Need | How |
|---|---|
| Only the security team and the approvers see risk exceptions | Every Risk Exception gets the **Exception** security level, set by a rule when it is created |
| Sensitive findings stay hidden | Findings start at **Restricted**. Critical findings in production and red team work get **Confidential** |
| Developers see their fix work, leaders see the program | Separate boards and shared filters per audience |

Details: [Roles, permissions and security levels](access.md) and
[Boards, filters and dashboards](boards-and-filters.md).

## Two levels: Essentials and Full

| | Essentials (start here) | Full |
|---|---|---|
| For | A team that wants a working process in about a week | A program that needs metrics, audit evidence and per-system routing |
| Issue types | Finding, Epic, Risk Exception, Sub-task, Task | the same, plus Remediation Task |
| Finding statuses | 9 | 10 (adds Mitigated) |
| Finding transitions | 13, plus one hidden transition for Automation | 19, plus the hidden one |
| New custom fields | about 13 | about 50 in all |
| Automation rules | 12 (start with 4) | 23 |
| Boards | Findings, Program (Scanner if you need it) | Triage, Fix work, Retest queue, Scanner, Exceptions, Program |

Essentials is a strict subset of Full. Nothing in Essentials is renamed,
removed or given a new meaning later, so you can upgrade at any time without
moving data. See [Upgrade from Essentials to Full](upgrade-to-full.md).

## Three rules that hold at both levels

1. **Only the security team closes a finding.** A finding closes through
   **Retest passed**, or through a security verdict (duplicate, false
   positive, accepted risk). A developer can say "fixed", never "closed".
2. **Every ending sets a resolution, every re-open clears it.** Otherwise
   "Unresolved" filters and resolution-time reports are wrong.
3. **Flags live in one closed list.** The project-scoped field **CTEM Tag**
   replaces Jira's site-wide Labels for people and rules. See
   [Fields and screens](fields-and-screens.md#ctem-tag).

## How OpenCTEM and Jira share the work

The same Jira space works on its own, and it works with OpenCTEM connected.

| Decision | With OpenCTEM connected | Jira only |
|---|---|---|
| Is it real, how severe | Security, in OpenCTEM | Security, in Jira |
| Start the fix, ask a question, say it is fixed, ask to accept the risk | The assignee, in Jira | The assignee, in Jira |
| Is it really fixed, is it a false positive, is the risk accepted | Security, in OpenCTEM; OpenCTEM then moves the Jira issue | Security, in Jira |
| Priority and due date | OpenCTEM sets them when it creates the issue | Jira Automation |

One field, **Managed by** (Jira or OpenCTEM), tells the Automation rules which
side computes priority, due dates and exception handling on each finding. A
Jira status never closes a finding in OpenCTEM: moving an issue to a done
status only claims a fix, and OpenCTEM verifies it. See
[Connect OpenCTEM](connect-openctem.md).

## How to use this guide

1. Read this page, [Issue types](issue-types.md) and
   [What goes into the CTEM space](what-goes-in.md).
2. Agree on the decisions in [Before you start](setup.md#before-you-start)
   (SLA days, approval limits, who keeps the system table).
3. Follow the [Setup checklist](setup.md) for Essentials. Each step says how
   to check it and how to undo it.
4. Optional: [Connect OpenCTEM](connect-openctem.md).
5. Later: [Upgrade from Essentials to Full](upgrade-to-full.md).

Something does not work: [Troubleshooting](troubleshooting.md).

Menu names follow Jira Cloud with a company-managed space. Atlassian has
renamed "projects" to "spaces" on newer sites; older sites and some menus
still say "project". The steps are the same.
