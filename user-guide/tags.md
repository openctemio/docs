---
title: Tags
parent: User guide
nav_order: 5.7
---

# Tags

A tag is a short free-text label on an asset, such as `pci`, `external` or
`team-payments`. Tags are how you cut the inventory your own way. Several
other features read them, so a tag set once is used in many places.

Tags live on assets. A finding does not carry its own tags in the list: it
uses the tags of its asset (the **Asset tag** filter on the Findings page, and
the tag conditions of the rules below).

## Set and change tags

- **On one asset.** Open the asset, choose **Edit tags**, type a tag and press
  Enter, then **Save tags**. You need `assets:write`.
- **On many assets.** In the inventory, select rows and use **Add tag** (the
  tag is added, existing tags are kept) or **Remove tags** (tick the tags to
  remove from the selected assets).

Saving an asset's tags changes only the tags you added or removed: a tag that a sensor, an
import, a rule or another person set while the form was open is kept. A tag may contain a comma.
In the API, `PUT /api/v1/assets/{id}` takes `tags_add` and `tags_remove` (additive; `tags` still
replaces the whole list) and `POST /api/v1/assets/bulk/tags` (`assets:write`, up to 100 assets per
request) adds or removes one tag on many assets.

An asset holds at most 50 tags and a tag is at most 50 characters.

### System tags

Some tags are set by the platform, for example the tag an asset gets when a
bug-bounty program lists it. They show under **System tags** in the tag
filter, are read-only, and cannot be added or removed by hand. A person who is
not an organization owner sees the system tags only of programs they may see.

## Filter by tag

On the Assets page open the **Tags** filter:

- Search the tags of your organization, most used first.
- **Match** **Any** returns assets with at least one selected tag. **All**
  returns assets with every selected tag.
- **Exclude** leaves out assets that carry a tag.

The selection shows as a chip (for example, **Tags include all of** the
values) that you can remove. In the Findings page filters, **Asset tag** does
the same for the findings of those assets.

## Where tags are used

| Feature | How it uses tags |
|---|---|
| [Groups that update themselves](groups-that-update-themselves.md) | A group rule can select assets by tags (any of). Members follow the tags. |
| [Scans](../scanning/scans-and-runs.md#choose-targets-by-tag-or-filter) | From v0.36.1 a scan can choose its targets by tag or filter. |
| [Team and access](02-team-and-access.md) | A team's scope rule can assign assets by **Tag match**, **Any (OR)** or **All (AND)**. |
| [Settings and integrations](10-settings-and-integrations.md) | A scan window policy selects its targets by **Tags**. Jira routing rules can match finding tags. |

Business units and crown jewels also take tags of their own when you create
them. Those do not filter the asset inventory.

**A tag that a rule reads is protected.** When a team access rule, an assignment
rule, a scan window, a scan approval rule, or the rule of a group that a scan or a
team uses reads a tag, only people who may edit that kind of rule can change the
tag on an asset. Sensors, connectors and imports cannot set it: the tag is left
out and the rest of the import is unaffected. From v0.36.1 the same holds for a
tag that a scan's target rule reads, with one difference: an import may still
set a tag that such a rule includes, but never one that it excludes.

Otherwise tags are only labels. Use groups and access rules to decide who sees
what.
