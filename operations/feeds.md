---
title: Vulnerability and program feeds
parent: Operations
nav_order: 4.5
---

# Vulnerability and program feeds
{: .no_toc }

See how it works: [Feed build and signing](../how-it-works/vulnerability-intel/feed-build.md), [Feed delivery](../how-it-works/vulnerability-intel/feed-delivery.md), [KEV and EPSS updates](../how-it-works/vulnerability-intel/kev-epss.md).

Setting the feed up for the first time, or every user sees "Vulnerability data has not
been loaded yet"? Follow [Set up the vulnerability feed](vulnerability-feed-setup.md).
This page is the reference.

Two public feeds give the platform data it never collects itself. Nothing is
installed on your hosts: the platform downloads a signed bundle (or reads
one you copied to it), verifies it against a key you pin, and imports it.

| Feed | Gives | Used by | Source |
|---|---|---|---|
| Vulnerability feed | Products, CVEs and affected version ranges (from the NVD) | Matching the software inventory of your assets against known vulnerabilities | Feed: [`openctemio/vulnfeed-bundles`](https://github.com/openctemio/vulnfeed-bundles); collector code: [`openctemio/vulnfeed`](https://github.com/openctemio/vulnfeed) |
| Program feed | Public bug-bounty and vulnerability-disclosure programs: owner, policy, bounty, published scope | **Scoping > Scope > Programs** (the public program monitor) | [`openctemio/programfeed`](https://github.com/openctemio/programfeed) |

The platform never calls the vulnerability sources or the bug-bounty
platforms. CISA KEV and EPSS travel with each vulnerability release too (see
[KEV and EPSS](#kev-and-epss)); from v0.24.0 that is their only source, and the
platform never calls CISA or FIRST itself.

1. TOC
{:toc}

---

## Status

The vulnerability feed publishes a signed release several times a day in
[`openctemio/vulnfeed-bundles`](https://github.com/openctemio/vulnfeed-bundles)
(tags `v1-N`); the platform release that makes this repository its default
pins the official root key id, so nothing needs configuring. The program feed
has not published a signed release yet:
`https://github.com/openctemio/programfeed/releases/latest/download/latest.dsse.json`
answers 404 and there is no root key id to pin; until then the public program
monitor shows only the programs of a [local bundle](#program-feed-a-local-bundle)
you build yourself.

{: .note }
The feed used to be published in the releases of `openctemio/vulnfeed`, which
now holds only the collector code and a copy of the feed for a transition
period. Platforms older than the release that changed the default keep reading
that copy; to switch an older platform now, set `VULNFEED_BASE_URL` to
`https://github.com/openctemio/vulnfeed-bundles/releases`.

## How it works

Each feed publishes GitHub releases (the vulnerability feed several times a day): a signed pointer
(`latest.dsse.json`), signed manifests and the record files, in whole
bundles (v1) and in chunks (v2, only the changed chunks are fetched). The
platform checks, before it imports anything:

- the manifests are signed by a key of the key set, and the key set by the
  **offline root** whose key id you pin;
- the sequence only moves forward (no rollback) and the bundle is not
  expired (7 days);
- every file's size and SHA-256.

A bundle that fails a check is not imported; the previous data stays.

## Vulnerability feed

| Variable | Default | Meaning |
|---|---|---|
| `VULNFEED_ROOT_KEY_ID` | the official root | The pinned root key id (`SHA256:...`, `keys/root-keyid.txt` of the vulnfeed-bundles repository). Set it only to trust a feed you sign yourself. Platforms older than the release that built the official root in need it set. |
| `VULNFEED_BASE_URL` | `https://github.com/openctemio/vulnfeed-bundles/releases` | Where the releases are. Setting it pins the address; unset, a platform owner changes it in the console |
| `VULNFEED_MIRRORS` | empty | Comma-separated https mirrors, tried after the release (direct mode only). Setting it pins the address too |
| `VULNFEED_BUNDLE_DIR` | empty | Air-gapped: a directory holding the files of one release (server only; the console shows whether it is set) |
| `FEED_CACHE_DIR` | `<system temp dir>/openctem-feeds` | Cache of verified chunks between imports |

The release address and the mirrors are also managed in **Console > Threat
intelligence > Vulnerability feed address** (sidebar **Sensors and scanning**) (platform owner, fresh authenticator code,
reason; audited), with a **Test fetch** that checks each address against the signing root
without importing ([console](../console/scanning.md#vulnerability-feed-address)). The
environment variables are the default; when either is set the console shows the address
locked. The root key id stays a server setting: it is what every file is checked against.

The `vuln-feed-import` worker runs every 20 minutes. On a platform older than
the built-in root, with `VULNFEED_ROOT_KEY_ID` unset it imports nothing; the `vulnfeed` row of the
threat-intelligence sync status stays `pending`.

**Air-gapped**: on a connected machine, download a release and verify it
with the feed's own tool, then copy the directory to the platform and point
`VULNFEED_BUNDLE_DIR` at it (step by step, with the mount and the refresh:
[Option 3: provide a bundle directory](vulnerability-feed-setup.md#offline-no-network-path)):

```bash
gh release download --repo openctemio/vulnfeed-bundles --dir bundle
git clone https://github.com/openctemio/vulnfeed && (cd vulnfeed && go build -o ../vulnfeed-bin ./cmd/vulnfeed)
./vulnfeed-bin verify --dir bundle --root-key-id "$(cat vulnfeed/keys/root-keyid.txt)"
```

## KEV and EPSS

Each vulnerability release carries two more signed files: the CISA Known
Exploited Vulnerabilities catalog and the EPSS scores, with their data dates
and attribution. The platform verifies them with the same pinned root key and
applies each one only when its data date is newer than the data it already
holds, so an older or replayed release never rolls them back.

From v0.24.0 the release is the **only** source of KEV and EPSS: the platform no
longer calls `www.cisa.gov`, `raw.githubusercontent.com` or
`epss.empiricalsecurity.com`, and the console setting "Where KEV and EPSS come
from" is gone (a stored value is ignored). Each release that carries KEV or EPSS
counts as a check of that feed; when the release carries a copy older than the
feed's stale limit, the feed fails with `source_stale`. **Sync now** on the KEV or
EPSS card imports the newest release. An installation that does not receive the
vulnerability feed has no KEV flags and no EPSS scores.

## Feed relay: no outbound access from the platform

A platform in an internal network can receive every feed through a **platform
sensor** that has internet access (for example in a DMZ), so the platform itself
needs no outbound access at all. The sensor is only a pipe for signed files: the
platform decides which files it needs, the sensor downloads exactly those from the
official feed origins and sends them back, and the platform verifies every file
with each feed's own pinned key before anything is applied. A relay can delay a
feed, never change it, and it is never a way out for the platform's data: it only
downloads named files from fixed origins.

What is relayed: the vulnerability feed with its KEV and EPSS data, and the release
feed of the version check. In relay mode the platform also stops the online
version check and the program feed's URLs (not relayed yet; the
status lists it), so it makes no outbound feed request. The platform never falls
back to fetching directly on its own: only an administrator changes the mode.

**Defaults.** A new Docker Compose install with the bundled sensor starts in relay mode:
the bundled sensor becomes the relay as soon as it enrolls. An existing
installation keeps fetching directly until an administrator switches it.

| Install | Toggle | Default |
|---|---|---|
| Docker Compose (`docker-compose.sensor.yml`) | the sensor-token step runs `bootstrap-admin sensor-token -feed-relay` | relay for a new install |
| Helm chart `openctem` | `feedRelay.newInstallRelay` (passes `-feed-relay` to the enrollment Job; `false` by default, set it to `true` together with `sensor.enabled` and a platform image that knows the flag), `sensor.feedRelay.enabled` (`false` sets `SENSOR_FEED_RELAY=0`), `sensor.feedRelay.origins` (extra origins, also added to the signer's `SIGNER_FEED_ORIGINS`) | direct unless `feedRelay.newInstallRelay=true` |
| Installer kit (openctem-ansible) | `openctem_feed_relay_sensor: true` runs a relay sensor beside the stack; `openctem_sensor_feed_relay_origins` (extra origins for the signer's `SIGNER_FEED_ORIGINS` and the relay) | relay for a new install with the switch on, else direct |

The new-install switch never changes an existing installation: the platform
already holds its feed delivery setting (`direct`), and the switch only writes
one that was never written.

**Add a relay sensor** in one step, on the platform server:
`docker-compose.relay-sensor.yml` (Compose) or `openctem_feed_relay_sensor: true` (installer
kit) for a relay on that server, or `./openctem relay-command` / `sudo openctem-relay-command`
for a relay on another host (it prints one block to paste there). The token a relay enrolls
with is a **relay token**: the platform designates its sensor as soon as it enrolls and
reports the feed relay, up to three relays, and writes a critical audit entry. A fourth is
enrolled but not used, and the card names it. The relay's job-signing key is read on the
platform server, never from the API. Step by step:
[Option 4](vulnerability-feed-setup.md#option-4-relay-through-a-sensor).

Requirements and the console step:

1. A **platform (shared) sensor** with internet access. A shared
   sensor with a pinned job-signing key relays by default; set
   [`SENSOR_FEED_RELAY=0`](../sensors/settings.md#SENSOR_FEED_RELAY) on a host
   that must not. An organization's sensor never relays.
2. The platform needs its **job signer** (it signs every relay round). A relay
   downloads only from the release address in force (the console's Vulnerability feed
   address, else `VULNFEED_BASE_URL`; the direct-mode mirrors are not used). To relay from your own mirror, add
   it to `SIGNER_FEED_ORIGINS` on the signer **and**
   [`SENSOR_FEED_RELAY_ORIGINS`](../sensors/settings.md#SENSOR_FEED_RELAY_ORIGINS)
   on the sensor.
3. A super administrator opens **Console > Threat intelligence >
   Feed delivery**, selects **Relay** and picks **one to three** relay sensors,
   then saves (a fresh authenticator code is asked for; the change is audited).
   The list offers only active platform sensors that report the feed relay; the
   others are named with the reason (not active, or cannot relay: the host set
   `SENSOR_FEED_RELAY=0`, there is no pinned job-signing key, or the sensor
   release is too old). An organization's sensor is never offered. The same
   change through the API: `PUT /api/v1/admin/settings/feed-relay` with
   `{"mode": "relay", "sensor_ids": ["..."], "expected_version": N}`.

**Several relays.** Any designated relay picks up the next round. If one stops
(no upload for ten minutes) or is removed from the list, another takes over its
round, so two relays give automatic failover.

**Several API replicas.** Nothing to configure: relayed files are stored in the
database and every replica sees them. No shared volume is needed on compose, Helm
or the installer kit. The relayed files are re-fetchable, so backups may skip the
data of the `feed_relay_files` table.

**Status** (`GET /api/v1/admin/settings/feed-relay`, any administrator): per feed
the applied release and its age, the round in progress (files and bytes delivered,
which relay holds it), and when a feed is stale, why:

| Reason | Meaning |
|---|---|
| `no_relay_designated` | relay mode is on but no relay sensor is designated (on a new install: the bundled sensor has not enrolled yet) |
| `relay_offline` | no designated relay was seen in the last 10 minutes |
| `signer_refused` | the job signer refused the round; the detail names the reason (for example an origin missing from `SIGNER_FEED_ORIGINS`) |
| `sensor_refused` | the relay sensor refused the round (signature or origin rule on the sensor) |
| `upstream_missing` | the feed host answered 404 for a file |
| `nothing_delivered` | the relay delivered no file of the round |
| `pin_mismatch`, `verify_failed` | a file did not match its pin or signature: someone served altered or unsigned files |
| `rollback_refused` | the relayed release is older than the one applied |
| `plan_failed`, `import_failed` | the platform could not plan or apply the relayed files |
| `round_expired` | the relay did not finish a round within 30 minutes |
| `spool_full` | the relayed files reached their quota (512 MiB) |

The **Feed delivery** card shows the same: per feed the last good import, the
feed age, the round in progress and which relay holds it, the stale reason in
plain words with the fix, and per relay sensor whether it is online, its last
round and the bytes it relayed in the last 24 hours.

**Alerts.** In relay mode the platform administrators are told by e-mail and on
the alert webhook (Console > Settings > Alerts) when:

| Alert | When | Level |
|---|---|---|
| No relay sensor online | no designated relay was seen for 1 hour (also when none is designated, or the bundled sensor never enrolled) | critical |
| Round failed | a relayed release failed verification (`verify_failed`, `pin_mismatch`, `rollback_refused`: possible tampering, nothing applied) | critical |
| Round refused by the signer | `signer_refused`, with the signer's reason | warning |

Each condition alerts once and sends one "resolved" notice when it clears;
restarting the API does not repeat it. Open alerts are listed on the card. How old
the data itself is gets watched in every mode, relay or direct, by the freshness
check (catalog and KEV 12 hours, EPSS 36 hours; KEV 6 hours before v0.24.2), which also shows the banner
to every user; it replaced the relay's own 48-hour "feed out of date" alert from
v0.24.0 ([Troubleshooting](vulnerability-feed-setup.md#troubleshooting)). From v0.24.2 the
bundle limit is a console setting, **Threat intelligence > How old the data may
be** (6 to 168 hours, 12 by default); KEV follows it and EPSS gets that limit plus a day, at
least 36 hours.

The "CVEs published" volume alert (the last 24 hours of new CVEs far below usual) compares, from
v0.26.0, each of the last two 24-hour windows with the median of the same weekday over the 8 weeks
before, and alerts only when both are under 30% of it. A quiet weekend or a public holiday no longer
alerts; no new CVEs for 48 hours still does. Its log line carries `scope=corpus`, `observed_24h` and
`expected_24h`.

**When no relay can reach the feeds.** The platform never falls back by itself.
A super administrator either chooses **Switch to direct now** on the card
(confirmed, step-up, audited; the platform then makes outbound feed requests
itself), or loads a signed offline bundle on the server
([offline feeds](../airgap/feeds.md)), which replaces relay mode.

Relay mode is not available while `VULNFEED_BUNDLE_DIR` is set (that directory
stays the only source) or without a job signer. Direct fetch, a mirror and the
bundle directory remain the other ways to receive the feeds.

## Feeds through a corporate proxy

Where the platform may call out only through a proxy, set it in the platform console under
[Outbound connections](../console/settings.md#outbound-connections) (from v0.35.0), or on the
server with `OPENCTEM_EGRESS_PROXY` or the standard `HTTPS_PROXY`. The feeds follow it like
every other outbound request; **Advanced > Route per type > Vulnerability feeds and updates**
can send them another way. The proxy must allow CONNECT to the feed hosts on 443. TLS stays end
to end and the bundles are verified against the built-in root key whatever path delivered
them. An internal mirror goes in **Reach directly** (or `OPENCTEM_EGRESS_NO_PROXY`); a mirror
on a private range also needs [Private networks](../console/settings.md#private-networks).

`OPENCTEM_HTTPSEC_FEED_PROXY` and `OPENCTEM_HTTPSEC_FEED_NO_PROXY` still work for the feeds
alone when no other proxy is set, and are deprecated: move the value to
`OPENCTEM_EGRESS_PROXY` or to the console. The API refuses to start on a value that is not a
proxy URL and never prints the password. See
[Environment variables](../configuration/environment-variables.md).

## Feed status and Sync now

**Threat intelligence** (sidebar **Sensors and scanning**) shows one card per feed (vulnerability bundles, KEV,
EPSS) with a state computed by the server: **Up to date**, **Waiting for the publisher**
(the feed has published nothing yet: not a failure), **Stale**, **Failing**, **Refused**
(a download failed a check, for example a KEV or EPSS snapshot under 90 % of the stored
catalog), **Running** or **Off**. Each card shows the last attempt and the last success
separately, the catalog size and what the last run changed, the next scheduled run
(every 20 minutes; the KEV and EPSS cards show the next bundle run, because they arrive
with the bundles), and an error as a code
with an action (the raw text behind **Details**). The vulnerability card also shows the
applied sequence, the key set and the freshness of each source.

**Sync now** queues the sync and returns at once; the card shows **Running** and a
message reports the outcome. A feed runs once at a time across API replicas: a feed
already running is not started twice, a feed started less than 15 seconds ago is
refused for a moment, and a feed that is off or not configured is not started.

## Program feed

| Variable | Default | Meaning |
|---|---|---|
| `PROGRAMFEED_ROOT_KEY_ID` | empty | The pinned root key id. **Empty: no signed program feed is imported.** |
| `PROGRAMFEED_URL` | empty | https release URL of the chunked feed, tried first |
| `PROGRAMFEED_MIRRORS` | empty | Mirrors, tried after `PROGRAMFEED_URL` |
| `PROGRAMFEED_DIR` | empty | A directory holding a release (a mirror or an upload) |
| `PROGRAMFEED_LOCAL_BUNDLE_DIR` | empty | Your own unsigned local bundle (below) |

Subscribing an organization to a public program never authorizes testing: its
scope entries stay inactive until an administrator accepts the program's
terms (with a recent sign-in), and a change of the terms makes them inactive
again. See [Scope](../scanning/scope.md).

### Program feed: a local bundle
{: #program-feed-a-local-bundle }

An organization may build an **unsigned, local-only** bundle that reads every
source, including datasets the public feed does not republish, for its own
platform only. It must not be redistributed, and you are responsible for the
terms of the sources it contains:

```bash
git clone https://github.com/openctemio/programfeed && cd programfeed
go build -o programfeed ./cmd/programfeed
./programfeed build --local-only --out local-bundle --cache httpcache
```

Copy `local-bundle` to the platform, set `PROGRAMFEED_LOCAL_BUNDLE_DIR` to it,
and have a platform administrator turn the local source on in the admin
console (it needs a recent sign-in and is audited). Its programs are
suggestions until confirmed; a signed record with the same id wins.

## Security notes

- Pin the root key id from the feed repository you trust, over a channel you
  trust (the repository itself, checked by a second person). It is the only
  thing that makes a bundle trusted.
- A mirror or an upload needs no trust of its own: the platform verifies the
  same signatures and hashes.
- The bundles hold public data only. The import writes platform-wide tables
  (no organization data); each organization's effects (matches, program
  updates) run afterwards, inside that organization.
