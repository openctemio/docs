---
title: Tenable.sc connector
parent: Sensors
nav_order: 6.8
---

# Tenable.sc connector
{: .no_toc }

See how it works: [Connector sync](../how-it-works/integrations/connectors.md).

The Tenable.sc connector brings a **Tenable Security Center** (Tenable.sc) you
run inside your network into OpenCTEM. It:

- pulls hosts, open and mitigated vulnerabilities and plugin metadata;
- launches the scans you schedule in OpenCTEM, follows them, pulls their
  results and deletes the scan definition it created;
- sends everything to OpenCTEM as findings and assets, with how each target
  ended (assessed, did not reply, not finished).

It is its own image, `ghcr.io/openctemio/connector-tenable`
([openctemio/connector-tenable](https://github.com/openctemio/connector-tenable)):
a sensor that runs nothing but the connector. **The Tenable.sc API keys stay in
that container.** OpenCTEM never receives, stores or forwards them, and needs
no route into your network. The connector runs no scanner, so scanned content
never shares a process with the keys.

1. TOC
{:toc}

## Install

1. Decide how the connector pairs. Started without a code, it prints its own
   code, which you type into **Discovery > Sensors > Add sensor**. To make the
   code first (needed on an installation with several organizations), call
   `POST /api/v1/sensor-pairings/expectations` and set `SENSOR_PAIRING_CODE`
   ([Pairing](pairing.md#start-from-a-code-made-first-automation)). The
   connector settings dialog under **Organization settings > Integrations >
   Vulnerability scanners > Connect Tenable.sc** also shows a run command,
   under **No connector yet? Run it next to Tenable.sc**.
2. Create a least-privilege Tenable.sc user for OpenCTEM (view on the
   repositories you want pulled; for scans, "create scans" with the allowed
   policies shared to it) and save its API keys in two files.
3. Write the connector config, `/etc/openctem/connectors/tenable-sc.yaml`:

   ```yaml
   apiVersion: openctem.io/connector-tenable-sc/v1
   instances:
     - name: sc-prod                     # the only thing OpenCTEM knows
       url: https://sc.example.com        # https only
       ca_file: /etc/openctem/connectors/tenable-ca.pem
       access_key_file: /run/secrets/tenable-sc/access_key
       secret_key_file: /run/secrets/tenable-sc/secret_key
       allow:
         operations: [sync]              # add "scan" to allow scans
         repositories: [5, 7]            # nothing is read without it
         scan_policies: [1000003]        # required for scan
         scan_repositories: [5]          # required for scan
   ```

4. Run the connector on a host that can reach both OpenCTEM and Tenable.sc:

   ```bash
   docker run -d --name connector-tenable --restart unless-stopped \
     --read-only --cap-drop ALL --security-opt no-new-privileges:true \
     -e SENSOR_API_URL=https://openctem.example.com \
     -v connector-tenable-data:/var/lib/openctem \
     -v /etc/openctem/connectors:/etc/openctem/connectors:ro \
     -v /run/secrets/tenable-sc:/run/secrets/tenable-sc:ro \
     ghcr.io/openctemio/connector-tenable:{{ site.data.versions.connector_tenable }}
   ```

5. Approve the pairing in OpenCTEM (check the code and the fingerprint in
   `docker logs connector-tenable`) and choose the **Scanner connector**
   profile under **What it may do** (tool `tenable_sc`). A new sensor is at trust level **New**:
   it receives syncs only. Trust it before you launch scans.
6. **Organization settings > Integrations > Vulnerability scanners > Connect Tenable.sc**:
   pick the connector's sensor and type the instance name (`sc-prod`).

The image is distroless and runs as a non-root user under the default seccomp
profile, with a read-only root filesystem and no capabilities; it listens on
no port. Keep `/var/lib/openctem` on a volume: it holds the identity and the
outbox of results not yet delivered.

{: #scope-confirmation }
**Members who see only part of the assets** (from v0.36.3). When such a member creates a
Tenable.sc connector, or changes its address, credentials or filters, the names and addresses it
syncs are not added to the scope until someone with access to all assets confirms the connector once,
on its card. Syncs, assets and findings go on as before, and what was synced meanwhile is added after
the confirmation. Connectors that existed before the upgrade go on as before.

## Where the connector runs

{: .note }
> "This platform" is available from OpenCTEM v0.33.2. It exists only on installations with a single organization: an installation with several organizations connects Tenable.sc through a sensor (a connector of its own). The installer runs the platform's connector as its own container, and the Ansible kit and the Helm chart do the same.

When you connect Tenable.sc (**Organization settings > Integrations > Vulnerability scanners > Connect Tenable.sc**), the dialog asks where the connector runs. There are two choices.

- **My own connector.** A sensor you run next to Tenable.sc. The steps under [Install](#install).
- **This platform.** No connector to install: the platform runs the connector for you, next to itself. You type the Tenable.sc address and the API keys in the dialog and nothing else is installed.

| | This platform | My own connector |
|---|---|---|
| Installations | One organization only | Any |
| What to install | Nothing (the installer did) | The connector image next to Tenable.sc, paired as a sensor |
| Where the API keys live | In the platform, encrypted and write-only; sent sealed to the connector for each job | In the connector's own config file, never in the platform |
| Network path to Tenable.sc | From the platform's host | From wherever you run the connector (any network segment) |
| Key rotation (recycle, purge) | Refused, because it needs an administrator key | Allowed with the keys the connector holds |

Pick **This platform** when your installation has one organization and the platform's host can reach Tenable.sc: it is the shortest path. Pick **My own connector** when Tenable.sc sits in a network the platform cannot reach, when the keys must never leave your network, when you need key rotation, or when the installation has more than one organization.

### Using "This platform"

Fill in:

- **Tenable.sc address**: `https://sc.example.com`. Only https is accepted.
- **Access key** and **Secret key**: stored encrypted and write-only (the console never shows them again). They are sent only to the platform's own connector, for each job.
- **Repositories**: required. Nothing is read without them.
- Under **More options**: **CA certificate** (for an address signed by your own authority), **Allow scans** with the scan policies, scan repositories and scan zones the platform may use.

The option can be shown disabled. The dialog gives the reason:

- **Not installed**: this installation does not run the platform's connector.
- **Not connected yet**: the connector has not connected. An administrator runs the installer again.
- **Offline**: the connector is not answering. Check that its container is running.
- **More than one organization**: see below.

### Installations with more than one organization

These installations use a connector of their own for each organization. A connector run by the installation would hold the keys of one organization next to the jobs of another, and one organization's Tenable.sc address could aim the installation's network at another's systems. A connector the organization runs avoids both. The console does not offer "This platform" there, and the API refuses it.

### What the platform's connector can reach

It can reach the platform, and, outbound, whatever the platform's host can reach. That is where Tenable.sc must be.

It cannot reach the database, the cache, the API, the job signer or the console containers. It refuses the installation's own address ranges even if they are routed, and loopback, link-local and cloud metadata addresses always.

### For administrators

| Installer | Default | Notes |
|---|---|---|
| [Docker Compose](../install/docker-compose.md) | On when the platform has a host name; its own container, `docker-compose.tenable-connector.yml` | `./install.sh --no-tenable-connector` leaves it out. The single-use enrollment token is `TENABLE_CONNECTOR_ENROLLMENT_TOKEN` in `.env`. `TENABLE_CONNECTOR_DENY_EXTRA` adds address ranges it must refuse, for example the host's own. |
| [Ansible](../install/ansible.md) | On | `openctem_tenable_connector_enabled: false` leaves it out. It goes out through the platform's public URL, like the kit's relay sensor. |
| [Helm](../install/kubernetes.md) | Off | Set `tenableConnector.enabled=true`. |

If the organization is created after the install, run the installer, the playbook or `helm upgrade` again: it registers the token and restarts the connector.

## What the platform can ask, and what you decide

| | OpenCTEM decides | You decide in the config |
|---|---|---|
| Sync | when (schedule, Sync now), incremental or full, minimum severity, a subset of repositories | which repositories may be read at all |
| Scans | targets (after the scope gate), policy, repository, zone, maximum duration | whether scans are allowed, which policies, repositories and zones, the most targets and the longest scan |
| Licence rotation | batch size and timing | whether the rotation repository may be recycled (`recycle`, off by default) |

From v0.36.1 a sync also reads the scan definitions, asset lists, repositories
and scan zones that the connector may see, when the connector supports it.
`GET /api/v1/integrations/{id}/scope-objects` lists them (`integrations:read`).
It authorizes no scan and changes no scope entry. What the API key cannot read
is named per kind, and a read that did not arrive completely changes nothing.

The platform never sends a URL, a header or a free-form filter, and can only
narrow what you allowed. The full configuration reference, TLS pinning, limits
and the licence guard are in the connector's
[documentation](https://github.com/openctemio/connector-tenable/blob/main/docs/tenable-sc.md).

## Verify the image

```bash
cosign verify ghcr.io/openctemio/connector-tenable:{{ site.data.versions.connector_tenable }} \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity-regexp '^https://github\.com/openctemio/connector-tenable/\.github/workflows/images\.yml@refs/tags/v'
```

## Upgrading

Upgrade the platform first, then the connector. Every current platform needs
connector v0.2.0 or later: an older one shows "version unsupported" in the
console and its results are refused.

**With platform v0.35.0, update the connector to v0.4.0 or later.** From that
platform release a Tenable.sc finding closes only on a **host check**: proof that the
same machine was scanned, the login worked and the vulnerability was not found
([Connectors](../how-it-works/integrations/connectors.md#security)). Connector v0.4.0 is
the first to report host checks. With an older one, syncs and scans keep working, but
no Tenable.sc finding closes by itself. No configuration changes.

## Moving from the sensor

Sensor releases up to v0.23.0 carried the connector. Sensor v0.23.1 and later no
longer run it: a sensor still started with `-tenable-sc-config`,
`SENSOR_TENABLE_SC_CONFIG`, a `TENABLE_SC_*` variable or
`/etc/openctem/connectors/tenable-sc.yaml` starts without it and prints a
notice. Run the connector image with the same config file and key files, pair
it, and point the Tenable.sc integration at its sensor.
