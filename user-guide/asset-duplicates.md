---
title: Asset duplicates and merge
parent: User guide
nav_order: 4.6
---

# Asset duplicates and merge

The same server or site can reach OpenCTEM from several places: a scanner sees
an IP address, a cloud connector sees an instance id, an import names the host.
The platform joins these into one asset on its own when the match is certain.
When it is not, it asks a person: the pair is listed under **Possible
duplicates**, and you either merge them or keep them separate.

## How the platform decides two assets are one

When a scan, import or connector reports an asset, the platform looks for an
existing asset in this order and uses the first that fits:

1. A strong identifier: a host id, cloud resource id, BIOS UUID, serial
   number, directory object id, MAC address or repository id. A strong
   identifier belongs to one asset only.
2. A network device matched by its address.
3. The exact same name.
4. A host name or FQDN seen on exactly one asset in the last 7 days.
5. An IP address, external id, repository or certificate fingerprint that
   points at exactly one asset. An IP address counts only if it was seen on
   that asset within the trust window (7 days by default), and an asset with
   more than 20 addresses is not matched by address at all.

From v0.36.1 an address that every machine can have (loopback, link-local,
carrier-grade NAT, unspecified, multicast or broadcast) never joins two hosts or
network devices. Assets joined this way before stay as they are.

When exactly one asset fits, the report is folded into it; nothing is asked.
When the evidence points at more than one existing asset, the platform never
merges on its own. It raises a review instead, with one of these reasons:

| Reason in the list | What happened |
|---|---|
| **Shared IP address** | One IP address matched several assets |
| **Conflicting identifiers** | The identifiers of one report point at different assets |
| **Shared identifier** | Two assets carry the same strong identifier |
| **Renamed host** | One scanner saw one IP address under two names |
| **Name or IP match** | An older review without a stored reason |

A background check looks for shared identifiers and renamed hosts when the
platform starts and then every hour. It only raises reviews; it never merges.

## Who can do it

| Action | Permission |
|---|---|
| See **Possible duplicates** and an asset's **Identity history** | `assets:read` |
| **Merge** or **Keep separate** | `assets:delete` |

Owners and admins hold `assets:delete`; members and viewers do not, so they
see the list without the buttons. A member whose data scope is limited sees
only the reviews where every asset is in their scope.

## Review possible duplicates

1. Open **Discovery › Assets**, tab **Needs attention**, and select **Possible
   duplicates** in the list of reasons (`/assets/duplicates`); the sets open
   beside the list. The asset overview also shows
   **1 duplicate set to review** (or the number of sets) when there is
   something to decide.
2. Each row is one set:
   - **Identity**: the assets involved.
   - **Reason**: why they were flagged (see the table above).
   - **Evidence**: what matched.
   - **Keep**: the asset that stays, with its finding count. The platform picks
     the asset with the most findings, then the oldest one.
   - **Merge into it**: the assets that would be merged into it, with their
     finding count.
   - **Flagged**: when the set was raised.
3. Open the assets (click their names) and check they really are one thing:
   same host, same site, same repository.

The list shows the sets with the most findings first.

### Merge

1. Click **Merge** on the row.
2. The dialog **Merge 1 asset into ...?** (or **Merge 3 assets into ...?**)
   says which assets are removed from the inventory and that their findings
   move to the kept asset. Type the name of the asset that is kept (from
   v0.32.0; before, the number of assets being merged) and click
   **Merge 1 asset** (or **Merge 3 assets**). A merge cannot be undone.
3. You see **Duplicates merged**, and the set leaves the list.

The kept asset cannot be swapped in the console. If the wrong asset is marked
**Keep**, click **Keep separate** and correct the data at the source instead.

### Keep separate

