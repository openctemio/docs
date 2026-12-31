---
title: Shared sensors
parent: Sensors
nav_order: 5.5
---

# Shared sensors
{: .no_toc }

See how it works: [Shared sensors and zones](../how-it-works/sensors/shared-sensors-zones.md), [Feed relay sensors](../how-it-works/sensors/feed-relay.md).

A **shared sensor** belongs to the installation, not to an organization. Whoever
runs the installation operates it (on a self-hosted install, the instance
administrators). It scans for every organization the administrator allows, and
no organization ever sees it as a sensor of its own. An **organization
sensor**, paired under **Discovery > Sensors**, takes only that organization's
work (see [Pairing and enrollment](pairing.md)).

Shared sensors are part of every installation. They are off until a super administrator
turns them on, and an organization can always opt out.

{: .warning }
**Shared scanning is not available yet.** The current release does not enable
it: the platform console shows "Shared sensors are not available in this
release" on **Scanning > Platform scanning**, and no organization's scan goes
to a shared sensor. The fleet, queue, zones and settings described below
appear once a release enables them. The domain-proof policy on that page
already applies to the platform sensors. A **platform sensor** can still be
enrolled today for the platform's own work (see
[Platform sensors for the platform's own work](#platform-sensors-for-the-platforms-own-work)).


1. TOC
{:toc}

---

## What a shared sensor does and does not do

- It scans **public targets**. Internal addresses, asset groups and targets in
  an organization's scan zone run on the organization's own sensors, unless the
  administrator turned on **Shared sensors may scan internal zones** and
  assigned the organization an [instance scan zone](#instance-scan-zones).
- It never scans bug-bounty program targets.
- Every job runs in a private working directory with every tool sandboxed and
  network-confined; nothing writable is shared between jobs. The sensor
  refuses to start in shared mode (`SENSOR_SHARED_MODE=1`) when the tool
  sandbox, network confinement or a local policy is missing, and runs only jobs
  the platform signed for this sensor (the platform needs its job signer, `SIGNER_SOCKET`, and the sensor pins
  its keys at enrollment; see [TLS and pinning](security.md#tls-and-pinning)). trivy tasks are refused in shared
  mode. 
- It uses signed public content only, never an organization's own content
  pack, tool settings or credentials: it reads only the platform's `stable`
  content packs, one copy for every organization, and an organization's pack
  is never delivered to it.
- It protects a target host across organizations: a shared job starts only
  while fewer than two shared jobs of any organizations hold one of its hosts
  (one for intrusive work). A waiting organization sees only that its job
  waits for its hosts, never who else scans them.
- Jobs are offered in rounds of five per organization, the organization with
  the fewest jobs in flight first, so one organization's deep queue does not
  hold up the others.
- Results are written into the organization of the job it holds. Organizations
  see no sensor name, version or load: a task only says that it runs on shared
  sensors.

## Turn shared sensors on

In the platform admin console open **Scanning > Platform scanning**. Only super
administrators change these settings; each change needs a fresh authenticator
code and a reason, is written to the admin audit log and e-mailed to the other
administrators.

| Setting | Meaning |
|---|---|
| **Turn on shared sensors** | Off by default: no organization sends scans to shared sensors. The switch is refused until the shared job queue is ready. |
| **Organizations without a decision** | **Allow**: every organization may use shared sensors unless you deny it. **Deny**: only organizations you allow. You must choose one to turn the switch on; unset means refuse. |
| **Require a verified domain before platform sensors scan a target** | Off by default; an installation started with `MANAGED_SERVICE=true` (a hosted multi-tenant service) defaults to on until a value is saved here, and a saved value always wins. On: shared sensors scan only targets under a domain the organization verified, and intrusive checks need a verified domain on any sensor. See [Scope](../scanning/scope.md#proof-of-control). |
| **Shared sensors may scan internal zones** | Off by default. On: an internal target may go to a shared sensor, but only inside an instance scan zone assigned to that organization. Keep it off on a public multi-tenant service. |
| **Egress addresses** | The public addresses (or ranges) shared sensors scan from, per region or for all regions. Organizations that may use shared sensors see them on their **Sensors** page so they can allowlist the scanners. Private, loopback, link-local, metadata and carrier-grade NAT ranges are refused. |
| **Shared sensor anomaly alerts** | Per organization and UTC day: distinct domains, failed jobs and deny-list hits. When a count reaches its threshold, every administrator is e-mailed once and an audit entry is written. `0` turns a signal off. Only counts are kept, never targets. |

A super administrator can also allow or deny one organization with
`PUT /api/v1/admin/tenants/{tenantId}/shared-sensors` (same step-up and audit).
A deny wins over the default.

## Enroll a shared sensor

A shared sensor enrolls with a **single-use instance enrollment token** instead
of an approval in an organization. For a **feed relay sensor** do not use this
token: add it from the platform server instead ([Option 4](../operations/vulnerability-feed-setup.md#option-4-relay-through-a-sensor)),
which also gives it the job-signing key and designates it when it enrolls.

1. In the platform console open **Sensors and scanning > Platform sensors** (needs the
   `platform.sensors.read` permission), use the enrollment card, give
   the sensor a name (optional) and a lifetime (5 to 60 minutes) and choose
   **Issue token**. Confirm with a reason and your authenticator code.
2. Copy the token (`octe_` followed by 49 letters or digits). It is shown once
   and works for one sensor.
3. Start the sensor in shared mode with the token, within its lifetime:

   <!-- docs-check: hand-written sensor command: shared sensor started with an enrollment token from the platform console, not rendered by the console's Add sensor -->
   ```bash
   docker run -d --name openctem-shared-sensor --restart unless-stopped \
     --read-only --tmpfs /tmp --cap-drop ALL \
     --security-opt no-new-privileges:true \
     --security-opt seccomp="$PWD/openctem-sensor-seccomp.json" \
     -e XDG_CONFIG_HOME=/tmp/.config -e XDG_CACHE_HOME=/tmp/.cache \
     -e SENSOR_API_URL=https://openctem.example.com \
     -e SENSOR_SHARED_MODE=1 \
     -e SENSOR_INSTANCE_ENROLLMENT_TOKEN=octe_... \
     -v ./sensor-policy.yaml:/etc/openctem/sensor-policy.yaml:ro \
     -v openctem-shared-sensor-data:/var/lib/openctem \
     ghcr.io/openctemio/sensor:<version>
   ```

   `<version>` is the sensor release, for example {{ site.data.versions.sensor }}.

   The sensor makes its own key, enrolls without a further approval and logs
   `Enrolled: shared sensor ...`. It has no organization and the
   least-privilege grant. The token is spent, never printed and ignored once
   the sensor is enrolled. The sensor's `state/` directory holds its only
   credential: back it up like a pairing identity
   ([Where the identity lives](pairing.md#where-the-identity-lives)).

The local policy file is mandatory in shared mode; start from the example in
the sensor repository (public targets only by default) and see
[Sensor-local policy](network.md#sensor-local-policy).

## Platform sensors for the platform's own work

The **Platform sensors** page (**Sensors and scanning > Platform sensors** in the platform
console) holds the enrollment card, the list of platform sensors with **Pause**
and **Retire**, and the instance scan zones. It does not depend on the shared
scanning switch, so an administrator can enroll a platform sensor for work the
platform itself needs, such as [relaying the platform's signed feeds](../operations/feed-relay-guide.md) or passive
discovery.

**Certificate Transparency lookups.** A platform sensor with a pinned
job-signing key also answers the platform's Certificate Transparency lookups
by default (`lookup.ct@1`, needs a sensor release with CT lookups): for one
organization's root domain at a time, it asks crt.sh, then Cert Spotter,
which certificates name it, and sends back the certificate records. The
platform makes no CT request itself and turns CT monitoring on only while such
a sensor is connected. Each lookup is signed for that organization and that
sensor; an organization's sensor is never asked. The platform keeps only names
under the domain it asked about. `SENSOR_CT_LOOKUP=0` turns it off;
`SENSOR_CT_CRTSH_URL`, `SENSOR_CT_CERTSPOTTER_URL` and
`SENSOR_CT_CERTSPOTTER_KEY` set the sources (see the
[settings reference](settings.md#SENSOR_CT_LOOKUP)). crt.sh publishes no terms
of use and Cert Spotter's unauthenticated tier is for personal use: the
operator of the platform sensor answers for the sources' terms, and a
service run for other organizations gives its sensors a Cert Spotter key.

**DNS posture lookups.** From v0.45.0 a platform sensor with a pinned job-signing
key also offers to answer the platform's DNS questions (`check.dns_posture@1`). No
released platform asks for them yet: the platform ignores the offer, and
everything else works. When one does, a job covers one organization's registered
domain and names under it, signed for that organization and that sensor; an
organization's sensor is never asked. The sensor asks its resolver about those
names and the names their records lead to, such as an alias target or a name
server, and sends back the raw answers. When a delegation does not resolve, it
also asks the zone's public name servers, never one with a private or reserved
address. A job ends after 80 seconds even when a zone is slow.

The lookups need outbound port 53 (UDP and TCP) to the sensor's resolver, and to
public name servers for the delegation check. At its start the sensor asks its
resolver one question about the DNS root, to see whether it validates DNSSEC.
`SENSOR_DNS_RESOLVER` sets the resolvers (default: those of the host). Use one
that validates DNSSEC: without it a broken DNSSEC chain cannot be told.
`SENSOR_DNS_POSTURE=0` turns the lookups off. See the
[settings reference](settings.md#SENSOR_DNS_POSTURE).

**Feed relay.** A platform sensor with a pinned job-signing key relays the
platform's signed feeds (the vulnerability feed with its KEV and EPSS data, and
the release feed of the version check) by default, so a platform with no
outbound access still receives them. The sensor downloads only the files the
platform names, from the official feed origins and the extra origins in
`SENSOR_FEED_RELAY_ORIGINS`, through its SSRF-guarded client, and sends them
back. The platform verifies every file with each feed's own pinned key, so a
relay can delay a feed but never change it. `SENSOR_FEED_RELAY=0` turns the
role off on a sensor; `1` requires it and is a usage error on a sensor that
cannot relay; any sensor that is not a shared sensor with a pinned key never
relays. An administrator designates one to three relays and switches the
delivery mode in the console: see [Feeds](../operations/feeds.md).

### The bundled sensor of the Compose install

The Compose stack has an optional overlay that runs one shared sensor next to
the platform. `setup.sh` writes a token into `.env` and copies
`sensor/sensor-policy.example.yaml` to `sensor/sensor-policy.yaml`:

```bash
docker compose -f docker-compose.yml -f docker-compose.sensor.yml up -d
docker compose -f docker-compose.yml -f docker-compose.sensor.yml logs sensor
# "Enrolled: shared sensor ..."
```

With `install.sh` you need neither command: `--sensor` adds the overlay (on by
default for a DNS name) and records it in `COMPOSE_FILE` in `.env`, so plain
`docker compose` commands include it.

A one-shot `sensor-enrollment` service registers the token (valid one hour,
single use, audited) with `bootstrap-admin sensor-token -from-env
SENSOR_INSTANCE_ENROLLMENT_TOKEN` before the sensor starts. If the token
expired before the sensor enrolled, put a new value in `.env` (`octe_` and 49
letters or digits) and run the same `up` again. The sensor runs read-only with
all capabilities dropped under the sensor release's own seccomp profile
(`sensor/seccomp.json`); the host must allow unprivileged user namespaces. On a
host that cannot confine its tools the sensor refuses to start and says why.

**Upgrade note.** The overlay runs the sensor release the platform pins as the
current one (the platform's release data, shown in the install snippets),
not an old default. On the next `docker compose up -d` the bundled sensor
moves to it unless `SENSOR_VERSION` is set in `.env`. Its identity and outbox
stay on the `sensor-data` volume and it does not pair again. An instance that
cannot reach the release feed installs the same pinned releases.

An existing sensor paired as an organization sensor stays an organization
sensor: a sensor's scope is fixed when it is created. To replace it, retire it
under **Sensors**, stop it and start the overlay with a fresh data volume.

Even when enrolled, a shared sensor takes no organization's jobs until shared
sensors are turned on and the organization is allowed.

## Operate the fleet

From v0.36.1 the platform no longer offers protocol v3 to a shared sensor.
Before, a shared sensor without `SENSOR_TRANSPORT=v2` could show online and
fetch no job and no lookup. Nothing needs to change on the sensor. Its
heartbeat also reports waiting shared work, so an idle sensor fetches it soon
instead of at its 5-minute safety poll.

**Scanning > Platform scanning > Shared sensors** lists the shared fleet, the queue and who uses it:

- **Sensors**: status (*Active*, *Paused*, *Retired*), health, version, tools and
  current jobs per sensor. **Pause** stops a sensor taking new jobs (the jobs
  it holds run to the end) and **Resume** undoes it. **Retire** revokes the
  sensor's key at once; it cannot be resumed, enroll a new sensor instead.
  These actions need a super administrator with a fresh authenticator code.
- **Queue per tool**: jobs waiting and running per tool.
- **Use per organization**: counts only (queued, running, done and failed in
  the last 24 hours).
- **Jobs**: organization, tool, state and time. **Targets and logs** opens a
  job's details only for a super or operations administrator with a reason;
  the view is audited and rate-limited. Results and findings are never shown.

API: `GET /api/v1/admin/shared-sensors` (fleet), `/queue`, `/jobs`,
`POST /api/v1/admin/shared-sensors/{sensor_id}/disable`, `/enable`, `/revoke`
and `POST /api/v1/admin/shared-sensors/enrollment-tokens`.

## Instance scan zones

An **instance scan zone** is a set of private ranges that shared sensors may
scan for the organizations you assign the zone to, while **Shared sensors may
scan internal zones** is on. In **Scanning > Platform scanning > Instance scan
zones** choose **Add zone** and enter:

- **Name** and **Description**;
- **Ranges**: one CIDR or address per line, inside `10.0.0.0/8`,
  `172.16.0.0/12`, `192.168.0.0/16` or `fc00::/7`;
- **Shared sensor IDs** that serve the zone (only shared sensors can);
- **Organization IDs** the zone is assigned to. Empty assigns it to no one.

Overlapping ranges of different organizations stay apart: an organization uses
only the zones assigned to it. Each change is recorded by the job signer, a
zone's ranges reach a sensor only inside its signed job, and the sensor
refuses anything outside them.

## What an organization sees

- **Discovery > Sensors** has a **Shared sensors** card when the organization
  may use them: availability (*Available*, *Busy, jobs wait*, *Unavailable,
  jobs wait*), regions, tool names, the organization's own job counts, the
  egress addresses and whether every target needs a verified domain. A job
  that waits for a free slot fails after the queue limit shown there.
- A scan's **Sensor** setting offers **Auto** (organization sensors first, then
  shared sensors), **Organization sensors** and **Shared sensors**.
- The organization owner can switch on **Never use shared sensors** in
  **Organization settings > Scanning > Sensor job safety**: the organization's scans then run only
  on its own sensors.
- Per-organization limits (`platform_scans_per_day`,
  `platform_scans_concurrent`) cap the shared scans an organization starts per
  UTC day and runs at once; installs have no limit unless the administrator
  sets one.

See also [Why is a task waiting?](../scanning/why-waiting.md).
