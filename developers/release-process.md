---
title: Release process
parent: Developers
nav_order: 7
---

# Release process

How a version of OpenCTEM is cut and published. The policy for operators (what a version number
means, how long a release is supported, how to upgrade) is in
[Versioning and releases](../operations/versioning.md). The design is [RFC-037](https://github.com/openctemio/openctem/blob/develop/server/docs/rfcs/RFC-037-versioning-and-release-train.md).

## The rules

1. **One tag releases the platform.** The version is the `vX.Y.Z` tag on `main` of `openctem`;
   the API, the web console and every image share it.
2. **A release train leaves every other Monday.** Security and critical fixes ship at once as
   patch releases (hotfixes).
3. **The version is proposed from Conventional Commits** since the last tag and confirmed by a
   maintainer pressing Run. Before 1.0.0, a breaking change or a `feat` bumps the minor version and
   anything else the patch.
4. **Nothing is tagged by hand.** The workflows build the release branch, tag it and publish.
5. **No version is hardcoded.** The platform version comes from the tag: a release branch gets
   `server/deploy/VERSION` (it never reaches `develop`), `./setup.sh` writes `OPENCTEM_VERSION` from
   it, and the API reports the version it was built with. Other defaults (latest sensor and SDK
   versions, the CI runner) live in `versions.yaml` and are copied to their consumers by
   `.github/scripts/release/sync-versions.sh`; CI fails when they disagree.

## Running a release

| Step | Workflow | What happens |
|---|---|---|
| 1 | **Release Reminder** (Mondays of train weeks) | opens or updates the issue "Release train vX.Y.Z" with the proposed version, the `develop` commit the train would take and a changelog preview |
| 2 | **Release Train** (manual, `dry_run` first) | picks the newest `develop` commit whose required checks are green (or a given `sha`), builds `release/vX.Y.Z`, and opens the pull request into `main`, queued for the merge queue |
| 3 | merge queue | merges the release pull request |
| 4 | **Release Publish** | checks that `main`'s tree equals the release branch, tags `vX.Y.Z`, starts Docker Publish and Release, and opens follow-up pull requests |
| 5 | follow-ups | `main` is merged back into `develop` by a pull request with a real merge, so the tag becomes reachable from `develop` and a fix made for the release lands there (the version file never does; there is no version-bump pull request; a conflict opens an issue instead); `helm-charts` gets the new `appVersion` and chart version |

```bash
# plan only: the run summary shows the version, the commit and the changelog
gh workflow run release-train.yml --ref develop -f dry_run=true
# cut it
gh workflow run release-train.yml --ref develop -f dry_run=false
```

**Hotfix:** merge the fix into `develop`, then run Release Train with `mode: hotfix` and
`cherry_picks: <develop SHAs>` (a pull request's merge commit works too: it is picked by its
first-parent diff). The release is the last tag's patch + 1, built from that tag plus the
cherry-picks, and its version checks run with that tag's own scripts.

Before it cuts a train, Release Train runs a preflight (high or critical alerts, fixable image
advisories on `develop`, a bad migration number). Blockers stop the run unless you set
`allow_blockers`.

Release images are built without a shared registry cache: every layer comes from the tag's
sources and the digest-pinned base images, so a release build takes longer than a pull request
build.

Release notes are generated from the commits, with `@mentions` escaped and e-mail addresses
removed. When a release needs an upgrade note, it is written in these docs
([Upgrading](../operations/upgrade.md)).

## What a tag publishes

**Docker Publish** builds every image natively on each architecture (linux/amd64 and
linux/arm64), smoke-tests it there (image architecture, ELF machine type, the binary runs), and
only then pushes it and merges the architectures into one manifest list per tag.

| Image | Built from | Contents |
|---|---|---|
| `ghcr.io/openctemio/{{ site.data.versions.server_image }}` | `server/Dockerfile` (target `production`) | API server, port 8080, non-root |
| `ghcr.io/openctemio/openctem-web` | `web/Dockerfile` | the tenant web app, port 3000 |
| `ghcr.io/openctemio/openctem-console` | `web/Dockerfile` (target `console`) | the platform console app (its own site), port 3000 |
| `ghcr.io/openctemio/openctem-gateway` | `server/deploy/gateway/Dockerfile` | the Caddy gateway with the layer-4 module that routes sensor mTLS on port 443 |
| `ghcr.io/openctemio/openctem` | `deploy/allinone/` | all-in-one: API, web and the Caddy gateway (PostgreSQL and Redis external) |
| `ghcr.io/openctemio/migrations` | `server/Dockerfile.migrations` | one-shot migration runner (`openctem-migrate`) |
| `ghcr.io/openctemio/seed` | `server/Dockerfile.seed` | seeding utility |

Tags: `vX.Y.Z` and `latest`. A `vX.Y.Z-staging` tag (or a manual run with
`environment: staging`) publishes `vX.Y.Z-staging` and `staging-latest` instead. During a
transition window the pre-monorepo names `ghcr.io/openctemio/api` and `ghcr.io/openctemio/ui`
receive identical copies of `{{ site.data.versions.server_image }}` and `openctem-web`.

**Supply chain:**

- Every image is signed with [cosign](https://github.com/sigstore/cosign) keyless signing (Sigstore,
  GitHub OIDC identity of the `docker-publish.yml` workflow on a `v` tag).
- Every image gets an SPDX JSON SBOM (generated with syft), attached to the image digest as a
  signed attestation (`cosign attest --type spdxjson`, same identity as the signature) and to the
  GitHub Release as `sbom-<image>-<version>.spdx.json`.
- Every GitHub Action in the workflows is pinned to a full commit SHA; workflow tokens are
  read-only unless a job needs more.

Verify an image and its SBOM before you deploy it:

```bash
cosign verify ghcr.io/openctemio/openctem:vX.Y.Z \
  --certificate-identity-regexp '^https://github.com/openctemio/openctem/.github/workflows/docker-publish.yml@refs/tags/v' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
cosign verify-attestation --type spdxjson ghcr.io/openctemio/openctem:vX.Y.Z \
  --certificate-identity-regexp '^https://github.com/openctemio/openctem/.github/workflows/docker-publish.yml@refs/tags/v' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

**Release** creates the GitHub Release for the tag. Its notes start with a header: the image pull
lines, the `cosign verify` and `gh attestation verify` commands for the release's tag, how to
install from the archives, and the upgrade steps (back up the database and the `api-data` volume,
set `OPENCTEM_VERSION`, run `docker compose pull && docker compose up -d`, where the one-shot
`migrate` service applies the migrations before the API starts); the generated notes follow. GitHub
API calls in the release scripts are retried with backoff, and the publish step is safe to rerun.

The release also carries, for installs without containers and for private registries
(**Release archives**, built reproducibly from the tag's sources):

- `openctem-server-<version>-linux-<arch>.tar.gz` (API server, job signer, `openctem-migrate` with
  the migration files, systemd units), `openctem-gateway-...`, `openctem-web-...` and
  `openctem-console-...` for linux amd64 and arm64;
- `bootstrap-admin-<version>-<os>-<arch>.tar.gz` (`.zip` on Windows) for linux, macOS and Windows;
- `openctem-image-kit-<version>.tar.gz`, which builds the images from those archives;
- `docs-snippets-<version>.tar.gz` (from v0.32.0): the commands the public documentation includes
  (every command of the console's **Add sensor** dialog, the one-command install of the Compose
  bundle, the help of `install.sh`, `setup.sh`, `bootstrap-admin` and the sensor, and the web
  console's English strings), rendered by the code that renders them in the product, so the docs
  keep no hand-written copies;
- `first-day-<version>.json` (from v0.32.0): the timings of the first-day test below;
- one SPDX SBOM per archive, and `checksums-sha256.txt` with its Sigstore bundle
  `checksums-sha256.txt.sigstore.json`. Build provenance is attested too
  (`gh attestation verify <archive> --owner openctemio`).

From v0.32.0 the documented first day is a release gate. A CI job runs the
[quickstart](../quickstart.md) on two throwaway hosts: the one-command install from the release's
docs snippets, the first administrator, organization and owner, a scope entry, a sensor paired
with the console's **Add sensor** command (approved with the fingerprint pick and an authenticator
code, then trusted), and a Web scan of a test page. It checks that the install takes under 5
minutes, the sensor is online in under 3 minutes, the run completes (or ends partial with only
expected reasons) and finds at least one asset. On a release tag the GitHub Release is not
created when the first day fails. It also runs nightly on `develop` and, report-only, on pull
requests that change the Compose bundle, the sensor templates or the snippet renderer.

After every release, and every six hours, the **Release Feed** workflow publishes
`openctem-releases.json`, a keyless-signed list of releases (platform, and the latest sensor and
SDK releases) as an asset of the latest release. Instances read it for the version check and verify
the signature offline. A sensor or SDK release reaches the feed without a platform release.

## Other repositories

`sensor`, `sdk-go`, `ctis`, `contract`, `ci` and `helm-charts` have their own version streams and tags on their
`main` branch:

- **sdk-go** follows the same rule (version proposed from Conventional Commits, changelog
  fragments in `changelog.d/`, a Release Prepare workflow that opens `release/vX.Y.Z` into `main`).
  Its public packages carry a stability tier (Stable, Beta, Frozen, Internal-bound, Deprecated) and
  CI refuses incompatible changes to Stable packages without a `breaking-change` label and an
  upgrade note.
- **ctis** versions its Go module with the specification: module `github.com/openctemio/ctis/v2`
  at `v2.MINOR.x` implements CTIS `2.MINOR`; a minor release only adds optional members. The format
  adapters (`v2/interop/<format>`) and the `ctis` command (`v2/cmd/ctis`) are separate modules with
  their own tags. The 1.x line stays on the `release/v1` branch.
- **contract** (`github.com/openctemio/contract`) holds the capability taxonomy, tool settings and
  transfer bundles, with its own semver. It does not depend on `ctis`.
- **helm-charts** is bumped by the platform release (Release Publish opens the pull request) and
  published with chart-releaser.