Click **Keep separate** (on a phone, it is in the row's **More** menu). There
is no confirmation. You see **Kept as separate assets**. The platform remembers
the decision for that pair and does not raise it again from identifiers or the
hourly check. A later scan can still raise a set flagged for a **Shared IP
address** again.

## What a merge keeps and what it removes

A merge runs as one step: either everything moves or nothing does.

Moved to the kept asset:

- **Findings.** Every finding moves. When the kept asset already has the same
  finding, the older of the two stays and the other is marked **Duplicate** of
  it, with its comments, activity, evidence and approvals carried over. No
  finding is deleted.
- Exposures, scan runs, suppression rules and SLA policies bound to the asset,
  services and ports, software and technologies, web endpoints, owners, access
  grants, asset groups, business units, identifiers (shown under
  **Identifiers** and **Also known as** in the asset's details), relationships
  and child assets.
- The crown-jewel flag: if any merged asset was a crown jewel, the kept asset
  is one.

When the kept asset already has the same entry (for example the same owner or
the same port), the kept asset's entry stays and the duplicate entry is
dropped. A relationship that would point from the asset to itself is dropped.

Removed:

- The merged assets themselves. They are deleted from the inventory, with
  their own state history.
- What lives only on the merged asset's own record: its tags, description and
  custom properties are not copied. Add any you need to the kept asset before
  you merge.
- Other open reviews that named a merged asset. If duplicates remain, the
  platform raises them again.

What is recorded:

- The kept asset's details show **Identity history**, for example
  `merged "web-01.example.com" into this asset` by **Deduplication (admin)**
  for a merge a person approved. The person is named in the audit log.
- The audit log gets one **Asset duplicate merged** entry per merged asset,
  with the kept asset and the review.
- `GET /api/v1/assets/dedup/merge-log` lists merges (add `?asset_id=` for one
  asset).

### Undo

A merge cannot be undone. There is no unmerge in the console or the API: the
merged assets are gone, their findings stay on the kept asset, and their
identifiers now belong to the kept asset, so later reports about them join the
kept asset too. Check the set before you click **Merge**.

## Which source wins for an asset's values

Duplicate detection has no settings page. **Organization settings › Findings
and assets › Asset sources** (`/settings/asset-sources`) is a different
setting: when scans, imports, connectors and feeds disagree about one asset's
criticality, owner or exposure, it decides which source wins. See
[Asset sources](10-settings-and-integrations.md#asset-sources).

The two duplicate-detection limits (the IP trust window, 7 days by default,
and the most addresses an asset may have and still be matched by address, 20
by default) can be changed per organization only through the API:
`PATCH /api/v1/tenants/{tenant}/settings/asset-identity` with
`stale_asset_days` (0 to 365) and `max_ips_per_asset` (0 to 100); 0 means the
default. Owners and admins only.

## Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| No **Merge** or **Keep separate** buttons | You do not have `assets:delete` | Ask an owner or admin |
| **Could not approve review** or **Could not reject review** | The set was decided by someone else (`Dedup review is no longer pending`, 409), or it no longer exists (`Dedup review not found`, 404) | Reload the list |
| A set you expected is missing | One of its assets is outside your data scope | Ask someone with access to all of them |
| The same two assets come back after **Keep separate** | They were flagged again for a shared IP address | Keep them separate again, or give the hosts distinct addresses at the source |
| Two assets you know are one thing are never flagged | Nothing they report links them (different names, no shared identifier, addresses not seen recently) | Add a shared identifier at the source (for example a host id from an agent or connector) |
| `stale_asset_days must be 0-365 (0 = system default)` or `max_ips_per_asset must be 0-100 (0 = system default)` | Value out of range in the identity settings call | Use a value in range |

## Security notes

- **Merges need the delete permission**, because the merged assets are
  deleted. Members cannot merge by default.
- **Nothing merges on its own when there is doubt.** Only a certain match is
  joined automatically; every ambiguous one waits for a person.
- **Data scope applies.** You see and decide only sets whose assets are all in
  your scope; merges never move data between organizations.
- **Merges are recorded.** Each merged asset leaves an audit log entry and an
  **Identity history** line on the kept asset. Keeping assets separate is
  recorded on the review only, not in the audit log.
