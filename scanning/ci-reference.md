---
title: Reference
parent: CI/CD integration
grand_parent: Scanning
nav_order: 8
---

# CI/CD reference
{: .no_toc }

1. TOC
{:toc}

## Versions to pin

The current release of `openctemio/ci` is **{{ site.data.versions.ci }}**. Pin
it, or the commit it points to:

| Use | Reference |
|---|---|
| GitHub reusable workflow | `openctemio/ci/.github/workflows/scan.yml@{{ site.data.versions.ci }}` |
| GitHub action | `openctemio/ci@{{ site.data.versions.ci }}` |
| GitLab template | `https://raw.githubusercontent.com/openctemio/ci/{{ site.data.versions.ci }}/gitlab/templates/all.yml` |
| Image (all tools) | `ghcr.io/openctemio/ci:{{ site.data.versions.ci }}`, or its digest |

The platform accepts {{ site.data.versions.min_ci }} and later by default (`CI_RUNNER_MIN_VERSION`). An
older runner is refused with `403 RUNNER_OUTDATED`, and the message names the
exact line to change: the `uses:` line on GitHub, the `include` URL on GitLab,
or the image tag elsewhere. Older runners read scanner configuration and ignore
files from the scanned tree, which could hide findings. The console's
snippets pin the release the platform was built with.


Never pin a branch such as `@main`. `edge` images follow the main branch and
change without notice. The workflow and the action run the images of the
release tag they are pinned to. When you pin a commit instead, set
`image-tag` to the same release, or they run `edge`.

