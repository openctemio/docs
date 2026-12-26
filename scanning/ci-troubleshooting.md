---
title: Troubleshooting
parent: CI/CD integration
grand_parent: Scanning
nav_order: 7
---

# CI/CD troubleshooting
{: .no_toc }

See how it works: [CI runner identity and upload](../how-it-works/integrations/ci-runner.md), [CI policy gate and break-glass](../how-it-works/integrations/ci-policy-gate.md).

1. TOC
{:toc}

## Where to look

```mermaid
flowchart TD
  s([The CI job failed or nothing arrived]) --> log{What does the job log say?}
  log -->|"The CI token was not accepted (401)"| ref[CI/CD › Connections › Recent refused pipelines:<br/>the code and its fix, below]
  ref -->|nothing listed| unv[The token did not verify:<br/>audience, issuer or expiry, see below]
  log -->|403 RUNNER_OUTDATED| old[Runner version, see below]
  log -->|scans but 'uploads nothing'| nores[Tenant id unset, fork, or enforce off with no token]
  log -->|exit 1| gate[The gate failed: open the run]
  log -->|exit 2| broken[A scanner, parse, upload or configuration error]
```

The job exits `0` when it passes, `1` when the gate failed, and `2` when the
scan cannot be trusted. A broken scan never exits 0.

## Refused pipelines (codes)

A refused exchange answers the job with `401 The CI token was not accepted`.
What the job is told depends on how far the token got:

