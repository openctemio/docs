---
title: Sensors
parent: Air-gapped and private registry
nav_order: 11
---

# Sensors in restricted networks
{: .no_toc }

Sensors run inside your networks and run the scans. They are released
separately, by `openctemio/sensor`, and signed by that repository's workflows.

1. TOC
{:toc}

---

## Take a sensor release in

Mirror sensor images and archives through the same paths as the platform
([P0](path-nexus-proxy.md), [A2](path-ci-mirror.md), [A3](path-offline.md)).
Only the **identity** changes: the signatures name the sensor repository's
workflow, not the platform's.

| Artifact | Identity to verify |
|---|---|
| Sensor images | `https://github.com/openctemio/sensor/.github/workflows/docker-publish.yml@refs/tags/vX.Y.Z` |
| Sensor archives (GoReleaser) | `checksums.txt` with `checksums.txt.sigstore.json`, identity `https://github.com/openctemio/sensor/.github/workflows/release.yml@refs/tags/vX.Y.Z` |

Issuer for both: `https://token.actions.githubusercontent.com`.

The platform's `mirror-images.sh` pins the platform repository's identity, so it
does not verify sensor images. Verify sensor images with `cosign verify` and the
sensor identity above, and copy them with `oras cp -r` so the signatures travel
with them. The sensor's image variants and binaries are described on the
[Sensors](../sensors/index.md) pages, and the existing
[air-gapped guide](../install/air-gapped.md#sensors) lists the variants to copy.

For Helm, set `sensor.image.digest` and mirror the sensor image under the same
registry prefix ([Install targets](install-targets.md#kubernetes-with-helm)).

## Pairing and trust

- A sensor pairs with the **internal** platform URL. It does not need the
  internet to do so. See [Pairing](../sensors/pairing.md).
- It verifies signed jobs against the signer's public key, which it gets from
  the platform. See [Security](../sensors/security.md).
- It needs to reach the **scan targets**, not the internet, once its scanner
  content comes from a local mirror.

## Scanner content without internet access

Scanners need content: nuclei templates, the Trivy database, SAST rules. The
sensor reads them from a local mirror or directory. The settings are on
[Network](../sensors/network.md#scanner-content-without-internet-access) and in
[Content and intelligence feeds](feeds.md).

The `asn` and `rdap` lookups download public data sets: the IPtoASN routing dataset and the IANA
RDAP bootstrap files. From sensor v0.41.0 point them at an https mirror on the sensor host with
[`SENSOR_ASN_DATASET_URL`](../sensors/settings.md#SENSOR_ASN_DATASET_URL) and
[`SENSOR_RDAP_BOOTSTRAP_URL`](../sensors/settings.md#SENSOR_RDAP_BOOTSTRAP_URL), and set
[`SENSOR_ASN_RDAP_FALLBACK=off`](../sensors/settings.md#SENSOR_ASN_RDAP_FALLBACK) so the `asn`
lookup never asks the regional registries directly. The platform cannot set these. The sensor's
config check `lookup.asn_dataset` reports the dataset's age and last refresh.

## Network needs

- To the platform: HTTPS on port 443, the address the sensor was paired with.
  gRPC is optional and uses the same port through the gateway
  ([Transport](../sensors/transport.md)).
- To the targets: whatever you scan.
- To the registry: only for pulling the sensor image.
- Not needed: the internet, once the sensor image and the scanner content are
  local.

Details: [Sensor network requirements](../sensors/network.md).

## A sensor that relays the feeds

If the platform may not reach the internet, one to three platform (shared) sensors can fetch the
signed vulnerability feed, KEV, EPSS and the release feed for it (feed relay mode in the platform
console; [Feeds](../operations/feeds.md)). A relay sensor needs HTTPS to the feed origins
(the `openctemio/vulnfeed-bundles` and release feed GitHub release URLs, or your own mirror of them
listed in the signer's allowed origins) and nothing else; it uploads the files to the platform,
which verifies them. This is the one case in which a sensor needs outbound internet access to
something other than its scan targets. It stays off for a sensor with `SENSOR_FEED_RELAY=0`.

## Updates

Sensors do not update themselves. Take each sensor release in through the same
intake as the platform, then roll it out the way you roll out the platform:

1. Read the [upgrade notes](../sensors/operate.md#before-you-upgrade) of the
   release. Some need a newer platform first (sensor v0.41.1 and later need
   platform v0.22.0 or later).
2. Copy the image with its signatures and check them against the sensor
   identity:

   ```bash
   NEW={{ site.data.versions.sensor }}
   oras cp -r ghcr.io/openctemio/sensor:$NEW registry.example.com/openctemio/sensor:$NEW
   cosign verify registry.example.com/openctemio/sensor:$NEW \
     --certificate-oidc-issuer https://token.actions.githubusercontent.com \
     --certificate-identity "https://github.com/openctemio/sensor/.github/workflows/docker-publish.yml@refs/tags/$NEW"
   ```

   For a binary sensor, bring in the archive with `checksums.txt` and
   `checksums.txt.sigstore.json` and verify them as in
   [Download a release](../sensors/deploy-binary.md#download-a-release).
3. Write the release's seccomp profile from the image itself, with no
   internet access:
   `docker run --rm registry.example.com/openctemio/sensor:$NEW seccomp-profile > openctem-sensor-seccomp.json`.
4. Upgrade one sensor the way it runs ([Upgrade](../sensors/operate.md#upgrade)),
   with your registry's address. With Helm, set `sensor.image.tag` and
   `sensor.image.digest` of the new release.
5. Check it ([Check the upgrade](../sensors/operate.md#check-the-upgrade)), then
   the rest. An air-gapped platform does not know newer releases than the one it
   shipped with, so the sensor's **Version** check may say "Newer releases may
   exist: the platform has no current release information"; the version itself is
   still shown.

Roll back by starting the previous tag on the same volume
([Roll back](../sensors/operate.md#roll-back)).

## Related

[Sensors](../sensors/index.md), [Content and intelligence feeds](feeds.md),
[Troubleshooting](troubleshooting.md)
