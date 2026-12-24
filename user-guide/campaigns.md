---
title: Campaigns
parent: User guide
nav_order: 7.5
description: One list for every campaign, test and fix, with the stage, lead, dates and progress of each.
---

# Campaigns
{: .no_toc }

A campaign is work with a goal and an end date. There are two kinds:

- **Test**: find weaknesses in a part of your estate and prove them, for
  example a pentest or a red team.
- **Fix**: get a known problem fixed by a date, for example one fix across
  many assets.

**Campaigns** (`/campaigns`) lists both kinds on one page. Open a row to work
on the campaign: a test campaign opens its page under Validation, a fix
campaign its page under Remediation.

1. TOC
{:toc}

## The list

The tabs split the list by stage:

| Tab | Test campaigns | Fix campaigns |
|---|---|---|
| **Active** | Testing, Reporting, Follow up, On hold | Fixing |
| **Planned** | Plan | Plan (draft) |
| **Closed** | Closed, Canceled | Closed, Canceled |

![The Campaigns page: the Active, Planned and Closed tabs, the Kind and Type filters, and test and fix campaigns with their stage, dates and progress]({{ site.baseurl }}/assets/images/user-guide/campaigns.png)
*Figure: Campaigns.*

Each row shows the name, the stage, the lead, the dates and the progress, with
the type in its own column (**Kind** can be turned on under **Display**). A late
campaign says so next to its end date. A window across two years shows both
years; an end before the start reads "(check dates)". From v0.36.1 a fix
campaign's due date cannot be before its start date.

Narrow the list with the search box (name), **Kind** and **Type**. The tab,
kind and type are kept in the address, so a filtered list can be shared or
bookmarked.

The old addresses still work: `/pentest/campaigns` opens this page filtered to
test campaigns, and `/remediation/campaigns` filtered to fix campaigns.

## Types

Each campaign has a type. The type is a label that you can filter by; it does
not change who can see the campaign or which checklists it runs.

| Kind | Types offered for a new campaign |
|---|---|
| Test | Pentest, Red team, Vulnerability assessment, Cloud review |
| Fix | Fix campaign, Emergency response |

From v0.36.1 the dialog offers these. The other types (Automated testing, Bug
bounty window, Third-party review, Due diligence) stay on existing campaigns, in
the list filter and in the API. A campaign's page shows its type, and
**Duplicate** keeps it.

A campaign created before types existed is a **Pentest** (test) or a **Fix
campaign** (fix).

## Create a campaign

**New campaign** asks what you want to do (**Test** or **Fix**), the type, a
name and the dates. For a test campaign it also asks what is tested, from your
organization's target list: the campaign starts with the default methodology
checklists of those targets, and none when you pick nothing. A **Starts with**
line names them and the sharing level (TLP:AMBER). Everything else (scope,
people, rules) is changed on the campaign page, which opens after **Create**.

In v0.35.x the dialog does not ask what is tested, so no checklist is added:
add one on the campaign's **Checklist** tab,
[Checklists in a campaign](../pentest/checklists.md#checklists-in-a-campaign).

You see only the kinds you may create: test campaigns need the campaign write
permission, fix campaigns the remediation write permission.

## Who sees what

The list shows each kind under its own rule, the same rule as the campaign's
own page:

- **Test campaigns**: the ones you are a member of. Owners and administrators
  see all of them. A client contact sees only what the campaign shares with
  clients, and no progress.
- **Fix campaigns**: the ones in the data you may see. Progress counts only
  the findings you may see.

A kind you have no read permission for, or whose module is off, is left out.
With neither permission, the page says you do not have access and names the
two permissions; either one opens it.

## See also

- [Validation: pentest campaigns](07-validation.md#pentest-campaigns): the
  test campaign page, its phases, findings, retests and report.
- [Mobilization: campaigns](08-mobilization.md#campaigns): the fix campaign
  page, its tasks and Jira epic.
- [Pentest campaigns and reports](../how-it-works/remediation/pentest-campaigns.md)
  and [Remediation groups, campaigns and tasks](../how-it-works/remediation/remediation-work.md):
  how each kind works.