- **Before a trust configuration admitted it** (no matching configuration, or
  any rule such as owner, repository, ref, environment, event, fork, workflow
  or protected ref), the job learns little. On a **hosted** issuer such as
  GitHub or gitlab.com, anyone can mint a token that verifies, so the answer
  is always the generic `CI_TOKEN_NOT_TRUSTED`. On a **self-managed** issuer,
  only your own jobs hold a signed token, so the answer is still
  `CI_TOKEN_NOT_TRUSTED` but also names the rule that refused the job and the
  job's own value that did not match (in `details.reasons`), never the
  configuration's values. A token that did not verify always gets the generic
  answer. Owners and administrators see the reason in **CI/CD > Connections**:
  the line "N jobs refused: see why" opens **Recent refused pipelines** (the
  latest 50), and each configuration's **Health** lists its own
  ([A configuration's Health](ci-integration.md#a-configurations-health)) and in the audit log (`ci_run.token_refused`).
  Only tokens that verified are listed.
- **After it admitted the token**, the caller is your own pipeline, and the
  answer carries the reason as the error code `CI_TOKEN_<REASON>` (for
  example `CI_TOKEN_REPOSITORY_BINDING` or `CI_TOKEN_REPLAY_LIMIT`) with a
  message naming only that pipeline's own token and run. These are the codes
  `repository_binding`, `owner_id_mismatch`, `pipeline_identity`,
  `legacy_audience`, `aggregate_no_run_id`, `pipeline_rate`, `pipeline_cap`,
  `replay`, `replay_limit`, `replay_run_closed` and `run_mismatch`.
- **When the provider really signed the token but it was refused**
  (platform v0.31.0 and later), the answer names the cause, with your own
  token's values and never the audience you configured:
  `CI_TOKEN_AUDIENCE_MISMATCH` (set the job's audience to the one in the
  connection), `CI_TOKEN_EXPIRED`, `CI_TOKEN_CLOCK_SKEW` (the runner's clock
  differs from the provider's), `CI_TOKEN_LIFETIME_TOO_LONG` and
  `CI_TOKEN_CLAIMS_MISSING`. Tokens of hosted providers and tokens with a bad
  signature still get the generic answer.
  From v0.36.4 each text says what is wrong, then what to do, then the value from
  the token, and the end with the fix is no longer cut off. A script that looks for
  the old wording needs the new one.
- When the provider's signing keys cannot be fetched right now, the answer is
  `503 CI_ISSUER_UNAVAILABLE` with `Retry-After: 30`; retry the same token.
  When the issuer answers but its discovery document is unusable (a
  `jwks_uri` that is not https or is on another host or port, unreadable
  JSON, no usable key), the reason is `discovery_invalid` instead: for a
  self-managed GitLab behind a reverse proxy, set its `external_url` to the
  address the proxy serves.

![Recent refused pipelines: a project outside the trust, a pipeline event the trust does not allow and a branch it does not accept, each with its fix]({{ site.baseurl }}/assets/images/scanning/ci/ci-refusals.png)

| Code | Console says | Fix |
|---|---|---|
| `no_matching_configuration` | No trust configuration exists for this CI provider or issuer. | Create a trust configuration for this provider (**Connect a CI provider**). |
| `missing_claims` | The token lacks the repository, commit, ref or id. | Run the scan in a pipeline job of the repository, not a manual or detached job. |
| `owner_not_allowed` | The project's group or organization is not in the configuration. | Add the group or organization to the configuration, or check its spelling. |
| `repository_not_allowed` | The project is not one of the configuration's projects. | Allow the project, or add its group to the configuration. |
| `ref_not_allowed` | The job ran on a branch or tag this configuration does not accept. | Allow the branch in the configuration, or run the job on an allowed branch. Test the name with **Check a branch**; a GitHub pull request needs `pull/*` ([Trust rules](ci-integration.md#trust-rules-branches-and-tags)). |
| `ref_not_protected` | The job ran on a branch that is not protected, and this configuration accepts protected branches only. | Run it on a protected branch, protect the branch in GitLab, or switch off **Tighten: protected branches and tags only** in the configuration (new connections accept every branch). |
| `environment_not_allowed` | The job's deployment environment is not allowed. | Add the environment, or run the scan in an allowed one. |
| `event_not_allowed` | The pipeline event (push, pull request, schedule) is not allowed. | Add the event to Events, or leave Events empty. |
| `fork_pull_request` | The run can execute fork code: a pull request from a fork, or on GitHub a job started by `pull_request_target`, `workflow_run` or `issue_comment`. | Refused unless **Admit fork pull requests** is on in the connection. When it is on, the findings go to a `fork/...` branch that never counts as exposure. Turn it on only if you accept those results. |
| `repository_pending_approval` | The connection holds new projects for approval, and this project was seen for the first time. | Approve the project or its group in **New repositories**, or turn off "Tighten: hold new projects until an administrator approves them". |
| `repository_blocked` | An administrator blocked this project or its group. | Unblock it in **New repositories** if the block was a mistake. |
| `workflow_not_allowed` | The pipeline definition is not one of the allowed central workflows. | Use the organization's central workflow, or add its path and ref to the pipeline files under **More rules**. |
| `organization_mismatch` | The token's organization is not the configured one. | Check the organization id or workspace in the trust configuration. |
| `unknown_key` (`CI_TOKEN_UNKNOWN_KEY`) | The token is signed with a key that is not among the signing keys pasted in the connection. | Paste the issuer's current keys into the connection (for GitLab `<GitLab URL>/oauth/discovery/keys`, for GitHub `<GitHub issuer>/.well-known/jwks`). |
| `owner_id_mismatch` | The organization name now belongs to a different organization than the one first trusted. | If the organization was really recreated, re-pin it in the trust configuration. |
| `repository_binding` | The repository name is bound to a different repository that reported first. | If the repository was recreated, retire its old pipeline first. |
| `pipeline_identity` | The token does not identify the pipeline. | Use a supported CI provider job with its OIDC token. |
| `ssh_rerun` | The job is a re-run with SSH access (CircleCI). | Re-run the job without SSH. |
| `replay` | A different token was presented under a token id that was already exchanged, or the token belongs to another organization. | Each job must exchange its own fresh token; check for copied tokens. |
| `replay_limit` | The same token was exchanged more than 5 times. A job may exchange its own valid token again (up to 5 times) to renew its run token for the same run. | Re-run the job for a new token; check for a loop that exchanges again and again. |
| `replay_run_closed` | The token was exchanged again after its run stopped accepting results (it was evaluated, ended or is too old). | Re-run the job for a new token. |
| `runner_outdated` | The CI scanner is older than the minimum version. | Pin openctemio/ci {{ site.data.versions.min_ci }} or later. The job log names the exact line to change (see below). |
| `pipeline_cap` | The organization reached its number of pipelines. | Retire unused pipelines. |
| `pipeline_rate` | This pipeline started more runs in an hour than its limit (300 by default; every job is a run). The message states the limit in force. | Wait and retry, check for a loop in the pipeline, or raise **Runs per hour limit** under **More rules** of the connection (10 to 5,000; platform v0.31.0 and later). |
| `run_mismatch` | The job named a run of another pipeline. | Let each pipeline run use its own run. |
| `aggregate_no_run_id` | A combined run needs the pipeline's run id, which the token does not carry. | Run one job per capability without combining, or use a provider that names the run. |
| `legacy_audience` | The pipeline used the trust configuration's old audience, which it may no longer use (it is new, or already used the new audience once). | Update the pipeline to the current snippet: its audience names the organization (`openctem:tenant:<id>`). See [audience](ci-integration.md#trust-issuers-audience-and-keys). |

### Refused, but nothing is listed

These failures happen **before** the token is verified, so they are never
written to your audit log. Otherwise anyone could fill it with forged tokens.
The job only sees `401`.

| Cause | Check |
|---|---|
| No enabled trust configuration for the token's issuer | The trust exists and is enabled. For self-managed GitLab, the issuer URL is exactly the instance URL. |
| Wrong audience (including an old audience after its 90 days) | The job requests `openctem:tenant:<organization id>`, or the trust's own audience, which must contain the organization id. On GitHub, pass `oidc-audience` only when the trust uses another one. |
| Wrong organization id in the job | `tenant-id` / `OPENCTEM_TENANT_ID` is the id shown in the snippet. |
| Expired token | The job ran longer than its provider's token lifetime before the first upload. |
| Issuer unreachable from the platform | For a self-managed GitLab or a GitHub Enterprise Server on a private network, the operator allows its range with `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS`. A private CA must be in the API's trust store. Keys fetched earlier keep working for at most 6 hours while the issuer is unreachable; after that every exchange against it is refused. |
| GitHub Enterprise issuer | The trust's **GitHub Enterprise issuer** is exactly `https://<host>/_services/token` (server) or `https://token.actions.githubusercontent.com/<enterprise slug>`. |

### A wrong audience (from v0.36.4)

What a refused job of a CI server you connected says in its log:

| The log says | Do this |
|---|---|
| the token has a wrong audience | Set `aud` to `openctem:tenant:<OPENCTEM_TENANT_ID>`, or to the value under **CI/CD > Connections** |
| the token was made for another organization id than the one in `OPENCTEM_TENANT_ID` | Set `aud` to `openctem:tenant:<OPENCTEM_TENANT_ID>` |
| the token has a wrong audience and had expired | Correct `aud`, and exchange the token at the start of the job |

- **On the page.** **Connections** shows a warning until a job of that connection
  is accepted, with the right audience and a **Copy** button. It also shows the
  project of the last refused job and the audience in its token. Shared CI
  services and tokens with a wrong signature show neither.
- **An alert.** After 20 refusals of one cause comes the alert "CI jobs refused",
  once, until 24 hours pass without a refusal. Shared CI services and tokens with a
  wrong signature raise no such alert.
- **White space.** A space, a tab or a line break pasted before or after the
  organization id no longer refuses the job.
- **Not loaded.** When the refused jobs cannot be read, the page says so and offers
  **Retry**.

## Runner version (`403 RUNNER_OUTDATED`)

The platform refuses a CI runner below the minimum CI runner release
(`CI_RUNNER_MIN_VERSION`, {{ site.data.versions.min_ci }} by default). The
message names the runner's version, the minimum and the line to pin:

- GitHub: `uses: openctemio/ci/.github/workflows/scan.yml@{{ site.data.versions.ci }}`, or
  `openctemio/ci@{{ site.data.versions.ci }}`;
- GitLab: `- remote: https://raw.githubusercontent.com/openctemio/ci/{{ site.data.versions.ci }}/gitlab/templates/all.yml`;
- other CI systems: `ghcr.io/openctemio/ci:{{ site.data.versions.ci }}`.

See [Reference](ci-reference.md#versions-to-pin).


## A degraded pipeline

A pipeline is **Degraded** when its last evaluated run reported a scanner
that did not finish cleanly, or when its runner is older than the minimum CI
runner release ({{ site.data.versions.min_ci }} by default). The list row
names the reason next to the **Degraded** status. Open the pipeline
(**Overview**, **Execution issues**) or the run (**Scan failures**) for one
line per problem (platform v0.31.0 and later):

- `Scanner <capability> (<tool>) <what happened>: <why and what to do>`, for
  each capability the job reported as not clean, for example
  `Scanner sca (trivy) failed: the scanner ran out of time. Raise the job
  timeout or narrow what it scans`.
- `Runner <version> is older than the minimum <min>; update the image from
  the Pipeline snippet (recommended: <latest>)`. See
  [Runner version](#runner-version-403-runner_outdated).

Every supported runner ({{ site.data.versions.min_ci }} and later) sends the
state and reason of each capability. A job that sends only a count of failed
scanners names none: the console then says so and points to the job log of
the last run. Update the runner image to get one line per scanner.

### What happened

| State | Meaning |
|---|---|
| `failed` | The scanner failed. Nothing it found was uploaded. |
| `partial` | It stopped part way. What it found before failing was uploaded, marked partial: it never counts as a clean scan and never closes a finding. |
| `not_uploaded` | It ran, but its results did not reach OpenCTEM. |
| `missing` | It did not run: the job recorded no result for it, for example because the scan step was skipped or removed. |
| `failed_earlier` | It failed in an earlier attempt of the same pipeline run, and no report of it arrived since. |

### Why, and what to do

The reason is a fixed word the CI runner sends. The scanner's own message
stays in the job log.

| Reason | What to do |
|---|---|
| `scan_failed` | The scanner exited with an error. Open the job log for its message: a wrong scanner setting, for example, shows there. Runners before v0.7.0 also report a missing tool this way. |
| `timeout` | The scanner ran out of time. Raise the job timeout, or narrow what it scans (paths, excluded folders). |
| `redaction_failed` | Its output could not be cleaned of secrets, so nothing was sent. The job log names the file it stopped on. |
| `tool_missing` | The capability's tool is not installed on the runner (v0.7.0 and later), for example a `sca` job on the `ci-betterleaks` image. Use the capability's own image from the Pipeline snippet, or install the tool in your image. The scan fails; it is never skipped as if it were clean. |
| `cache_in_checkout` | The scanner cache is inside the repository checkout. Move the cache folder outside the checkout (`TRIVY_CACHE_DIR`). |
| `no_oidc` | The job has no OIDC token, so it cannot report. GitLab: `id_tokens`; GitHub: `permissions: id-token: write`, as in the Pipeline snippet. |
| `not_configured` | Reporting to OpenCTEM is not set up in the job. Copy the variables from the Pipeline snippet. |
| `http_<status>` | OpenCTEM answered the upload with that HTTP status. The job log has the message. |
| `refused` | OpenCTEM refused the upload. Check that the trust configuration admits the job, then run it again. |
| `network` | The upload could not reach OpenCTEM. Check that the runner can reach the platform address. |

A word the console does not know is shown as sent, next to the pointer to
the job log. State and reason words are short labels: OpenCTEM sanitizes and
caps them (64 characters, 64 capabilities) and never stores file paths or
scanner output with them.

### In the API

`GET /api/v1/ci/pipelines/{id}` returns `scan_health` (`run_id` of the last
evaluated run, `scan_failures`, and `problems`), `min_version` and
`latest_version`. A run's verdict carries the same list as `scan_problems`.
Each problem is `{name, tool, state, reason}`, where `name` is the
capability (`sast`, `sca`, `secrets`, `iac`, `container`).

## Other symptoms

| Symptom | Cause and fix |
|---|---|
| The job scans but never uploads | `OPENCTEM_TENANT_ID` / `tenant-id` is unset, the change comes from a fork, or there is no token and `OPENCTEM_ENFORCE` is `false`. With a tenant id and no `id-token: write` (GitHub) the job fails with exit 2 and says how to fix it. |
| GitHub: "The nested job 'scan' is requesting 'security-events: write', but is only allowed 'none'" | The reusable workflow's scan job asks for it even without `upload-sarif`. Grant `security-events: write` to the calling job ([Quickstart](ci-quickstart.md#github-actions)). |
| `403 STEP_UP_REQUIRED` on a trust or CI settings change in the API | Your organization re-verifies [sensitive actions](ci-integration.md#who-sees-what). The console asks for your second factor and retries; an API client must confirm first. |
| `x509: certificate signed by unknown authority` | OpenCTEM, or a TLS inspecting proxy, uses a certificate from a private authority. Set `SSL_CERT_FILE` to a PEM bundle with that authority and the public roots (in GitLab, a group variable of type **File**). |
| Every finding counts as new | The default branch, or the release branch the pull request targets, was never scanned. Run the pipeline on it once. |
| The check stays red after a break-glass | The override applies to the next run: re-run the pipeline on that commit. |
| A break-glass does not apply | It must name the full commit id, and the provider must have signed the commit. |
| `Expected scan missing` | The repository is expected to report that capability, and the run reported no tool for it: restore the scan in the pipeline. From v0.36.4 another scan with the same tool does not count ([Expected scans](ci-policies.md#expected-scans)). |
| A failed scan still fails the gate after another job ran again | From v0.36.4 only the same scan clears it: run the failed job again. An uploaded file that does not name its scan does not clear it when the tool can do several kinds: start a new pipeline, or run that scan with the CI runner. |
| A project that was blocked, renamed and accepted again is refused | From v0.36.4 a block follows the project. Unblock it under **CI/CD > Connections**, **New repositories**, if you want its results. |
| **Coverage** says **Not known** | From v0.36.4: the results do not say what the tool scanned. The CI runner names its scan; an uploaded file may not. |
| A finding under a `nosemgrep` comment, or in a `.semgrepignore` path, still blocks | Inline ignore comments and ignore files are claims, not decisions. After the change reaches the default branch, each becomes a pending suppression request; it stops counting once approved ([Reference](ci-reference.md#what-a-scan-does-not-read)). |
| A false positive still shows in the job log or SARIF | The job hides results already decided only when the upload succeeded. A scan-only run (fork, no tenant id, upload failure) cannot know. |
| An accepted risk blocks again | The acceptance ended. Every accepted risk has an end date (90 days unless set, at most a year), and the gate stops honoring it then. Request a new acceptance. |
| `503 INGEST_PENDING` on the verdict | The run's uploads are still being applied. `openctem-ci` retries within `OPENCTEM_GATE_WAIT` (default 10 minutes); a script calling the API retries after `Retry-After`. |
| `429 INGEST_QUEUE_FULL` on upload | The organization has too many unfinished ingest jobs. Retry after `Retry-After`; an operator can raise `INGEST_MAX_PENDING_PER_TENANT` or check that the ingest worker is running. |
| The run failed with `upload_not_applied` | An upload of the run could not be applied (unreadable report, a report for another repository, or retries ran out). The upload's result names the error code; fix the report and run the job again. |
| The job log shows results that are already false positives | The platform answered `202` and the job could not read the upload's result, or `openctem-ci` is older than the release that follows `202`; update it. |
| `400` "Invalid JSON request body" on a `sast` upload after moving the pin to v0.5.x | The platform is v0.28.0 or earlier and does not know the lines around data flow steps that v0.5.x sends. Upgrade the platform to v0.29.0 or later first, or keep v0.4.0, or set `OPENCTEM_CODE_SNIPPETS: "false"` ([Upgrade to v0.5.0](ci-reference.md#upgrade-from-v040-to-v050)). |
| A SAST finding shows no code | The pipeline runs a release before v0.5.0, sets `OPENCTEM_CODE_SNIPPETS` to `false`, or the file at those lines no longer holds the reported code. The job log says how many locations got their code ([Code shown with findings](ci-reference.md#code-shown-with-findings)). |
| Every pull request is refused with `ref_not_allowed` | **Branches and tags** lists branches only. A GitHub pull request is matched as `pull/<number>`, never as its head branch: add `pull/*`. A GitLab merge request pipeline whose token names the merge request is matched as `merge-requests/<number>`: add `merge-requests/*` ([Trust rules](ci-integration.md#trust-rules-branches-and-tags)). |
| A refused job still shows after the rule was fixed | Open the configuration's **Health**: a job the current rules admit moves to **Allowed by the current rules**. A job refused for a cause no rule decides stays under **Still refused**. Re-run the pipeline; the next run is judged again. |
| `REPORT_OUT_OF_SCOPE` on upload | The report names an asset other than the job's repository. |
| `401` on upload after a long run | The 15-minute run token expired. GitHub and Azure jobs renew it. Elsewhere, the first upload starts the clock: shorten the time from the first upload to the gate. |
| "This run is not available to you" in the console | The run's repository is not in your access. Ask an administrator. |
| You cannot open the CI runs | From v0.36.4 a role with **View CI Runs Only** shows the runs of the repositories you have access to, and why each one failed. |
| The check is not posted | **Pull request feedback** has no GitHub installation or GitLab connection for the repository. The run sheet's **Check and comment** says why. |