### Upgrade from an older release
{: #upgrade-from-v040-to-v050 }

openctemio/ci v0.5.0 and later add the code of SAST and IaC results to what the job
sends ([Code shown with findings](#code-shown-with-findings)). Nothing else in
the pipeline changes: change the release in the one line that pins it.

{: .note }
Use v0.7.1 with OpenCTEM v0.29.0 and later: it is the release to pin. v0.5.1
fixed the `code-snippets` input of the action and the reusable workflow, which
v0.5.0 never handed to the scanner. v0.6.0 also changes what a build does when
OpenCTEM cannot be reached: a scan job that is its own gate and the `gate` job
now pass with a loud warning that the results were not uploaded, instead of
failing the pipeline. Set `OPENCTEM_ON_UPLOAD_ERROR: fail` (flag
`--on-upload-error fail`) on a branch that must never pass unjudged; errors
that are not an outage (a refused token, a rejected request, an untrusted
certificate) still fail the job. The digest of every v0.7.1 image is in
`images.lock` of that release.

{: .note }
Check these when you move to v0.7.1: `TRIVY_SERVER` and `TRIVY_TOKEN` have no
effect. Of several comma-separated logins in `TRIVY_USERNAME` and
`TRIVY_PASSWORD` only the first is used, so use a `docker login` for each
registry. A Maven project whose parent is in a private repository needs a
`settings.xml` named in `OPENCTEM_MAVEN_SETTINGS`. Private Terraform modules
that need a git login are not downloaded. The job log names every `TRIVY_*`,
`SEMGREP_*` or `BETTERLEAKS_*` variable that a scanner does not get.

{: .warning }
Upgrade the platform first. Every v0.5.x release needs OpenCTEM v0.29.0 or
later, because it sends the lines around each data flow
step, which OpenCTEM v0.28.0 and earlier do not know: they refuse a SAST
upload whose results carry a data flow trace with `400` "Invalid JSON request
body", so the pipeline fails (the `sast` job, or the gate job when the jobs
report into one run). On such a platform keep v0.4.0,
or (GitLab and other CI systems) set `OPENCTEM_CODE_SNIPPETS: "false"`, which
sends no code at all. OpenCTEM v0.29.0 and later accept v0.5.x.

GitHub, reusable workflow (`.github/workflows/openctem.yml`):

```yaml
# before
    uses: openctemio/ci/.github/workflows/scan.yml@v0.4.0
# after
    uses: openctemio/ci/.github/workflows/scan.yml@v0.7.1
```

GitHub, action:

```yaml
# before
      - uses: openctemio/ci@v0.4.0   # docs-check: pinned-version
# after
      - uses: openctemio/ci@v0.7.1   # docs-check: pinned-version
```

GitLab (`.gitlab-ci.yml`; the same for `sast.yml`, `sca.yml`, `secrets.yml`,
`iac.yml` and `container.yml`: change only the release in the path):

```yaml
include:
  # before
  - remote: https://raw.githubusercontent.com/openctemio/ci/v0.4.0/gitlab/templates/all.yml
  # after
  - remote: https://raw.githubusercontent.com/openctemio/ci/v0.7.1/gitlab/templates/all.yml
```

Other CI systems (the image with every tool):

```text
ghcr.io/openctemio/ci:v0.7.1@sha256:fc396b4ed997a78f769537944a71d195ec19cc66861352e09357aeae92dd1a0e  # docs-check: pinned-version
```

A GitLab template you copied into your project is updated by copying the file
of the new release again; its image references then read
`ghcr.io/openctemio/<image>:v0.7.1@sha256:...`. The digest of every v0.7.1
image is in
[`images.lock`](https://github.com/openctemio/ci/blob/v0.7.1/images.lock).
A pipeline that pins a commit instead of the tag also sets `image-tag: v0.7.1`
(GitHub).

To check the upgrade, open the job log: `openctem-ci version` prints the
release, and a SAST or IaC job with results prints a line such as
`[sast] code shown for 12 location(s), 0 could not be read`.

The console's snippets and the release printed on these pages follow the CI
release the platform was built with: platform v0.29.0 and earlier can show
an older release than the one to use here.

A GitHub job that calls the reusable workflow must grant
`security-events: write`, even without `upload-sarif`
([why](ci-troubleshooting.md#other-symptoms)).

## Code shown with findings

From openctemio/ci v0.5.0, the `sast` and `iac` jobs read the code of every
result from the checked-out repository and send it with the result: the
flagged lines and five lines on each side, for the finding, its related
locations and each step of its data flow trace. The finding then shows its
code in OpenCTEM: **Evidence** > **Code context** on the finding, and each
step on the **Data flow** tab ([Data-flow traces](data-flow-traces.md)).

- **opengrep** (the default `ci-opengrep` image) already reports the flagged
  lines; the job keeps them and adds the lines around them.
- **semgrep** (the `ci-semgrep` image) without a login writes
  `requires login` instead of the flagged lines, so its findings reached
  OpenCTEM with no code before v0.5.0. They now show it.
- When the file in the checkout does not hold the code the tool reported at
  those lines, the tool's code is kept without the lines around it, and the
  job log warns.

Turn it off with the variable `OPENCTEM_CODE_SNIPPETS`:

| Value | Effect |
|---|---|
| unset (the default), or any other value | `sast` and `iac` results carry their code |
| `false`, `0`, `off` or `no` | Only the hash of the flagged lines leaves the job, as in v0.4.0 |

The `sca` and `container` jobs never send code, whatever the value. The
`secrets` job sends none either, up to CI runner v0.7.1.

**Lines around a leaked secret.** Platform v0.36.4 can receive up to 5 lines above
and 5 below a leaked secret. Secrets in them are hidden before anything leaves the
machine, and again when the platform receives them. The lines are sent only after
you update the CI runner to a release that reads them (newer than v0.7.1). To keep
them on the machine, set `OPENCTEM_CODE_SNIPPETS` to `false` before that update;
this leaves out the lines of other code findings too. On a sensor the variable is
`SENSOR_CODE_SNIPPETS` (sensors newer than v0.45.0). A random value without a name,
a plain word, or something that reads as a variable may stay visible in those lines.

On GitHub the same switch is the `code-snippets` input of the action and of the
reusable workflow; it sets `OPENCTEM_CODE_SNIPPETS` (from v0.5.1; v0.5.0 did
not pass it on, so on GitHub set it only with v0.5.1 or later). The platform
masks credentials in the code it receives (v0.29.0 and later), whichever tool
sent it, and keeps the hash of the code as the job sent it, so a finding keeps
its identity when a credential in its code is masked.

Where to set it:

- **GitLab**: a CI/CD variable in the project settings, or in
  `.gitlab-ci.yml`:

  ```yaml
  variables:
    OPENCTEM_CODE_SNIPPETS: "false"
  ```

- **Other CI systems** that run the image themselves: an environment variable
  of the step that runs `openctem-ci scan`.
- **GitHub**: set the `code-snippets` input of the action or the reusable
  workflow to `false` (v0.5.1 and later; v0.5.0 had no such input).

Security notes:

- The code leaves the runner only in the upload to OpenCTEM. The SARIF file
  and the GitLab security report never carry code.
- Reading stays inside the repository: no `..` path and no symbolic link
  that leads out of the checkout.
- It is bounded: at most 20 flagged lines (4 KB) and 40 lines of context
  (6 KB), lines up to 1 KB, files up to 16 MB. A binary or minified line
  gives no code.
- Credentials in the code (passwords, tokens, keys) are masked before the
  upload. OpenCTEM masks credentials in
  every quoted code line again on receipt, whatever sent the report.
- A secret finding's code is never read.
- The finding's identity does not change: its key stays the hash of the
  flagged lines before masking, so a finding triaged under v0.4.0 keeps its
  decision after the upgrade.
- Findings stored before keep what they had until their next scan.

## Capabilities

| Capability | Does | Tool | Image |
|---|---|---|---|
| `sast` | Static analysis of the code | opengrep, with the signed OpenCTEM rules pack | `ghcr.io/openctemio/ci-opengrep` |
| `sca` | Vulnerable dependencies | trivy | `ghcr.io/openctemio/ci-trivy` |
| `secrets` | Committed credentials | betterleaks | `ghcr.io/openctemio/ci-betterleaks` |
| `iac` | Infrastructure-as-code misconfigurations | trivy | `ghcr.io/openctemio/ci-trivy` |
| `container` | Vulnerable packages in an image | trivy | `ghcr.io/openctemio/ci-trivy` |

Images are multi-arch, run as a non-root user, and are signed with cosign. The
GitHub workflow and action resolve the tag to a digest and verify the
signature before running it (`verify-signature`, on by default).

## GitHub reusable workflow inputs

| Input | Default | Meaning |
|---|---|---|
| `capabilities` | `sast,sca,secrets` | Comma separated, or `all` |
| `api-url` | | OpenCTEM URL (https) |
| `tenant-id` | | Organization id: turns on reporting with the job's OIDC identity |
| `oidc-audience` | | Only when the trust uses another audience than `openctem:tenant:<id>` |
| `target` | `.` | Directory to scan |
| `image` | | Image to scan (`container`) |
| `fail-on` | | Local threshold when the platform cannot decide |
| `diff` | `auto` | `auto`: on a pull request, sast reports only findings new since the merge base. `off`: full scan |
| `secrets-history` | `change` | `all`: outside a pull request, the secrets scan covers every commit of the history and the secrets job clones it in full (v0.7.0 and later; see [Scheduled scan of the whole history](#scheduled-scan-of-the-whole-history)) |
| `trivy-db-repository` | | Air-gapped runners: an OCI reference of your mirror of trivy's vulnerability database, for example `registry.example.com/aquasec/trivy-db:2`. Sets `TRIVY_DB_REPOSITORY` for the `sca`, `iac` and `container` scans (v0.7.0 and later). Empty keeps trivy's default |
| `code-snippets` | | `false` sends SAST and IaC results without their code ([Code shown with findings](#code-shown-with-findings)) |
| `enforce` | `true` | `false` reports without failing the workflow (a scan error always fails) |
| `upload-sarif` | `false` | Also upload SARIF to GitHub code scanning |
| `image-tag`, `scanner-image`, `verify-signature` | | Advanced: the image tag, one image for every capability, signature check |

On a pull request the workflow checks out the full history for the `sast` and
`secrets` jobs (v0.7.0 and later; before, only `sast` got it, and `secrets`
scanned the checked-out files instead of the pull request's commits). With the
action in your own job, check out with `fetch-depth: 0` for the same result.

The action (`openctemio/ci@{{ site.data.versions.ci }}`) takes the same inputs plus `path`,
`sast-rules` (default: `openctem`, the signed rules pack in the image; or a
path in the repository, or a registry pack fetched on the runner),
`aggregate`, `skip-gate`, `command` (`scan` or `gate`), `status-dir` and
`ca-bundle` (a PEM file of every CA the scan must trust, for self-hosted
runners behind a private CA). `semgrep-config` is a deprecated name for
`sast-rules`. Its outputs are `exit-code`, `sarif-dir` and `status-dir`.

## What a scan does not read

A pull request must not be able to hide its own findings, so `openctem-ci`:

- does not read scanner configuration or ignore files from the scanned tree
  (`trivy.yaml`, `.trivyignore`, `trivy-secret.yaml`, `.gitleaks.toml`,
  `.gitleaksignore`, `.betterleaksignore` and the like). When the repository
  holds such a file, the job log, the report and the gate say that it was not
  used (v0.7.1 and later). A secret scan that needs its own rules sets
  `BETTERLEAKS_CONFIG` or `BETTERLEAKS_CONFIG_TOML`;
- runs SAST with `--disable-nosem` and `--x-ignore-semgrepignore-files`: a
  result under an inline ignore comment (`nosemgrep`, `nosem`, `noopengrep`)
  or a path in `.semgrepignore` is still reported and counted by the gate.

The job sends these comments and patterns as claims. From a default-branch
run of a commit the CI provider signed, each claim becomes a pending
suppression request (90 days) for the security team, when the policy allows
the repository's own file. An approved request then stops the result from
counting. Use an exception in `.openctem.yml` for anything else
([Gate policies](ci-policies.md#a-repositorys-own-file)).

## Tag pipelines

From v0.7.0 a tag can be scanned. On GitLab set `OPENCTEM_SCAN_TAGS: "true"`
(the jobs do not run in tag pipelines otherwise, so existing release
pipelines gain no jobs on an upgrade). On GitHub, list the tags in the
calling workflow's trigger (`on: push: tags: ['v*']`). A tag run:

- scans in full: there is no pull request to compare with, and the secrets
  job scans the checked-out files;
- is accepted by the platform from v0.36.1 (an earlier platform refuses the
  upload);
- keeps its findings on the tag: they show on the run and with the **Only on a feature
  branch** filter, and do not count for the organization. A secret on a tag is
  raised at once;
- does not change the repository's package list;
- is recorded on the tag, not on a branch, and judged against the default
  branch: a finding counts as new when it is not open there (and, with a
  [gate baseline](ci-integration.md#the-gate-baseline), not in the baseline).
  If the default branch was never scanned, every finding counts as new;
- never closes a finding and never records a gate baseline: its report is
  partial coverage;
- needs a trust rule that admits the tag (`refs/tags/v*`, or leave
  **Branches and tags** empty; see
  [Trust rules](ci-integration.md#trust-rules-branches-and-tags)).

## Scheduled scan of the whole history

A secret committed and later removed from the files is still in the
repository's history, and in every clone of it. Pull requests scan only
their own commits and branch runs scan the checked-out files, so an old leak
is never seen. From v0.7.0, a scheduled pipeline can scan every commit:

**GitHub:**

```yaml
on:
  schedule:
    - cron: '17 3 * * 0'   # weekly
  workflow_dispatch:
permissions:
  contents: read
  id-token: write
  security-events: write
jobs:
  history:
    uses: openctemio/ci/.github/workflows/scan.yml@{{ site.data.versions.ci }}
    with:
      capabilities: secrets
      secrets-history: all
      enforce: false        # report; do not mark the schedule red
      api-url: https://openctem.example.com
      tenant-id: <organization id>
```

**GitLab:** add a pipeline schedule on the default branch with the variables
`OPENCTEM_SECRETS_HISTORY: all` and `GIT_DEPTH: 0`.

- The run is a full scan of the default branch, not a diff. A secret found
  only in an old commit is a finding like any other: rotate it, then close
  it. A later scan of the files that no longer sees it marks it as not
  observed; it is never closed for that.
- A shallow clone is scanned with a warning, and only its commits are
  covered. A pull or merge request always scans only its own commits.
- The trust configuration must admit the `schedule` event (leave **Events**
  empty, or add it).
- Raw secret values never leave the job: the results are masked and keyed as
  in every other scan ([Secret findings](ci-integration.md#secret-findings)).

## Trivy database cache

`sca`, `iac` and `container` run trivy, which needs its vulnerability
database (and, for `iac`, its checks bundle). Trivy downloads a newer
database itself when the cached one is due for an update, so a cache never
pins an old database. The cache always lives outside the checkout:
`openctem-ci` refuses a trivy cache directory inside the scanned tree (the
scan fails with exit 2), because a change under review could commit a
database that the scan would then trust.

**GitHub.** The action and the reusable workflow cache it with no setup:

| | |
|---|---|
| Path | `$RUNNER_TEMP/openctem-trivy-cache`, mounted as the image's trivy cache directory |
| Key | `openctem-trivy-<runner OS>-<run id>`, restored from the newest `openctem-trivy-<runner OS>-` entry; GitHub removes the oldest entries when the repository's cache is full |
| Scope | a cache saved by a pull request run is visible only to that pull request, so it cannot change what a default-branch run scans |

**GitLab.** The templates use no `cache:`: GitLab caches only paths inside
the project directory. On a self-hosted runner, mount a volume outside the
builds directory (for example `volumes = ["/cache"]` in the runner's
`config.toml`) and set `TRIVY_CACHE_DIR: /cache/trivy` on the trivy jobs.
There is no key to choose: trivy refreshes the database in place. On shared
runners without a volume the database is downloaded in each job.

**Runners without internet.** Mirror `mirror.gcr.io/aquasec/trivy-db:2` (and
`mirror.gcr.io/aquasec/trivy-java-db:1` for Java) into a registry the runner
reaches and set `TRIVY_DB_REPOSITORY` and `TRIVY_JAVA_DB_REPOSITORY` on the
trivy jobs, or keep a populated cache volume and set
`TRIVY_SKIP_DB_UPDATE: "true"`. On GitHub, v0.7.0 and later take the
database mirror as the `trivy-db-repository` input of the action and the
reusable workflow; an earlier action passes only its own variables into the
scanner container, so on an air-gapped runner run the `ci-trivy` image
directly with those variables. Details and examples:
[GitHub](https://github.com/openctemio/ci/blob/main/docs/github.md#trivy-database-cache),
[GitLab](https://github.com/openctemio/ci/blob/main/docs/gitlab.md#air-gapped-runners),
and [mirroring images and databases](../airgap/path-ci-mirror.md).

## GitLab template variables

| Variable | Meaning |
|---|---|
| `OPENCTEM_API_URL` | OpenCTEM URL (https) |
| `OPENCTEM_TENANT_ID` | Organization id. Unset: scan only |
| `OPENCTEM_FAIL_ON` | Local threshold when the platform cannot decide |
| `OPENCTEM_ID_TOKEN` | Set by the template's `id_tokens` (audience `openctem:tenant:$OPENCTEM_TENANT_ID`). Override it per job only for another audience |
| `OPENCTEM_SCAN_ARGS` | Extra `openctem-ci scan` flags, for example `--target services/api` |
| `OPENCTEM_SCAN_IMAGE` | Image to scan (`container.yml`; the job runs only when it is set) |
| `OPENCTEM_ENFORCE` | `"false"` lets a job without its ID token run as a scan only; by default such a job fails and says how to fix it |
| `OPENCTEM_CODE_SNIPPETS` | `"false"` sends SAST and IaC results without their code (v0.5.0 and later; see [Code shown with findings](#code-shown-with-findings)) |
| `OPENCTEM_SCAN_TAGS` | `"true"` also runs the jobs in tag pipelines (v0.7.0 and later; default `"false"`; see [Tag pipelines](#tag-pipelines)) |
| `OPENCTEM_SECRETS_HISTORY` | `all`: outside a merge request, `openctem-secrets` scans every commit of the history (v0.7.0 and later; set it on a pipeline schedule with `GIT_DEPTH: 0`) |
| `OPENCTEM_DISABLED` | `"true"` turns every job off |
| `OPENCTEM_ON_UPLOAD_ERROR` | `fail` keeps a job failing when OpenCTEM cannot be reached (v0.6.0 and later). Default: the job passes with a warning that its results were not uploaded |
| `OPENCTEM_CAPABILITIES` | The capabilities `openctem-gate` requires (v0.6.0 and later; default `sast,sca,secrets,iac`). A job turned off in the pipeline must be left out here too |

`all.yml` runs `sast`, `sca`, `secrets` and `iac` in parallel, then an
`openctem-gate` job that judges them once. `sast.yml`, `sca.yml`,
`secrets.yml`, `iac.yml` and `container.yml` run one capability each. Each job
writes the GitLab security report of its capability, so findings also appear
in the merge request security widget.

## Other CI systems

Azure Pipelines, Bitbucket Pipelines, CircleCI and Jenkins (with the OpenID
Connect Provider plugin) report the same way: see
[`examples/`](https://github.com/openctemio/ci/tree/{{ site.data.versions.ci }}/examples) and
[docs/other-ci.md](https://github.com/openctemio/ci/blob/{{ site.data.versions.ci }}/docs/other-ci.md).
In the image `ghcr.io/openctemio/ci:{{ site.data.versions.ci }}`:

```bash
openctem-ci scan --capability sast --aggregate   # one per capability, in parallel
openctem-ci gate --expect sast,sca,secrets       # once, after all of them
```

with `OPENCTEM_API_URL` and `OPENCTEM_TENANT_ID` set. A CI system that issues
no OIDC token is not supported: no stored key is accepted while **Require
OIDC for CI** is on (the default for new organizations; an upgraded organization that
kept accepting keys turns it on, see [Require OIDC for CI](ci-integration.md#require-oidc-for-ci)).

## Exit codes

| Code | Meaning |
|---|---|
| `0` | The gate passed |
| `1` | The gate failed |
| `2` | The scan cannot be trusted: a tool, parse, upload or configuration error, or an outage when the gate policy says to [fail on it](ci-policies.md#when-the-platform-cannot-be-reached) (v0.36.1 and later, with a CI runner newer than v0.7.1, not released yet). For `openctem-ci upload`: a file was not stored in full (unless `--on-upload-error warn`; with the option not set, an outage only warns), a file failed the checks (format, size, count), or the run could not be opened |

`openctem-ci upload` exits `0` when every file was stored (and, with
`--gate`, the gate passed) and `1` when `--gate` was asked and the gate
failed ([Upload existing reports](ci-upload.md)).

## Platform API

| Route | Auth | Purpose |
|---|---|---|
| `POST /api/v1/ci/oidc/exchange` | the job's OIDC token | Exchange it for a 15-minute run token |
| `POST /api/v1/ci/runs/{id}/results` | run token | Upload one report: CTIS, SARIF 2.1.0, or a format the platform's importers read ([Ingesting results](../api/ingest.md)). Answers `202` with an `upload_id`; the platform applies the report in the background. `429 INGEST_QUEUE_FULL` and `Retry-After` when the organization's queue is full |
| `GET /api/v1/ci/runs/{id}/results/{report_id}?wait=10` | run token | The upload's outcome: `queued`, `processing`, `applied` (counts and the results already decided, `known`) or `failed` (a fixed `error_code`). `wait` is at most 10 seconds |
| `POST /api/v1/ci/runs/{id}/baseline-diff` | run token | Split a list of fingerprints into new and already open on the repository's default branch (for inline notes on new findings) |
| `POST /api/v1/ci/runs/{id}/evaluate` | run token | Ask for the verdict (the first verdict is final). Waits up to 10 seconds for the run's uploads, then answers `503 INGEST_PENDING` with `Retry-After` while one is still being applied; an upload that could not be applied fails the run (`upload_not_applied`) |
| `/api/v1/ci/trust-configs`, `/gate-policies`, `/gate-overrides`, `/coverage`, `/pipelines`, `/runs`, `/settings` | console session, `scans:ci:*` | What the console's CI/CD page does |

### Waiting for uploads

`openctem-ci` follows the `202` for you: it reads the upload's result until it is applied, and
retries the verdict request on `503 INGEST_PENDING`, honouring `Retry-After`, for up to
`OPENCTEM_GATE_WAIT` (default 10 minutes; a duration such as `90s` or a number of seconds, `0` to
60 minutes; `0` asks once). Use a `openctem-ci` release that includes this; an older one still
works, but its job log shows every result, because the list of results already decided (`known`)
is empty. The verdict is not affected. Each decided result in `known` carries the console link of its
finding (`url`) and, when an approved suppression rule covers it, the rule's name (`rule_name`,
at most 128 characters); `openctem-ci` writes them into the SARIF suppression it records and into
its "Hidden by decision" summary. No entry names a person. A pipeline that calls the API directly must read the
`Location` (or the result read above) instead of expecting the counts in the upload's answer.

## CI settings

`GET /api/v1/ci/settings` returns `reopen_on_decision` (on by default) and the
people whose reopens are paused, each with the number of reopens and of held
requests. `PUT` takes `reopen_on_decision` and, for owners only,
`resume_reopen_user_ids`; fields left out keep their value, and `require_oidc`
is not required in a `PUT`. Changes are audited.
See [a decision reopens the check](ci-blocked-pr.md#a-decision-reopens-the-check).

## Platform settings (operators)

| Variable | Default | Meaning |
|---|---|---|
| `CI_RUNNER_LATEST_VERSION` | the CI release the API was built with | Snippets pin it; an older runner shows an update |
| `CI_RUNNER_MIN_VERSION` | {{ site.data.versions.min_ci }} | An older runner is refused (`RUNNER_OUTDATED`). `none` turns the minimum off |
| `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS` | none | Private ranges the API may reach, for example a self-managed GitLab issuer |
| `GITHUB_APP_*` | | The deployment's GitHub App ([GitHub App guide](https://github.com/openctemio/openctem/blob/develop/server/docs/how-to/github-app.md)) |

See [Environment variables](../configuration/environment-variables.md).
