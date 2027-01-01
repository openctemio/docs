---
title: Sensors
nav_order: 5
has_children: true
permalink: /sensors/
---

# Sensors
{: .no_toc }

A **sensor** runs in your network, connects out to the platform, and runs the
scans that touch your systems. The platform never connects to a sensor and
never sends packets to your targets itself. A sensor needs outbound HTTPS to
the platform and no inbound port.

The sensor is [`openctemio/sensor`](https://github.com/openctemio/sensor)
(image `ghcr.io/openctemio/sensor`, binary `openctemio-sensor`). How it works
inside is described in [How sensors work](how-it-works.md).

## Which one do I need?

| You want to | Use | Runs where | Start here |
|---|---|---|---|
| Scan hosts, web applications and networks the platform cannot reach (ports, HTTP, nuclei templates, subdomains) | **Sensor** (`openctemio/sensor`) | A host or cluster inside the network to scan | [Quickstart](#quickstart-a-working-sensor-in-five-minutes) |
| Check your internet-facing names and addresses from outside, with the results brought in and nothing internal leaving | **Edge sensor** (the sensor in edge mode) and a sensor inside your network as the relay | A host on the internet | [External scanning](external-scanning/index.md) |
| Bring in the inventory of systems you run (VMware vCenter, Active Directory, Google Cloud DNS, Splunk, PRTG) | **Asset collector** (`ghcr.io/openctemio/asset-collector`, private image) | A host that can reach those systems | [Asset collector](asset-collector.md) |
| Bring in a Tenable Security Center you run (its findings, and scans launched from OpenCTEM) | **Tenable.sc connector** (`openctemio/connector-tenable`) | A host or cluster that can reach your Tenable.sc | [Tenable.sc connector](connector-tenable.md) |
| Scan code and dependencies in a pipeline | **CI integration** (no sensor) | GitHub Actions or GitLab CI | [CI integration](../scanning/ci-integration.md) |
| Match your software inventory against known vulnerabilities | **Vulnerability feed** (`openctemio/vulnfeed-bundles`) | Nothing to install: the platform imports signed bundles | [Vulnerability and program feeds](../operations/feeds.md) |
| Follow public bug-bounty and disclosure programs | **Program feed** (`openctemio/programfeed`) | Nothing to install: the platform imports signed bundles | [Vulnerability and program feeds](../operations/feeds.md) |


1. TOC
{:toc}

---

## Quickstart: a working sensor in five minutes

This quick start is written for platform {{ site.data.versions.platform }} with sensor {{ site.data.versions.sensor }}{% if site.data.versions.sensor_requires_platform != "" %} (which needs platform {{ site.data.versions.sensor_requires_platform }} or later){% endif %}. It
installs a hardened, confined sensor, pairs it, checks it and runs a first
scan. The sensor needs no mode or tool flags: it runs as the daemon that takes
the platform's commands and enables every tool in the image that works.

### What you need

- A Linux host with Docker, inside the network you want to scan, that can
  reach the platform on TCP 443, and an account on it that may use Docker.
  Podman and rootless Docker need the written-out form (**Show every step**).
- An account with the **Pair sensors** and **Approve sensors** permissions
  (owners and administrators have both), and the **Widen sensor grants**
  permission to promote the sensor afterwards.

You do not copy a CA file, a key or a code: the console's command carries what
the host needs.

### 1. Run the console's command

1. In the console open **Discovery > Sensors > Add sensor**. **Run this on
   the host** shows one command for a Docker host: copy it and paste it on the
   sensor host.
2. The host prints a code and a fingerprint. Type the code into the dialog and
   approve the sensor ([Pairing](pairing.md#add-a-sensor-one-command-one-approval)).

**Show every step** in the same dialog shows the command written out (it needs
`sudo`: it writes the seccomp profile to `/etc/openctem`), and **Other ways to
install** offers Docker Compose, Kubernetes and a Linux service.

For an internet-facing sensor on a platform with a publicly trusted
certificate, the release's command is the following; your console fills in your
platform's address. The console's command carries no pairing code; the
example carries one (`ABCD-2345`), as a command does for a code made through
the API:

```bash
{% include generated/snippets/sensor/console/internet/docker.sh %}
```

What can differ (each variant is on [Run the sensor](run-the-sensor.md)):

- The console's command does not let the sensor scan private addresses
  (RFC 1918, IPv6 ULA). On a host that scans internal networks its owner runs
  `sudo touch /etc/openctem/allow-private`, or sets
  `SENSOR_ALLOW_PRIVATE_TARGETS=1`
  ([Private addresses](network.md#what-targets-need)).
- `SENSOR_ALLOWED_RANGES` makes the sensor refuse every target outside the
  networks you list. Without it the sensor follows your organization's signed
  scope; a [policy file](network.md#sensor-local-policy) can narrow it
  further.
- A platform that uses its own certificate authority (an install on an IP
  address) gets a command that writes that CA to
  `/etc/openctem/certs/openctem-root-ca.crt` and pins its root
  (`SENSOR_CA_SHA256`), so a sensor never trusts another authority.

What the flags do:

- `--security-opt seccomp=...` lets the sensor give every scan its own
  network namespace, so a scanner reaches only the job's targets
  ([Tool confinement](security.md#tool-confinement)). The command downloads
  the profile from your platform and checks its SHA-256. nuclei scans of a
  host with an excluded path run **only** on a confined sensor.
- `--read-only`, `--tmpfs /tmp`, `--cap-drop ALL` and `no-new-privileges`
  are least privilege. Add `--cap-add NET_RAW` only for naabu SYN scans.
- `/etc/openctem` is mounted read-only for the host owner: a narrowing policy
  file and the kill switch (no job runs while `/etc/openctem/STOP` exists).

{: .warning }
Keep the `openctem-sensor-data` volume. After pairing its `state/` directory
holds the sensor's private key, its only credential. Back it up like a
password and never mount it into a second sensor
([Back up and restore](operate.md#back-up-and-restore)).

**Without a code made first**, as in the console's command, the sensor prints
its own code. The release's command for that case:

```bash
{% include generated/snippets/sensor/host/internet/docker.sh %}
```

On a platform with its own certificate authority, use the console's command:
it carries the CA and pins its root, so nothing is copied between hosts.

### 2. Read the pairing code

The command ends by following the sensor's log until it is paired:

```
Pair this sensor: open https://openctem.example.com/activate?code=K7QM-4ZTD
  Code:        K7QM-4ZTD
  Fingerprint: 821 · melon · basil · bagel    (expires 10:42)
  Key:         SHA256:...
In the console, pick this fingerprint and approve. Waiting for approval...
```

A code is valid for 10 minutes; the sensor starts a new one when it expires.
`docker logs openctem-sensor` shows it again.

### 3. Approve it in the console

1. Type the code under **Enter the code the host shows** in the **Add sensor**
   dialog and choose **Find sensor**. Or open the link the sensor printed (it
   opens **Approve a sensor**).
2. Check the organization the sensor joins and the address the request came
   from. If anything is not what you expect, reject the request.
3. Pick the fingerprint the sensor's log shows among the three offered. A
   wrong pick closes the request and notifies the administrators.
4. Check the name, re-authenticate and choose **Approve into** your
   organization. The dialog ends on **Ready to scan?**, the list of what still
   stops the sensor from scanning, each with its fix.

![The Approve a sensor page: the three fingerprints to choose from, the organization the sensor joins, its host name and where the request came from, and the name of the new sensor]({{ site.baseurl }}/assets/images/sensors/pair-dialog.png)
*Figure: Approving a sensor.*

Details are in [Pairing](pairing.md).

### 4. Check that it works

Within a few seconds the log shows the sensor's identity and, among the
start-up lines:

```
Paired: sensor "sensor-scan01" (...) in organization .... Identity saved in /var/lib/openctem/state/identity.
  Identity: key-bound sensor ... (key SHA256:...)
  Tool network: confined (each task reaches only its targets, through its forwarder)
  Transport: https (platform_without_grpc)
  Preflight: 15 passed, 0 warning(s), 0 failed (the platform shows them under the sensor's Setup & health)
```

Check three things:

| Look for | Good | If not |
|---|---|---|
| `Tool network:` | `confined` | `Warning: tool network not confined`: the seccomp profile is missing or the host blocks user namespaces. See [Tool confinement](security.md#tool-confinement). |
| `Preflight:` | `0 failed` | Open the sensor's **Setup & health** in the console; each problem has its fix ([Setup check reference](troubleshooting.md#setup-check-reference)). |
| `Transport:` | `grpc`, `https` or `v2` | An error after `Transport:`: see [Troubleshooting](troubleshooting.md#transport). |

In the console, **Discovery > Sensors** lists it as `online`. Its detail
sheet shows **Transport:** and, when it is not gRPC, the reason in plain words
(hover it for the reason code):

| `Transport:` line in the log | In the console | Meaning |
|---|---|---|
| `grpc` | gRPC, mutual TLS | Best case: gRPC with mutual TLS, jobs pushed at once. |
| `https (platform_without_grpc)` | HTTPS | Working. The platform offers only HTTPS; see [Choose your setup](#choose-your-setup) to get gRPC. |
| `https (<other reason>)` | HTTPS | Working. Something between the sensor and the platform blocks gRPC; the sensor tries it again later. |
| `v2 (platform_without_v3)` | Protocol v2 | Working. The platform does not serve protocol v3. |
| `Transport: ...` followed by an error | | Not working. Look the reason up in [Troubleshooting](troubleshooting.md#transport). |

All three transports run every scan; gRPC only delivers jobs faster. Platform
admins see which transport the platform offers, and why gRPC is not offered,
on Monitoring > Health ([What the platform offers](transport.md#what-the-platform-offers)).

### 5. Let it run active scans

A new sensor is at trust level **New**: it receives passive work only
(subdomain discovery, DNS resolution, code and image analysis), no port
scans, HTTP probes or templates. Choose **Allow active scanning** under
**Ready to scan?** in the dialog or on the sensor's page. For internal networks,
also **Assign networks** and **Add to scope** there. See
[Ready to scan?](pairing.md#ready-to-scan) and
[Grants and trust](pairing.md#grants-and-trust).

### 6. Run a first scan

1. Put a target in scope: **Scoping > Scope**, add the domain or range (for
   example `app.example.com`). A scope entry allows a full scan; what an
   asset no entry covers gets is under
   [Unclassified assets](../scanning/scope.md#unclassified-assets).
2. **Discovery > Scans > New scan**, target `app.example.com`, workflow
   **Subdomains**, keep **Run immediately** and choose **Start scan**.
3. The run's **Tasks** tab shows the task on your sensor; the sensor's log
   shows `Executing command ...` and `Command ... completed`. Results appear
   on the asset within a minute.

A task that does not start says why on the run: open **Why waiting?** on the
task (another task is scanning its hosts, no sensor has the tool, the sensor
is New, the target is outside its local policy or zone, the task needs a
confined sensor). See [Why is a task waiting?](../scanning/why-waiting.md) and
[Online, but it gets no work](troubleshooting.md#online-but-it-gets-no-work).

Next: [route work to it with scan zones](zones.md), and read
[Before production](#before-production).

## Choose your setup

The sensor picks its transport by itself: gRPC with mutual TLS when the
platform offers it and the network allows it, otherwise HTTPS, otherwise
protocol v2. Every setup below needs **only port 443** on the platform;
nothing is configured on the sensor.

| Platform setup | The sensor ends up on | What you configure | Details |
|---|---|---|---|
| One host with the built-in gateway (Docker Compose), reached by an IP address or one host name | **gRPC** on 443 | Start Compose with the override `docker-compose.sensor-passthrough.yml` | [Transport: gRPC on port 443](transport.md#grpc-on-port-443-docker-compose) |
| The same, plus a dedicated sensor host name (for example `sensors.example.com`) | **gRPC** on 443 | The override in `passthrough` mode, a DNS name and two variables | [Dedicated sensor host name](transport.md#a-dedicated-sensor-host-name) |
| One host with the built-in gateway, without the override; or the all-in-one image | **HTTPS** | Nothing | [TLS and the gateway](../install/tls-and-gateway.md) |
| Web console and API behind your own TLS-terminating proxy (gateway in mode `http`, nginx, HAProxy) | **HTTPS** | Nothing; the proxy must not buffer responses (see the [nginx example](../install/tls-and-gateway.md#http-behind-your-own-tls-proxy)) | [Transport](transport.md#what-the-platform-offers) |
| A TCP (layer 4) load balancer or nginx `stream` / HAProxy `mode tcp` in front of the built-in gateway | **gRPC** on 443, as in the first row | The override; the balancer passes TCP through without terminating TLS | [Transport](transport.md#grpc-on-port-443-docker-compose) |
| A load balancer that only terminates TLS (layer 7) | **HTTPS** | Response buffering off, idle timeout above 30 seconds | [Transport](transport.md#what-the-platform-offers) |
| No gateway: the API is exposed directly and terminates TLS itself (`SERVER_TLS_CERT_FILE`, `SERVER_TLS_KEY_FILE`) | **gRPC** on the API's own port, with no extra port | The two certificate variables on the API | [Transport](transport.md#the-api-terminates-tls-itself) |
| Your own proxy that routes TCP by ALPN (nginx `stream` with `ssl_preread`, HAProxy `mode tcp`) | **gRPC** on 443 | Route the ALPN id `openctem-sensor/3` to the API's `:9443` | [Transport](transport.md#your-own-alpn-routing-proxy) |
| Kubernetes behind an ingress | **HTTPS** | Nothing | [Kubernetes](deploy-kubernetes.md#transport-on-kubernetes) |
| Sensor behind a corporate HTTP proxy | gRPC through `CONNECT` when the proxy allows HTTP/2, otherwise **HTTPS** | `HTTPS_PROXY` or `SENSOR_CONTROL_PROXY` on the sensor | [Proxies](network.md#proxies) |
| Sensor behind a TLS-inspecting proxy | **HTTPS** | `SENSOR_TRANSPORT=https` and the proxy's CA, or exempt the platform host from inspection | [Proxies](network.md#tls-inspecting-proxies) |


## Install

| Method | Use it for |
|---|---|
| [Run the sensor](run-the-sensor.md) | The complete guide: prerequisites, pairing, Docker and Compose, volumes, upgrade, troubleshooting. |
| [Docker and Compose](deploy-docker.md) | Most installs. The image pins every scanner. |
| [Kubernetes](deploy-kubernetes.md) | A sensor in a cluster, paired like a Docker sensor, or the chart's bundled sensor. |
| [Binary](deploy-binary.md) | Hosts without containers; you install the scanners. |
| [Host requirements](host-requirements.md) | The host settings tool network confinement needs (user namespaces), pinning the platform host against DNS outages, and the core infrastructure to keep out of intrusive scans. |

An instance administrator who wants a sensor that scans for every
organization enrolls a [shared sensor](shared-sensors.md) instead.

Then: [Tool settings](tool-settings.md), [Scanner content and content packs](content-delivery.md), [Upgrade, back up and remove](operate.md), [Security notes](security.md)
and [Troubleshooting](troubleshooting.md).

## Before production

- **Run it confined.** Start the container with the sensor's seccomp profile
  and check that the log says `Tool network: confined`
  ([Tool confinement](security.md#tool-confinement)).
- **Back up the data volume** (`/var/lib/openctem`; the `content/` cache can be
  left out, see [Back up and restore](operate.md#back-up-and-restore)). After
  pairing its `state/` directory holds the sensor's private key, the only
  credential the sensor has. Keep the backup encrypted, restore it only to a
  host that replaces the sensor, and never run two sensors from one copy: the
  platform flags the sensor `identity_cloned`. See
  [Where the identity lives](pairing.md#where-the-identity-lives).
- **Back up the platform's CAs.** The `api-data` volume holds the sensor CA
  (`/app/data/sensor-ca`) that signs the gRPC certificates; the `gateway-data`
  volume holds the gateway's CA in TLS mode `internal`. See
  [Platform side](transport.md#platform-side-the-sensor-ca).
- **Consider a local policy.** It is optional: without one the sensor follows
  the platform's signed scope. The network owner can narrow what the sensor
  may scan with a read-only file or `SENSOR_ALLOWED_RANGES`; the platform
  cannot change it, and a policy can only narrow. See
  [Sensor-local policy](network.md#sensor-local-policy).
- **Know how to revoke.** Revoking the sensor or its key takes effect at the
  sensor's next request (open gRPC streams end within seconds), and the
  sensor never falls back to a weaker transport. To replace a lost or stolen
  key, [re-pair](pairing.md#re-pair-a-sensor).
- **Pin the image version** and verify its signature
  ([Verify the image](deploy-docker.md#1-pick-an-image)).
