---
title: Scanning
parent: Platform console
nav_order: 4
---

# Console scanning settings
{: .no_toc }

The **Scanning** group and the scanning pages of the settings rail of the
[platform console](index.md): what the platform may scan for organizations, with which
sensors, and the content and intelligence every organization shares. **Platform sensors** and **Vulnerability data** are in the
sidebar group; the other pages are in the settings rail.

1. TOC
{:toc}

---

## Scan approval

**Scan approval** sets whether organizations choose their own scan approval
(**The organization decides**, the default: each owner turns scan approval off, on or strict, and it is off until they do) or the platform sets the least mode for all
(**On**, **Strict**). An owner may choose a stricter mode, and the platform can no longer keep approval off for an organization that chose it. One organization can also be set on its
**Scope** tab. In every mode, widening scope still passes the platform deny
list, and asks for re-authentication when the organization turned that on for
[sensitive actions](../identity/two-factor.md#re-verification-policy). Changing
the platform setting needs a platform owner or an operator, changing one
organization's needs a platform owner; both need a fresh code and a reason, and the
organization's administrators are told. See
[Scope](../scanning/scope.md).

## Scan identification

**Scan identification** sets the User-Agent and up to 4 request
headers that every organization's scans send, each optionally enforced so an
organization cannot replace it. Saving needs a fresh code and a reason and
notifies every administrator. See
[Scan identification](../scanning/scan-identification.md).

## Platform scanning

**Platform scanning** holds the rules for scans that run on the platform's own
sensors and, once a release enables them, the shared sensor fleet. It has two
tabs, **Policy** and **Blocked names**.

![The Platform scanning page: the notice that shared sensors are not available in this release, and the Verified domain before platform sensors scan section]({{ site.baseurl }}/assets/images/console/platform-scanning.png)
*Figure: Scanning, Platform scanning.*

- **Verified domain before platform sensors scan**: whether an organization must
  prove it owns a domain before platform sensors scan a target. Off by default (an
  organization's scope entry is enough); on by default when the server runs with
  `MANAGED_SERVICE=true`. A value saved here always wins over the default. Turn it
  on for a public multi-tenant service, so nobody can point your sensors at someone
  else's systems. Either way, scope entries, exclusions, the platform deny list,
  scan zones for private addresses and tier ceilings stay in force.
- **Blocked target names** (tab **Blocked names**): names no organization may add
  to its scope or scan. They are checked when an entry is added and again before
  every scan.
  - **Block government and military names** is on by default. Instead of turning
    it off, use **Grant exception**: one organization, one name, until a date,
    with the reference of the written authorisation. You can extend or revoke an
    exception.
  - **Also blocked on this installation** takes your own list, one domain per
    line. An exception never lifts these names. Names set in `SCOPE_DENY_EXTRA`
    on the server are shown too.
  - Changes need a platform owner, a fresh code and a reason. With
    `MANAGED_SERVICE=true`, an exception and turning the rule off also need a
    second platform owner's approval.
- **Shared sensors**: this release does not make them available, so the
  **Policy** tab shows the notice
  **Shared sensors are not available in this release**. What
  they will do is described in [Shared sensors](../sensors/shared-sensors.md). The
  sensors themselves and the instance scan zones are on
  [Platform sensors](#platform-sensors), which the page links to.

## Platform sensors

**Scanning > Platform sensors** lists the sensors the platform
itself owns. Organizations never see them by name. The page does not depend on the
shared scanning switch: while shared scanning is off it says that
sensors connected now serve platform roles (feed relay, passive discovery, the AI worker) and
start scanning for organizations only when shared scanning is turned on.

![The Platform sensors page: Enroll a sensor, two platform sensors with their status and version, and the Platform scan zones section]({{ site.baseurl }}/assets/images/console/platform-sensors.png)
*Figure: Platform sensors.*

The page holds:

- **Enroll a platform sensor**, which issues a single-use enrollment token (an optional
  name and a lifetime of 5 to 60 minutes); start the sensor with
  [`SENSOR_INSTANCE_ENROLLMENT_TOKEN`](../sensors/settings.md#SENSOR_INSTANCE_ENROLLMENT_TOKEN) set to it and it pairs with its own key as a
  sensor of this instance, with no organization and the least-privilege grant. For a feed relay
  use the command under [Feed delivery](#feed-delivery) instead;
- the **sensor list**, with pause and retire;
- who uses this platform's [Tenable.sc connector](../sensors/connector-tenable.md#name-the-organization), with its state;
- the **instance scan zones** (the private address ranges platform sensors may reach).

Any administrator with `platform.sensors.read` sees the page; enrolling, pausing,
retiring and editing zones need `platform.sensors.manage` (platform owner or operator), a reason
and a fresh code, enforced by the API. The **Platform sensors online** tile of the
console **Overview** opens it.

## Target mappings

**Target mappings** decide which asset types each scanner target type can scan.
Scans skip assets that no active mapping covers.

- The cards: **Mappings**, **Active**, **Inactive**, **Target types mapped** and
  **Asset types covered**; filter by target and asset type.
- The asset type catalog already decides most pairs: **Show built-in pairs** lists
  them read-only. They change with a release and cannot be edited here; custom
  mappings only add to them, and a mapping for a pair the catalog already has is
  refused (409).
- **New mapping** (super admin, with a step-up code and a reason of 10 to 500
  characters kept in the audit row): the target type (for example URL,
  domain, IP, host, repository, container, cloud account, service, port, database,
  API, certificate), the asset type, whether it is the primary mapping, its
  priority and whether it is active. The pair cannot be changed later.
- Edit, activate, deactivate or delete a mapping: super admin, step-up code and
  reason, as above (API clients send `reason` in the JSON body of `POST`, `PATCH`
  and `DELETE`, or get 400). Operations admins keep read access. Each confirmation
  explains which assets scans would skip.

## Content packs

**Content packs** are the templates, rules and wordlists the platform ships to
sensors. **Add pack** (upload an archive, tar or tar.gz up to 128 MiB, or import
from a URL with its expected digest; upload only when feeds come through a relay sensor) lints the files, leaves out the ones that
fail, flags suspected secrets for your acknowledgement, classifies the pack and
signs it; sensors run only signed packs. A pack is delivered through a
**channel**: **Point {channel} here** rolls a version out to the sensors on that
channel at their next content check. **Revoke** stops sensors from running a pack
and clears any channel that points at it (irreversible). Changes need a super
admin, a fresh code and a reason.

## Content catalog

**Content catalog** is the instance's signed catalog of rules, templates, sensors
and other packages that organizations install from (in the organization's **Settings › Tools and sensors › Content catalog**).

![The Content catalog page: Publish a package and Import a bundle, the signed packages with their type and version, and the Trust section]({{ site.baseurl }}/assets/images/console/content-catalog.png)
*Figure: Scanning, Content catalog.*

- **Trust**: the trust roots, key set version, signed index, revocation list and
  last import. Trust roots are set on the server (`CONTENT_TRUST_ROOT_KEY_IDS`,
  optionally `CONTENT_SIGSTORE_TRUSTED_ROOT`) and are read-only here, so a stolen
  console session cannot trust new content. Without a root the page says **The
  catalog is not set up** and imports are refused.
- **Import a bundle** (tar or tar.gz): verified against the trust roots (key set,
  signed index, revocation list, every package) before anything is stored.
- **Publish a package**: an instance package (manifest `package.yaml` and its
  artifact), offered to every organization next to the imported catalog.
- The package list (**This installation** or **Signed catalog**), each package's
  versions newest first, and **Revoke** for a version: every organization's
  installation of it becomes revoked and stops being delivered to its sensors.

Import, publish and revoke need a super admin, a fresh code and a reason. The list
never shows an organization's private packages or installations. See
[Content delivery](../sensors/content-delivery.md).

## Vulnerability data
{: #threat-intelligence }

**Vulnerability data** shows the platform-wide feeds every organization uses to
prioritize findings (EPSS and the known-exploited list among them), one card per
feed with one state computed by the server: **Up to date**, **Waiting for the
publisher**, **Stale**, **Failing**, **Refused**, **Running** or **Off**. A card shows
the error as a code with an action (the raw text behind **Details**), the catalog
size and the last run's changes, the last attempt and the last success, the next
run, and for the vulnerability bundle feed its sequence, signature and per-source
freshness.

**Sync now** (operations admin or operator) queues a run in the background and answers at once;
the card shows **Running**, the page refreshes every two seconds meanwhile, and a
message reports each feed's real outcome. A feed runs once at a time across servers;
a feed that is off or not configured is not started, and a second request within 15
seconds is refused. Turning a feed on or off needs the same roles and a
confirmation. Turning a feed off always asks first, because it stops
the updates of every organization.

KEV and EPSS arrive only inside the signed vulnerability release: the
platform never calls CISA or FIRST. **Sync now** on the KEV or EPSS card imports the newest release. While
any of the three feeds is out of date or was never loaded, users are told and
the administrators are alerted (the console shows one line on Threat
intelligence, an item under **Needs attention** and a small mark in the header
instead of a red box on every page); setup and every error code:
[Set up the vulnerability feed](../operations/vulnerability-feed-setup.md).

**How old the data may be** sets after how many hours without a newer release the feeds show
as stale, the administrators are alerted and every user sees the banner. It needs a platform
owner. A higher limit hides out-of-date data for longer.

### Feed delivery

The **Feed delivery** card on this page chooses how the platform receives its feeds
(super admin, a fresh authenticator code, audited): **Direct** (the platform downloads them
itself) or **Relay** (one to three platform sensors with internet access download them for
the platform, which then makes no outbound feed request). The sensor list offers only
active platform sensors that can relay and names the reason for the others (not active,
`SENSOR_FEED_RELAY=0` on the host, no pinned job-signing key, or a sensor release that is
too old); an organization's sensor is never offered. In relay mode the card shows per feed
the last good import, the feed age, the round in progress and why a feed is stale, per relay
sensor whether it is online and the bytes it relayed in the last 24 hours, and the alerts sent
to administrators. **Switch to direct now** (confirmed, audited) is the escape hatch; the
platform never falls back on its own. A new Compose install with the bundled sensor starts in
relay mode; an existing installation stays direct until you choose.

To add a relay on another host, run one command on the platform server and paste the block it prints:
`sudo openctem-relay-command` (installer kit) or `./openctem relay-command` in the `deploy` folder
(Docker Compose). **Issue token** on the Platform sensors page is not for relays. Setup, reasons and alerts:
[Feeds](../operations/feeds.md#feed-relay-no-outbound-access-from-the-platform).

### Vulnerability feed address

The **Vulnerability feed address** card, next to Feed delivery, sets where the signed
vulnerability feed is downloaded from: the **release address** and up to five **mirrors**
tried after it. The card shows the delivery mode; in relay mode the relay sensors download
from the release address and the mirrors are marked as used in direct mode only. Addresses
must be https, without a user name, password, query or fragment. An address on a private
network (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, fc00::/7) is refused with "must not
point to an internal network address" unless its range is allowed under
[Private networks](settings.md#private-networks) or in `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS`
on the server: allow the smallest range that holds the mirror (see
[A mirror on a private address](../operations/vulnerability-feed-setup.md#a-mirror-on-a-private-address)).
Loopback, link-local and cloud metadata addresses and the platform's own services are never
allowed. Saving needs a platform owner, a fresh authenticator code and a reason; the
change applies at the next sync without a restart, is recorded in the admin activity with the
old and new addresses, and every administrator is told. While the server sets
`VULNFEED_BASE_URL` or `VULNFEED_MIRRORS`, the card is locked: change it on the server, or
remove the variables to manage the address here.

**Test fetch** downloads the newest signed release index from each address and checks it
against the signing root, without importing anything. Each address shows **Verified** with
the release number (and says so when that release is older than the one already applied),
or one of three answers: blocked (the address is on a private range that is not allowed),
not verified (no verified feed was found there) or not configured (the feed import is not
available on this server). The answer never says whether the host was down, answered an
error or served files that do not verify; that cause is in the server log. Every test is
recorded in the admin activity. The test is off in relay mode and when the server reads the
feed from a local folder, because the platform then makes no outbound request.

Two values are only shown, never changed here: the **signing root** (**Official root** or
**Custom root (set on the server)**, with its key fingerprint) and whether a **local feed
folder** is set on the server (never its path). Every downloaded file is checked against the
signing root, so a wrong address can stop the feed but never change what is imported.
