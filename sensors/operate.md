---
title: Upgrade, back up and remove
parent: Sensors
nav_order: 7.7
---

# Upgrade, back up and remove a sensor
{: .no_toc }

See how it works: [Sensor upgrade](../how-it-works/sensors/upgrade.md), [Pause, remove and delete a sensor](../how-it-works/sensors/revoke.md).

Everything a sensor keeps is on one volume at `/var/lib/openctem`: its
identity (`state/`), the results the platform has not accepted yet
(`outbox/`) and a scanner cache (`content/`). Upgrades, rollbacks and moves
keep that volume; nothing else on the host matters.

1. TOC
{:toc}

---

## Before you upgrade

The current sensor release is **{{ site.data.versions.sensor }}**
([release notes](https://github.com/openctemio/sensor/releases/tag/{{ site.data.versions.sensor }})).

1. Read the [sensor release notes](https://github.com/openctemio/sensor/blob/main/CHANGELOG.md)
   from your version to the new one. Look for **Upgrade notes** entries, and
   read the two tables below.
2. Check the platform version. Some sensor releases need a newer platform
   (the tables below say which, and
   [Versioning and releases](../operations/versioning.md#current-releases-and-compatibility)
   lists the oldest platform each current release works with). Upgrade the
   platform first when a note says so.
3. Check the console: **Discovery > Sensors** shows each sensor's version in
   the **Version** column, tagged **Latest**, **Update available** or
   **Unsupported** (see [How the console judges a sensor's version](#how-the-console-judges-a-sensors-version)).
4. Upgrade one sensor first, check it ([Check the upgrade](#check-the-upgrade)),
   then the rest.

Notes that stop a sensor if missed:

| From | To | What to change first |
|---|---|---|
| any | v0.44.1 or later | Scanners no longer take configuration, ignore or secret-rule files from the scanned repository, and some settings no longer reach them. `TRIVY_SERVER`, `TRIVY_TOKEN`, `TRIVY_CONFIG` and `TRIVY_OUTPUT` have no effect; only the first login in `TRIVY_USERNAME` and `TRIVY_PASSWORD` is used (for more registries use a docker login for each). Projects with parents in a private Maven repository need [`SENSOR_MAVEN_SETTINGS`](settings.md#SENSOR_MAVEN_SETTINGS). Give configuration files and cache directories of a scanner as absolute paths. semgrep and opengrep refuse a baseline commit in their extra arguments. slither, checkov, bandit, gosec and snyk have no ready-made command line any more: set `binary` and `args`. |
| a sensor with `SENSOR_REQUIRE_SIGNED_JOBS=false` | v0.43.2 or later | With a job-signing key or root set (`SENSOR_JOB_SIGNING_KEYS`, `SENSOR_JOB_SIGNING_ROOT` or their `_FILE` forms) the sensor refuses to start. Remove the `false`: a configured key or root always requires signed jobs. |
| before v0.41.1 | v0.41.1 or later | **Upgrade the platform to v0.22.0 or later first.** With `ports.allow` set in the local policy, a port scan that names no ports is refused (rule `ports.allow`); platform v0.22.0 is the first to fill a port scan's ports from that list. A sensor that bound its own key (started with `SENSOR_API_KEY`, `SENSOR_KEY_BIND=auto`, the default) pins the platform's job signer at its first start over https, logs `Job signer pinned on first use`, and from then on refuses every unsigned command with `job_signature`. With an `http://` `SENSOR_API_URL` nothing is pinned and jobs that need secrets (proxy pool logins, authenticated scans) are refused with `secrets_unverified`: use an https URL or set `SENSOR_JOB_SIGNING_ROOT`. Redirects are refused: set `SENSOR_API_URL` to the platform's final address. If jobs are later refused with `job_signature` after the platform moved to a new signer, set `SENSOR_JOB_SIGNING_ROOT` to the job-signing root shown in the console. |
| before v0.40.0 | v0.40.0 or later | The example Compose files and `deploy/multi` set `SENSOR_SANDBOX=required`: on a host that cannot run the sandbox the sensor refuses every tool that contacts its targets ([Host requirements](host-requirements.md)). Write the seccomp profile again: it now allows `chroot` (the browser tool needs it). |
| before v0.38.0 | v0.38.0 or later | Task credentials (tool source keys, proxy pool logins) reach only a sensor that signs its requests: pair a sensor that uses a bearer key again. subfinder no longer reads keys kept in the home directory of the sensor's user. `http.allow_insecure_tls: false`, `http.user_agent`, `http.headers` and `rate.max_rps` of the local policy also apply to the built-in tools: check their values. |
| before v0.36.0 | any current | Such a sensor is below the support floor and its results are refused. Install a current release on the same volume. Every setting is `SENSOR_`-prefixed: with an old name set the sensor exits with code 2 and names the new one (`API_URL (rename it to SENSOR_API_URL)`). The daemon takes platform commands by default: set `sensor.enable_commands: false` in the config file of a scheduled-only sensor. The default image has no shell. The Tenable.sc connector is an [image of its own](connector-tenable.md). |

Notes that change what a sensor does:

| To | What to know |
|---|---|
| v0.46.0 | `openctemio-sensor health` says how the sensor on this host is doing, and most images use it as their Docker health check: a container whose key was revoked or that cannot reach the platform now shows `unhealthy` ([Is this sensor healthy?](#is-this-sensor-healthy)). Results list the checks that got no answer or could not be sent, so that a platform v0.38.3 or later keeps those findings open. Some raw HTTP checks of nuclei that never left a confined sensor are sent now: scan again after the update to run them. The one-line install command works on Docker 29. |
| v0.45.0 | The file `/etc/openctem/allow-private` on the host lets the sensor scan private networks without a restart ([Private addresses](network.md#what-targets-need)). `SENSOR_TRANSPORT=grpc` or `https` on a shared sensor is an error at start. New: the [`SENSOR_JOIN`](settings.md#SENSOR_JOIN) value of the console's install command. |
| v0.44.1 | A trivy or betterleaks run that ends with exit code 1 is a failed scan; before, a scan without its vulnerability database could end as "nothing found". A secret scan of the git history also reads files marked as binary and what a merge commit adds. |
| v0.44.0 | Results say what each job sent, which the platform shows as the [Run log](../scanning/scans-and-runs.md#run-log-what-a-run-sent) and uses for **Was this us?**. The sensor also keeps a request log on its own disk for 30 days, at most 1 GiB, encrypted; nothing in it leaves the sensor. [`SENSOR_REQUEST_LOG`](settings.md#SENSOR_REQUEST_LOG)`=off` turns it off. |
| v0.43.1 | A connection a proxy failed to set up is tried once more, and a pool that is briefly out is waited for ([Proxies for scans](proxies.md)). |
| v0.43.0 | Adds **edge mode** and the `-outbox` image. Without `SENSOR_EDGE_MAILBOXES` nothing changes ([External scanning](external-scanning/index.md)). |
| v0.42.1 | Semgrep, opengrep and trivy findings carry the flagged lines and five lines around them, read from the checked-out code (credentials masked, secret findings never read). |
| v0.42.0 | Every scan works each target host under a per-host budget, **Standard** by default: 20 requests per second and 8 in flight per host. Scans of many sites on one host take longer. To run faster on hosts you own, set `SENSOR_PACING_LEVEL=fast` ([How hard a scan works one host](tool-settings.md#how-hard-a-scan-works-one-host)). A target that answers only 429 or 503 is paused and reported as a coverage gap `throttled`; a connection the budget had no slot for is the gap `slots_full`. New image `-relay` for a feed relay sensor with no tools ([Pick an image](deploy-docker.md#1-pick-an-image)). |
| v0.41.1 | `ports.allow` is also checked when a tool connects. A large volume no longer stops claiming work while plenty of disk is free (the high watermark needs less than 15 % and less than 16 GiB free). |
| v0.41.0 | A shared sensor with a pinned job signer answers the platform's Certificate Transparency lookups ([Shared sensors](shared-sensors.md)). `SENSOR_ASN_DATASET_URL` and `SENSOR_RDAP_BOOTSTRAP_URL` point the lookups at an https mirror. |
| v0.40.0 | The `-browser` image adds web screenshots, only in the full task sandbox. `deploy/multi/sensors.sh` verifies each image with cosign and runs it by digest; a kit from before this release runs `upgrade --self-update` first. |
| v0.39.0 | Out-of-band callbacks use only the operator's own interaction server: set `SENSOR_OOB_SERVER`. Without one, scans run without callbacks and the result says why. |
| v0.38.4 | A tool that contacts its targets is refused with `unconfined_sandbox` on a host without the tool sandbox (every macOS or Windows sensor); passive lookups still run. `SENSOR_SANDBOX=off` says that every tool may run unconfined. A local policy without `allow_interactsh` follows the platform's job. |
| v0.38.3 | Adds path discovery (`webguess`). katana never requests a logout, delete or reset link, and its deep preset no longer fills forms. |
| v0.38.2 | Deny paths with a `*` segment, escaped paths and lenient spellings of a path hold in the web scope. nuclei never runs the templates that only collect personal data (`email-extractor`, `secrets-patterns-pii`, `rdap-whois`, `credit-card-number-detect`). |
| v0.37.0 | nuclei with no `severity` setting runs every severity, info included, and honours a step's exclusions. |

## How the console judges a sensor's version

A sensor is judged by what it reports (the protocol it speaks, the SDK it was
built with, its product and version), against ranges the platform owns. A newer
sensor release usually needs no platform upgrade; when one does, its upgrade notes
above say so, and the compatibility table in
[Versioning and releases](../operations/versioning.md#current-releases-and-compatibility)
names the oldest platform each current component release works with.

| Check | Comes from | What you see |
|---|---|---|
| Product version, first-party sensors (`openctemio-*`: the scanning sensor, the Tenable.sc connector) | The newest release comes from the platform's signed release feed, checked daily; the minimum comes with the platform release | **latest**, **update available** or **unsupported** (older than the minimum: upgrade it) |
| Product version, a sensor your organization builds | The latest and minimum release you record under [Settings › Tools and sensors › Sensor releases](../user-guide/10-settings-and-integrations.md#sensor-releases) | The same verdicts, for your organization only; nothing recorded means no version verdict |
| SDK (sensors built with sdk-go) | The newest SDK release from the feed, a minimum and security advisories from the platform | An older SDK shows as outdated; one below the minimum, or with a published advisory, marks the sensor degraded (rebuild it with a newer SDK) |
| Protocol | The API versions the platform serves | A protocol the platform no longer serves cannot connect at all |

When the installation has no current release information (an air-gapped
instance, or the feed could not be read), the newest version the platform knows
is the one it was released with, and the sensor's check says so: "Newer releases
may exist". The install commands on the Sensors page follow the same newest
release.

## Upgrade

Every path below keeps the sensor's data volume (or `/var/lib/openctem`), so
the sensor keeps its identity and its queued results and does not pair again.
`docker stop` and `systemctl stop` let running scans drain (`--stop-timeout`,
`TimeoutStopSec`); results still queued stay in the outbox and are sent by
the new release. The seccomp profile belongs to a release: use the one of the
release you run (it has not changed since v0.40.0).

The commands use the current release, {{ site.data.versions.sensor }}. To go
to another release, put its tag in `NEW`.

### docker run

1. Pull the new image and verify its signature (cosign v3):

   ```bash
   NEW={{ site.data.versions.sensor }}
   docker pull ghcr.io/openctemio/sensor:$NEW
   cosign verify ghcr.io/openctemio/sensor:$NEW \
     --certificate-oidc-issuer https://token.actions.githubusercontent.com \
     --certificate-identity "https://github.com/openctemio/sensor/.github/workflows/docker-publish.yml@refs/tags/$NEW"
   ```

   A profile image (`-passive`, `-full`, `-browser`, `-relay`, a per-tool
   image) is `ghcr.io/openctemio/sensor:$NEW-<profile>`; keep the profile you
   run.
2. Download the release's seccomp profile:

   ```bash
   curl -fsSLo openctem-sensor-seccomp.json \
     https://raw.githubusercontent.com/openctemio/sensor/$NEW/docker/seccomp/sensor.json
   ```

3. Stop and remove the old container (the volume stays):

   ```bash
   docker stop openctem-sensor && docker rm openctem-sensor
   ```

4. Run the same `docker run` command as before, with the new tag and the
   same `-v openctem-sensor-data:/var/lib/openctem`.
5. [Check the upgrade](#check-the-upgrade).

### Docker Compose

1. Pull and verify the image as in step 1 above, and download the release's
   seccomp profile next to `compose.yaml`.
2. Change `image:` to `ghcr.io/openctemio/sensor:{{ site.data.versions.sensor }}`.
3. Run `docker compose up -d`. Compose recreates the container with the same
   volume.
4. [Check the upgrade](#check-the-upgrade).

### Several sensors with deploy/multi

From the kit directory ([Several sensors on one host](run-the-sensor.md#several-sensors-on-one-host)):

```bash
./sensors.sh upgrade --self-update {{ site.data.versions.sensor }}
./sensors.sh status
```

`upgrade` verifies the image signature, pulls it, sets `SENSOR_VERSION` and
recreates every sensor; `--self-update` first replaces the kit's own files
with the release's after a signed-checksum check. A kit from before sensor
v0.40.0 must use `--self-update`.

### The bundled sensor of the Compose install

The overlay runs the sensor release the platform release pins (the default of
`SENSOR_VERSION` in `docker-compose.sensor.yml`). To run a newer sensor release
before the next platform release, set it in the install directory's `.env` and
recreate the sensor:

```bash
echo 'SENSOR_VERSION={{ site.data.versions.sensor }}' >> .env    # or edit the existing line
docker compose up -d
```

The installer records the overlays it uses in `COMPOSE_FILE` in `.env`, so a plain
`docker compose up -d` keeps all of them. A command with its own `-f` list drops
every overlay you leave out of it, so do not use one unless you list them all.

The platform sets support floors for sensors. A sensor below
{{ site.data.versions.min_sensor }} shows "version unsupported" in the console, and a
sensor built with an sdk-go release below {{ site.data.versions.min_sdk_go }} shows
`sdk_unsupported`. Both stay connected but are degraded (see
[Versioning](../operations/versioning.md)).

Remove the line again to go back to the release the platform pins. See
[The bundled sensor of the Compose install](shared-sensors.md#the-bundled-sensor-of-the-compose-install).

### Kubernetes

The `openctem` chart (Option A in [Deploy on Kubernetes](deploy-kubernetes.md))
pins a sensor release in `sensor.image.tag`. Set the tag you want:

```bash
helm upgrade openctem openctem/openctem -n openctem --reuse-values \
  --set sensor.image.tag={{ site.data.versions.sensor }}
kubectl -n openctem rollout status deploy/openctem-openctem-sensor
```

With `sensor.image.digest` set, set the digest of the new release too (or
empty it), or the old image keeps running.

Plain manifests (Option B): install the new release's seccomp profile on
every node that may run the pod, then change `image:` and
`localhostProfile`, and apply:

```bash
# on each node, as root
curl -fsSLo /var/lib/kubelet/seccomp/openctem/sensor-{{ site.data.versions.sensor }}.json \
  https://raw.githubusercontent.com/openctemio/sensor/{{ site.data.versions.sensor }}/docker/seccomp/sensor.json
```

The `Recreate` strategy stops the old pod before the new one starts, so the
identity and the outbox move over on the same volume.

### Binary

1. Download the new archive, `checksums.txt` and its signature, and verify
   them as in [Download a release](deploy-binary.md#download-a-release).
2. Install it over the old file and restart the service:

   ```bash
   sudo install -m 0755 openctemio-sensor /usr/local/bin/
   openctemio-sensor -version
   sudo systemctl restart openctem-sensor
   ```

3. Update the scanners you installed on the host yourself if the release
   notes ask for a newer one (`openctemio-sensor -check-tools`).

### Air-gapped

Take the release in through your intake (mirror the image with its
signatures, verify it against the sensor identity), then follow the path
above with your registry's address. See
[Sensors in restricted networks](../airgap/sensors.md#updates).

### Check the upgrade

```bash
docker logs openctem-sensor 2>&1 | grep -E 'Identity:|Tool network:|Transport:|Preflight:'
```

(binary: `journalctl -u openctem-sensor | grep -E ...`; Kubernetes:
`kubectl logs deploy/<name> | grep -E ...`)

- The same identity (`Identity:` with the old id, no new pairing code). A
  pairing code instead means the container did not get the old volume: stop
  it and start it again with the volume.
- `Tool network: confined` and `Preflight: ... 0 failed`.
- In **Discovery > Sensors**, within a minute: the sensor is online, its
  **Version** column shows the new release tagged **Latest**, and its sheet
  shows a recent **Last heartbeat**.
- A sensor that bound its own key and upgraded to v0.41.1 or later logs
  `Job signer pinned on first use` once.

The sensor's **Technical** tab shows what the sensor registered (build,
resources, concurrency, its tools with what they consume and produce) and the
history of earlier manifests. Items the platform did not accept are listed under
**The platform ignored N items**, each with its reason: not in the tool catalog,
not a known capability, not a valid name, not a valid tool contract, not part of
the manifest format, or over the limit. When every ignored item is one the
platform does not know yet, the tab says **This sensor is newer than the
platform; these items will be used after the platform is updated**: upgrade the
platform. Otherwise it says some items are invalid, and a sensor update will not
change that.

## Roll back

Start the previous tag on the same volume, the same way as an upgrade
(`NEW=<previous tag>`; with deploy/multi, `./sensors.sh upgrade <previous tag>`;
with Helm, the previous `sensor.image.tag`). The sensor keeps its identity
and does not pair again. Results it queued stay in the outbox and are sent
by the older release. Do not go below {{ site.data.versions.min_sensor }}, the
oldest release the platform supports.

Use the seccomp profile of the release you roll back to.

## Back up and restore

The volume holds the sensor's private key, its only credential. Back it up
encrypted, restore it only to replace this sensor, and never run two sensors
from one copy: the platform flags both `identity_cloned`.

Back up (the `content/` cache can be left out; it is downloaded again):

```bash
docker run --rm -v openctem-sensor-data:/data:ro -v "$PWD":/backup alpine \
  tar -C /data --exclude=./content -czf /backup/openctem-sensor-data.tgz .
```

Restore to a new volume, with the old sensor stopped:

```bash
docker volume create openctem-sensor-data-restored
docker run --rm -v openctem-sensor-data-restored:/data -v "$PWD":/backup:ro alpine \
  tar -C /data -xzpf /backup/openctem-sensor-data.tgz
```

Then start the sensor with `-v openctem-sensor-data-restored:/var/lib/openctem`.
`-p` keeps the owner and the `0600`/`0700` modes; the sensor refuses an
identity readable by others and prints the `chmod`/`chown` that fixes it.
The log shows `Identity: key-bound sensor ...` with the same id, and no
pairing code.

A binary sensor: back up `/var/lib/openctem` the same way with the service
stopped. Kubernetes: snapshot the PVC (`<release>-openctem-sensor-data` for
the chart).

## Rotate the sensor's key

A paired sensor has no secret to rotate on a schedule: its private key never
leaves the volume. Replace it when it may have leaked (a lost backup, a
compromised host):

<!-- docs-check: hand-written sensor command: one-shot pair -repair on the stopped sensor's volume -->
```bash
docker stop openctem-sensor
docker run --rm -it \
  -e SENSOR_API_URL=https://openctem.example.com \
  -v openctem-sensor-data:/var/lib/openctem \
  ghcr.io/openctemio/sensor:{{ site.data.versions.sensor }} pair -repair
docker start openctem-sensor
```

Add the same CA settings as the daemon (`SENSOR_CA_CERT_FILE` and its mount).
An administrator approves the request like a new pairing. The sensor keeps
its id and history, the old key is revoked at once, and the sensor returns
to trust level **New**: promote it again. Set `SENSOR_NAME`, or retype the
name when you approve, or the sensor takes the name it proposes (by default
its host name). See [Re-pair a sensor](pairing.md#re-pair-a-sensor).

A key-based sensor (`SENSOR_API_KEY`) rotates its own key before it expires
when its state is on a volume; **Rotate key** in the sensor's **⋯** menu replaces it
at once.

After a change of the **platform's** CA, the sensor refuses the new
certificate (`platform certificate does not match the pin stored at
pairing`): re-pair it, or set `SENSOR_CA_FINGERPRINT` to the new CA.

## Review held results

A report that a sensor sends without a job can wait for a person before it
changes anything. **Discovery > Sensors > Held results** (needs
`sensors:write`) lists these reports, newest first, with the number still
waiting.

![The Held results tab: a report waiting for a decision, with its sensor, tool, contents and time]({{ site.baseurl }}/assets/images/sensors/held-results.png)
*Figure: Sensors, Held results.*

1. Open a report to see its sensor, why it was held and the assets and findings
   in it.
2. **Accept** applies it. It may change the assets it names and reopen findings;
   it never closes one.
3. **Discard** deletes its data. This cannot be undone.

Which reports are held is set in **Settings > Scanning > Sensor job
safety**, section **Sensor results**
([Sensor job safety](../user-guide/10-settings-and-integrations.md#sensor-job-safety)).
A reviewed report is deleted 30 days after the decision; a waiting one stays. Both
decisions are in the audit log.

## Remove a sensor

1. In the console, open the sensor and choose **Remove** in its **⋯** menu. Its key stops working
   at its next request. Its findings and history stay.
2. On the host, remove the container (or the Deployment, or the service) and
   the volume:

   ```bash
   docker rm -f openctem-sensor
   docker volume rm openctem-sensor-data
   ```

   Kubernetes: delete the Deployment and the PVC (chart: `sensor.enabled=false`
   removes both; back the PVC up first if you may need the identity). Binary:
   `sudo systemctl disable --now openctem-sensor`, then remove
   `/var/lib/openctem`, the unit file and `/etc/openctem`.
3. Delete the backups of its volume: they hold a revoked key, but a key is
   still a credential.

To take a sensor out of service for a while without losing it, use
**Pause** (in the sensor's **⋯** menu; **Resume** undoes it). The jobs it holds finish and their results are accepted, and
it takes no new job. An end time resumes it by itself.

## Is this sensor healthy?

`docker ps` shows a sensor as `healthy` or `unhealthy`. For the reason, ask the
running container:

```bash
docker exec openctem-sensor openctemio-sensor health
```

The command reads the report the sensor writes on its own disk. It contacts
nothing and opens no port.

| It says | Exit code | What to do |
|---|---|---|
| `starting`, `waiting for approval`, `working` | 0 | Nothing. A sensor paused in the console is `working` too |
| `platform not reached since ...` | 0 for 5 minutes, and while a job runs; then 1 | Check the network and the platform. A restart does not help |
| `refused by the platform (...) since ...` | 1 | The key was revoked or the enrollment token refused; the log says which. A restart does not help |
| `no report for ...: the sensor hangs or has stopped` | 1 | Restart the sensor |
| `cannot tell: ...` | 1 | No report yet, or another state directory (`-state-dir`) |

The default, `-full`, `-browser`, `-passive` and `-relay` images run it as their
health check; the per-tool images have none. Docker does not restart an
unhealthy container by itself. A tool that does, such as Docker Swarm, needs
`health --live`, which fails only for a sensor that stopped reporting; so does a
[Kubernetes liveness probe](deploy-kubernetes.md#liveness-probe).
`--no-healthcheck` turns the check off.

## Commands that read the volume

The default image has no shell. Run its commands on the stopped sensor's
volume:

<!-- docs-check: hand-written sensor command: one-shot commands on the stopped sensor's volume -->
```bash
docker run --rm -v openctem-sensor-data:/var/lib/openctem \
  ghcr.io/openctemio/sensor:{{ site.data.versions.sensor }} -outbox-status          # results waiting, dead letters
docker run --rm -v openctem-sensor-data:/var/lib/openctem \
  ghcr.io/openctemio/sensor:{{ site.data.versions.sensor }} -outbox-requeue-dead    # after fixing the cause
docker run --rm -v openctem-sensor-data:/var/lib/openctem \
  ghcr.io/openctemio/sensor:{{ site.data.versions.sensor }} -content-status         # scanner content versions
```

The outbox refuses a second process: with the sensor running, these commands
stop with `another sensor process uses this outbox directory`.
