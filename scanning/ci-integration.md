---
title: CI/CD integration
parent: Scanning
nav_order: 5
has_children: true
---

# CI/CD integration
{: .no_toc }

See how it works: [CI runner identity and upload](../how-it-works/integrations/ci-runner.md), [CI policy gate and break-glass](../how-it-works/integrations/ci-policy-gate.md).

[`openctemio/ci`](https://github.com/openctemio/ci) scans code in your CI
pipelines and reports to OpenCTEM. A CI job proves who it is with the OIDC
token its CI system issues, so **no API key or other secret is stored in CI**.
The platform judges the results with its **CI gate**. The job passes or fails,
and the pull request shows one **OpenCTEM gate** check.

CI pipelines are not sensors. Sensors run long-lived scans, dispatched by the
platform, inside your networks. A CI job runs a one-shot binary in a small
image per tool. Both produce the same CTIS 2.0 reports.

{: .note }
Use the current release of `openctem-ci`, {{ site.data.versions.ci }}. A runner
older than {{ site.data.versions.min_ci }} is refused
([Versions to pin](ci-reference.md#versions-to-pin)).

1. TOC
{:toc}

## Pick your job

| I want to… | Read | Who |
|---|---|---|
| Connect a first pipeline in five minutes | [Quickstart](ci-quickstart.md) | AppSec admin |
| Find out why my pull request was blocked, and fix it or ask for an exception | [Understand a blocked pull request](ci-blocked-pr.md) | Developer |
| Decide what fails a pipeline, safely | [Gate policies](ci-policies.md) | AppSec admin |
| Let one urgent commit through | [Break-glass](ci-break-glass.md) | AppSec admin, owner |
| Roll out to every repository of an organization | [Organization rollout](ci-rollout.md) | AppSec admin, CISO |
| Send reports my pipeline's own scanners already write (SARIF, trivy, ZAP, ...) | [Upload existing reports](ci-upload.md) | Developer, AppSec admin |
| Send reports from a scheduled job or a CI system without OIDC | [Import with an API key](ci-import-key.md) | Administrator |
| Fix a refused pipeline or a failing upload | [Troubleshooting](ci-troubleshooting.md) | Everyone |
| Look up an input, a variable, an exit code or a version pin | [Reference](ci-reference.md) | Everyone |

## Who sees what

```mermaid
flowchart LR
  dev["Developer<br/>(member, scans:ci:read)"]
  sec["AppSec admin<br/>(admin, or AppSec role:<br/>scans:ci:policy + override)"]
  ciso["CISO / owner"]
  pr["Pull request:<br/>OpenCTEM gate check + comment"]
  runs["CI/CD › Runs<br/>run detail: why blocked"]
  setup["CI/CD › Connections, Gate,<br/>Pull request feedback, Runs › Break-glass"]
  cov["CI/CD › Pipelines and Coverage<br/>freshness, gaps, failing gates"]
  dev --> pr
  dev -->|repositories their team owns| runs
  sec --> setup
  sec --> runs
  sec --> cov
  ciso --> cov
```

- **Developers** work from the pull request: the check and the comment list
  what blocked it. **Details** opens the run in the console. A developer sees
  the runs, pipelines and coverage of the repositories in their data scope.
  The usual way to give a team its runs: assign the repository asset to the
  team, which makes the team an owner of it (**Organization settings › People and access ›
  Teams**, open the team, **Assets**, see [data scope](../identity/roles-and-permissions.md#groups-and-data-scope)).
  Leaving the team takes the runs away. Anyone else sees "This run is not available to you", and an
  administrator can grant access to the repository.
- **Owners and administrators** (`scans:ci:write`) set up trust, the CI
  settings and pull request feedback. They see refused pipelines.
- **AppSec engineers** can run the gate without being administrators: the
  **Application security engineer** role template carries `scans:ci:read`,
  `scans:ci:policy` (gate policies and expected scans) and
  `scans:ci:override` (break-glass). See
  [Roles and permissions](../identity/roles-and-permissions.md#custom-roles).
- **CISOs and owners** read the pipelines' freshness, failing default-branch
  gates and repository coverage.

| Permission | Allows |
|---|---|
| `scans:ci:read` | Pipelines, runs, coverage, trust configurations and gate policies (read) |
| `scans:ci:runs:read` (**View CI Runs Only**, from v0.36.4) | The CI runs of the repositories in your data scope, and why each one failed. No connections, trust rules, pipelines, gate policies or break-glass. Findings in a run still need the permission to view findings. It is in the role templates **Security analyst** and **Remediation owner**; roles made from them earlier do not get it by themselves |
| `scans:ci:policy` | Create, change and delete gate policies and coverage expectations (expected scans) |
| `scans:ci:override` | Create and revoke break-glass overrides |
| `scans:ci:write` | Create and change trust configurations, the CI settings and code host connections; see refused pipelines. Owners and administrators only: it can never be part of a custom role |

Owners and administrators hold all four. `scans:ci:policy` and
`scans:ci:override` can be put on a custom role.

Creating or changing a trust configuration, changing the CI settings,
loosening a gate policy, connecting a code host and creating a break-glass
are sensitive actions. The console asks you to confirm your identity
(step-up) when your organization turned that on; it is off by default
([Re-verification policy](../identity/two-factor.md#re-verification-policy)).
API keys are always refused for them. Deleting a trust configuration only
withdraws trust and never asks.

## How a pull request is gated

```mermaid
sequenceDiagram
  autonumber
  participant Job as CI job (openctemio/ci)
  participant IdP as CI provider OIDC issuer
  participant API as OpenCTEM API
  participant Host as GitHub / GitLab
  Job->>IdP: request ID token (audience openctem:tenant:<id>)
  IdP-->>Job: signed token (repository, ref, commit, workflow)
  Note over Job: scan: sast, sca, secrets, iac (one job each)
  Job->>API: POST /ci/oidc/exchange {tenant_id, id_token}
  API->>API: verify signature, issuer, audience, expiry
  API->>API: trust rules, repository and owner binding, runner version, single use
  API-->>Job: run token (15 min, this run only)
  Job->>API: POST /ci/runs/{id}/results (one report per capability)
  API-->>Job: 202 + upload id (applied in the background)
  Job->>API: GET /ci/runs/{id}/results/{upload_id}?wait=10
  API-->>Job: counts + known: the results already decided
  Job->>API: POST /ci/runs/{id}/evaluate
  API->>API: gate policy, new vs base branch, expected capabilities, break-glass
  API-->>Job: verdict: pass or fail, with each blocking finding
  API->>Host: "OpenCTEM gate" check or status + one comment
  Note over Host: branch protection requires the check (source: the OpenCTEM app)
```

- The job exchanges its token at its first upload, not at the start, so a
  long scan does not use up the run token's 15 minutes. GitHub and Azure jobs
  renew it, and any job may present the same still-valid OIDC token again (at
  most 5 times) to get a fresh run token for the same run, and for no other.
- The platform takes the repository, branch and commit from the **verified
  token**, never from the report. A report can describe only the job's own
  repository.
- All jobs, retries and re-runs of one pipeline run report into **one** run.
  A re-run of only the gate job is judged on everything the earlier attempts
  uploaded, never on an empty run, so it cannot pass on nothing. An exception
  approved since then, or a flaky scan that succeeds on re-run, can turn it
  green without a new commit. Scanner failures of the earlier verdict keep
  failing it until a later attempt uploads, and a run nothing was uploaded to
  fails. The check on a commit takes the **strictest** latest verdict of every
  pipeline on that commit, so a second workflow cannot turn a failing check
  green.
- When the platform cannot be reached, the local `fail-on` threshold decides.
  Without one the job passes with a loud warning that the results were not
  uploaded; set `OPENCTEM_ON_UPLOAD_ERROR: fail` on a branch that must never
  pass unjudged. A failed scan still fails the job. From v0.36.1 the gate
  policy can also [fail the job on an outage](ci-policies.md#when-the-platform-cannot-be-reached)
  (this needs a CI runner newer than v0.7.1, not released yet).

## The gate baseline

A repository with existing findings would otherwise stay red forever. The
**gate baseline** is the set of findings open on the repository's default
branch when it was recorded:

- The **first verified run on the default branch** records it and passes.
  Its verdict says "first run: N existing findings recorded as the gate
  baseline". This happens once per repository, and never for a fork.
- After that, a default-branch run is judged against the baseline only. A
  finding in it shows as baseline (not blocking); anything else is new. The
  run view shows "N baseline · M new". Running a failed run again does not
  change what counts as new.
- A pull request into the default branch treats a finding as pre-existing
  only when it is open on that branch **and** in the baseline. A finding that
  reached the default branch later keeps blocking until it is fixed, accepted
  or baselined.
- Secrets in the baseline still block default-branch runs, unless the
  organization turns that off.
- An administrator with the CI policy permission can **record a new baseline
  now** (audited, every administrator is told) or remove it
  (every finding counts as new again). The repository's `.openctem.yml`
  cannot touch the baseline.
- An optional **grace period** (days) gives baseline findings a due date.
  After it, they block again.

## Gate settings per repository

The **Gate** tab of **Discovery › CI/CD** holds the organization's gate policy. Each pipeline's
**Settings** tab shows the policy that applies to its repository, setting by
setting: the effective value, where it comes from (default, organization,
business unit or this repository), and any lock.

- A repository override sets only the settings it changes. Everything else
  follows the organization, including later changes.
- The organization (or a business unit) can **lock** a setting. Below a lock,
  a setting can only be made stricter, whoever asks.
- Loosening a setting for one repository needs the CI policy permission and a
  reason. It is audited and announced, and it can have an
  end date, after which the repository follows the organization again.
- The repository's `.openctem.yml` can only make the gate stricter.
- The Pipelines list filters on repositories with overrides, and the
  organization policy shows how many repositories override each setting.

| Setting | Locks | A repository may loosen |
|---|---|---|
| Mode (enforce / warn) | yes | with permission and reason |
| Fail-on severity | yes | same |
| New findings only | yes | same |
| KEV fails, EPSS threshold, fixable only | yes | same |
| Per-capability and per-rule modes | yes | same |
| Allow `.openctem.yml` | yes | turning it off is stricter |
| First-run baseline, baseline grace, baseline secrets block | yes | same |

## Require OIDC for CI

**Discovery › CI/CD › Connections** has a **Require OIDC for CI** switch under **Organization rules**
(`GET` and `PUT /api/v1/ci/settings`; changing it needs `scans:ci:write`).
When on, a one-shot CI sensor key is refused on every sensor
route (`403`, problem `ci-oidc-required`), so a stored key that leaks cannot
send results. Organizations created before the setting existed keep accepting
CI sensor keys and see a banner until they turn it on; every organization
created since starts with it on. Move your pipelines to OIDC (add trust, set
`OPENCTEM_TENANT_ID` in the pipeline), then turn it on.

## Trust: issuers, audience and keys

- **Audience.** Every trust audience except Azure Pipelines' fixed one must
  contain the organization id. The default is `openctem:tenant:<id>`. A token
  made for one organization is then refused by every other.
- **Older GitHub and GitLab trusts.** An upgrade from before v0.9.6 moves GitHub
  and GitLab trust configurations whose audience did not name the organization
  to the default audience. For 90 days a pipeline that already existed may
  still ask for the old audience, until it uses the new one once; after that
  it is refused with `legacy_audience`. The trust card shows the old audience
  and the date it stops working. Update each pipeline to the current snippet.
- **GitHub issuers.** A GitHub Actions trust accepts github.com
  (`https://token.actions.githubusercontent.com`, the default), an
  enterprise's own issuer
  (`https://token.actions.githubusercontent.com/<enterprise slug>`) or a
  GitHub Enterprise Server (`https://<host>/_services/token`). Set it in
  **GitHub Enterprise issuer** in the trust dialog. Repositories of a server
  are named with its host, for example `github.example.com/acme/api`. A
  server on a private network needs its range in
  `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS` on the API.
- **Signing keys.** The platform fetches each issuer's signing keys and
  refreshes them. When the issuer cannot be reached, keys fetched earlier keep
  verifying tokens for at most 6 hours. After that, exchanges against that
  issuer are refused until it can be reached again.

## Trust rules: branches and tags

A trust configuration's **Branches and tags** rule lists the branches and
tags a pipeline may report from. Leave it empty to admit every branch and
tag. Owners and administrators (`scans:ci:write`) change it: open
**Discovery › CI/CD › Connections**, open the configuration, then **Rules**.

### How an entry matches

Separate entries with commas. A job is admitted when one entry matches. An
entry is split at `/` into parts:

- `*` stands for any text inside one part and never crosses a `/`. `?` is
  one character and `[a-z]` one character of a set.
- `**` as a whole part stands for any number of parts, anywhere in the entry
  and any number of times. `feature/**` admits everything below `feature/`,
  but not a branch named `feature` itself.
- An entry without a wildcard matches the whole name only.
- Each entry is tried against the full ref (`refs/heads/main`,
  `refs/tags/v1.2.3`) and against the short name (`main`, `v1.2.3`), so
  `main` and `refs/heads/main` both admit the branch `main`.
- A GitHub pull request is matched as `pull/<number>`, never as its head
  branch: `feature/*` does not admit a pull request from `feature/login`. Add
  `pull/*` to admit pull requests.
- A GitLab merge request pipeline never counts as a run of the default
  branch, even when its source branch is named like it (a fork's `main`):
  such a run is recorded under `merge-requests/source/<branch>`, and its
  results never become default-branch exposure, close findings or set the
  first baseline (platform v0.31.0 and later). When one of your GitLab
  connections holds the project, the platform reads the pipeline the token
  signs from GitLab, so the merge request gets its note and its target
  branch is the baseline.
- A GitLab merge request pipeline is matched on its source branch. When the
  job's token names the merge request instead
  (`refs/merge-requests/<number>/head`), it is matched as
  `merge-requests/<number>`: add `merge-requests/*`.

| Entry | Admits | Does not admit |
|---|---|---|
| `main` | `main` | `main2`, `evil/main`, `evil-main` |
| `refs/heads/main` | the branch `main` | a tag named `main` |
| `feature/*` | `feature/login-page` | `feature/a/b`, `hotfix/a` |
| `feature/ABC-*` | `feature/ABC-7-login` | `feature/XYZ-7-login` |
| `feature/**` | `feature/a`, `feature/team/x`, `feature/a/b/c/d` | `feature`, `featureX/a` |
| `feature/ABC-*/**` | `feature/ABC-7/x/y` | `feature/XYZ-1/x` |
| `team/*/feature/**` | `team/core/feature/a/b` | `team/core/x/feature/a` |
| `**/hotfix-*` | `hotfix-1`, `a/b/hotfix-2` | `a/hotfix/x` |
| `a/**/z` | `a/z`, `a/b/c/z` | |
| `**` | every branch and every tag | |
| `refs/heads/**` | every branch, at any depth | tags, pull requests |
| `refs/tags/**` | every tag, at any depth | branches |
| `refs/tags/v*` | the tag `v1.2.3` | a branch named `v1.2.3` |
| `v*` | the tag `v1.2.3` (short name) and a branch `v2` | |
| `pull/*` | GitHub pull request 12 (`pull/12`) | |
| `refs/pull/*/merge` | GitHub pull request 12 | |
| `merge-requests/*` | GitLab merge request 3, when the token names it | a branch `feature/x` |

An entry is refused when you save if it is longer than 200 characters, has
more than 32 parts, has an empty part (`feature//x`), or mixes `**` with other
text in one part (`a**b`): the message names the entry. Repositories
(`owner/name`, `owner/*`, `owner/**`) and the ref part of pipeline files under
**More rules** use the same matching.

A new connection accepts every branch, merge requests included. To admit only
protected branches and tags, turn on **Tighten: protected branches and tags
only** instead of listing them.

### Fork events

A job that can run a fork's code is refused unless **Admit fork pull
requests** is on in the connection. That covers pull requests from forks and,
on GitHub, jobs started by `pull_request_target`, `workflow_run` or
`issue_comment`: a job started by a comment counts as a fork event. When you
admit them, their findings go to a `fork/...` branch that never counts as
exposure.

### Check a branch

Under the list, **Check a branch** tests a name against the entries as you
type them, before you save. Type a branch (`feature/login-page`), a full tag
(`refs/tags/v1.0`), a pull request (`pull/12`) or a merge request
(`merge-requests/3`). It answers **Allowed by** and the first entry that
admits the name, **Allowed, the list is empty**, or **Not allowed**. A name
without `refs/` is checked as a branch, so check a tag as `refs/tags/<name>`.
The box uses the same matching as the platform.

## A configuration's Health

**Discovery › CI/CD › Connections** shows how many connections let a job in
and when the last one came. When jobs were refused, a line such as
"3 jobs refused: see why" opens **Recent refused pipelines**. Open a
configuration to see its **Health**:

- A first line in plain words: "Healthy: no job refused recently",
  "Healthy: no job refused since the rules changed",
  "2 kinds of job refused in the last 7 days", or "No job accepted yet". Then
  **Last accepted job** and when.
- **Still refused**: the jobs the rules as they are now would still refuse,
  with the reason in plain words and a fix. Identical jobs (same repository,
  branch or tag, event and reason) are one row, with the number of jobs and
  when the first and the last came.
- **Allowed by the current rules** (folded): jobs refused before a rule
  change that the rules now admit, each with the entry that admits it, such
  as "Now allowed by feature/*". They no longer count as refused anywhere on
  the page.

Every refused job is judged again against the current rules each time you
open the page. This only changes what the page shows: no job is admitted or
re-run, and the next run is judged by the platform as always.

A fix button opens **Rules** with the change filled in. Nothing changes until
you click **Save**:

| Fix | For |
|---|---|
| **Allow branch** `<branch>` | A refused branch. For a branch in a folder, **Allow** `feature/*` admits its family instead |
| **Allow project** `<name>` | A repository the configuration does not list |
| **Add this pipeline file**, **Open pipeline files** | A job that ran from a pipeline file the configuration does not accept |
| **Change the branch rule** | A branch that is not protected, when only protected branches are admitted |

A job refused for a cause no rule decides (a replayed token, missing claims,
a repository waiting for approval, a pipeline cap) stays under **Still
refused**. A refusal recorded before this judging existed is judged again
only for GitHub and GitLab, and moves to **Allowed by the current rules**
only when the rules certainly admit it.

Everyone with `scans:ci:read` sees the first line. The refused jobs and their
fixes are listed only for owners and administrators (`scans:ci:write`), since
they name repositories that may not be assets yet.

## Connect GitHub and GitLab

Trust and the gate work without a code host connection. The connection lets
the platform post the **OpenCTEM gate** check and the comment on the pull or
merge request. Open **Discovery › CI/CD › Pull request feedback**.

![The Pull request feedback tab: the GitHub App with the example-corp installation and the GitLab group connection]({{ site.baseurl }}/assets/images/scanning/ci/ci-pr-feedback.png)
*Figure: Pull request feedback, with the GitHub App installed on example-corp and one GitLab group.*

```mermaid
flowchart TD
  start([AppSec admin opens Pull request feedback])
  start --> gh{GitHub or GitLab?}
  gh -->|GitHub| inst[Install on GitHub:<br/>pick the organization and repositories]
  inst --> back[GitHub returns to the console]
  back --> bind{Signed-in GitHub user<br/>is an owner of the organization?}
  bind -->|no| refused[Binding refused]
  bind -->|yes| stepgh[Step-up: second factor]
  stepgh --> bound[Installation bound to this organization]
  gh -->|GitLab| tok[Create a group access token:<br/>Developer role, api scope]
  tok --> conn[Connect GitLab group:<br/>host, group path, token]
  conn --> stepgl[Step-up: second factor]
  stepgl --> check{GitLab confirms the token<br/>is a group access token of that group?}
  check -->|no, e.g. a personal token| refused2[Refused]
  check -->|yes| stored[Token stored encrypted, never shown again]
  bound --> req[Make OpenCTEM gate a required check,<br/>expected source: the OpenCTEM app]
  stored --> req2[Protect the branch: the pipeline must succeed]
```

### GitHub App permissions

An operator registers the GitHub App once per deployment
([GitHub App guide](https://github.com/openctemio/openctem/blob/develop/server/docs/how-to/github-app.md)).
Each organization then installs it from **Pull request feedback**.

| Permission | Access | Why |
|---|---|---|
| Checks | Read and write | Post the gate's check on the commit. |
| Pull requests | Read and write | The summary comment; find the pull request of a commit. |
| Metadata | Read | Required by GitHub for every app. |
| Members (organization) | Read | **Required.** Binding an installation checks that the person is an owner of the GitHub organization. Without it, no organization installation can be bound. |
| Contents | Read (optional) | Only to read a merge commit's parents, so the check still lands when the pull request's base moved. Without it such a check is skipped, and the next run posts it. |

The App is also subscribed to events. The **Check run** event carries the
**Re-run** a developer presses on the OpenCTEM gate check: the platform then
judges the pull request again with the decisions made in the platform
([a decision reopens the check](ci-blocked-pr.md#a-decision-reopens-the-check)).
An App registered without it needs **Check run** added under **Permissions and
events > Subscribe to events**; until then a Re-run does nothing.

Installation tokens are narrowed to one repository, and to checks, pull
requests and metadata.

### GitLab connection

**Connect GitLab group** takes a **group access token** (Developer role, `api`
scope). The token must belong to a direct member of the group, so a project
access token is refused. A personal access token is refused too, so the status is never posted as a person and does not depend on
anyone's membership. The GitLab address may carry a port and a path
(`example.com:8443/gitlab`) for an instance under a relative URL root; it is
still https only. A connection made earlier with a personal token keeps
working until it is removed; reconnect it with a group access token.

![The Connect GitLab group dialog: host, group path and group access token]({{ site.baseurl }}/assets/images/scanning/ci/ci-gitlab-connect.png)

### Accept every project of a self-managed GitLab

A GitLab connection can accept every project of its instance instead of a
list. It is for a self-managed GitLab only: the API refuses it on gitlab.com
and other shared issuers. In the connection's form, turn on **Accept every
project on this GitLab**. The console asks first, because any user of the
instance can create a project. A new connection of this kind starts
on **Every project on this GitLab, new projects accepted automatically**, every
branch and tag, and needs only the address. A project seen for the first time is
accepted at once, bound to the project id it was first seen with, audited, and
listed under **Accepted automatically** with a **Block** button. To tighten,
switch **Tighten: protected branches and tags only**, and under **More rules**
**Tighten: hold new projects until an administrator approves them**; the latter
makes a new project wait for approval as described below. **Tell administrators
when a project of a new group appears** also sits under **More rules**.

The connection then has a **New repositories** tab: the projects accepted automatically, the projects seen for the first time that wait for a decision, grouped by top-level group, with
their job count and when they were last seen, then the blocked projects and
groups and the approved names. **Approve** or **Block** a project or a whole
group. Every decision asks first: approving a project shows its full path and
how many of its jobs were refused, and approving a group warns that a GitLab
token carries no group id, so a renamed group's name can be taken over.
Decisions are audited. Turning the mode off keeps
the approved projects and groups as the connection's list.

From v0.36.4 a block follows the project or group when it is renamed or moved, and
the list shows its current path. Another project that later uses a blocked path is
refused too, until you unblock it.

From v0.36.1, a connection accepts by itself up to 500 new projects of one
group and 2000 in all. Past that a new project waits under **New repositories**
with the reason **Waits for you: as many projects as allowed were accepted
automatically**, until you approve it or its group. Projects that were accepted
or already ran are not affected.

### Runs per hour

A pipeline may start at most 300 runs an hour; every job is a run, so a busy
repository with many scan jobs per merge request can reach it. Raise it per
connection under **More rules**, **Runs per hour limit** (10 to 5,000; empty
keeps 300; API `rules.max_runs_per_hour`). A refused job is told the limit in
force and how to raise it.

### Two administrators editing one connection

A save names the version it was made from. When someone else saved the
connection in between, the console says **Someone else changed this
connection** and offers **Reload**; the API answers 409 with the current
configuration (`expected_updated_at` on the update). Approvals and **Allow**
fixes made from an older version are refused the same way, so one change never
silently undoes another.

## Where pipelines show up

**Discovery › CI/CD › Pipelines** lists each workflow file of each repository
that reported. A pipeline is Running, Fresh, Stale, Failing or Degraded, or
inactive (Archived, Revoked, Never). It is never "offline". **Runs** lists
every run with its verdict. **Coverage** shows, per repository, which
capabilities ran recently.

A Degraded pipeline names the reason on
its row and on the run, one line per problem: `Scanner sast (semgrep) failed:`
why and what to do, or that the runner is older than the minimum and which
image to update to. Every state and reason,
and what to do about each, is in
[Troubleshooting](ci-troubleshooting.md#a-degraded-pipeline).

From v0.36.4 the lists also say what happened on other branches:

- **Coverage:** a repository whose default branch was not scanned, but another
  branch was, says where ("Scanned on master 3 days ago, default branch not
  known"). **Not known** means that the results do not say what a tool scanned.
- **Pipelines:** a pipeline without a result on the default branch shows the newest
  result of another branch or of a merge request, named as such. **Failing gate**
  also says how many pipelines fail on other branches.

![The CI/CD integration page on the Pipelines tab]({{ site.baseurl }}/assets/images/scanning/ci/ci-pipelines.png)
*Figure: Pipelines.*

![The Coverage tab: repositories by SAST, SCA, secrets and IaC freshness, and which scans are expected]({{ site.baseurl }}/assets/images/scanning/ci/ci-coverage.png)
*Figure: Coverage. **Expect** marks the capabilities a repository must report.*

A container scan whose report carries the image's content digest also
suggests relationships from the repository to the assets running that image
(`contains` for an image asset, `deployed_to` for a workload, cluster or
host). They wait in the relationship review; nothing is linked without
approval.

Disabling or deleting a trust configuration revokes its pipelines and stops
the upload tokens of their running jobs.

## Results already decided

The upload's result (read after the platform applied the report) carries `known`: the results of that report that already
carry a decision in OpenCTEM, by their position in the report. A decision is
a false positive, a duplicate, an accepted risk that has not ended, or an
approved suppression rule. `openctem-ci` leaves them out of its log summary,
its SARIF and its GitLab report, and logs how many it left out and why. The
platform still records them, and the CTIS file keeps every result. A job
learns nothing about findings it did not report. From v0.35.1, a job of a
public repository is told only that a result is decided, not how or by which
rule. See
[Known false positives](../user-guide/known-false-positives.md).

## Secret findings

The token exchange gives the job a key for its organization and repository.
The job sends each secret as a keyed hash of its raw value (HMAC-SHA256, the
secret digest of CTIS fingerprint recipe v2, `ctis-fp/2`). The raw value never leaves the job. Two
different secrets that look the same once masked are two findings, and a
change in masking does not create a new finding. A finding keyed on its masked
value moves to the new key the next time it is seen, and keeps its triage.

From v0.36.4 the platform can show the lines around a leaked secret, with the value
hidden. They arrive once the CI runner is updated to a release that reads them: see
[Code shown with findings](ci-reference.md#code-shown-with-findings).

## Branch findings

A finding seen only on a feature or merge request branch is **branch-only**.
It shows in the CI gate, on the run and on the branch. It does not show in
exposure views, dashboards, SLA clocks or notifications. It joins the
organization's exposure when the code reaches a branch that counts: the
default branch or a protected branch (a name such as `release/x` alone does
not count). While a
repository's default branch is not known yet, its own branches all count; pull and merge
requests, forks and tags never do (from v0.35.1).

A secret is different. Unless it is known to be invalid or comes from a
generic rule, it becomes an organization finding at once, with a task to
rotate it. A fork never does this. From v0.35.1, a pull or merge request does
it only when the GitHub App or a GitLab connection confirms that the changes
come from the repository itself.

For a GitLab project that one of your connections holds, the platform reads
the project's `default_branch` from GitLab when the job exchanges its token
(a project whose default is `master` or `trunk` is judged on that branch, not
on the connection's single value) and records it on the repository. A default
branch an administrator set is never replaced. Nothing a job sends sets it.
Branch-only findings that no branch reports any longer expire.

The repository's **package list** follows the same rule (from v0.35.0): only
runs of the default branch write it. Runs of pull requests, tags, forks and
other branches keep their packages on the run, and the upload's result lists
them (`packages_kept_on_run`, `kept_packages`). While nobody has
named the default branch, runs and scans of the repository's branches add packages and remove none
(from v0.35.1).

From v0.36.3 a repository has one default branch, used by the gate, its baseline, reopening, the
package list and code scanning: the one a person named first, then the code host's, then the one a
scan or CI run reported. A default branch renamed at GitLab or GitHub is followed (GitHub needs the
`repository` webhook event besides `push`). While none is known, a finding that is reported again is
open, no finding closes, and the verdict says there is nothing to compare with. A branch that GitLab
signs as protected in a job token counts as protected. The results of an older commit add findings
but close and reopen nothing. If a repository's default branch is not `main`, make sure OpenCTEM knows it: import the repository from
its code host, or set **Default branch** in its connection.

From v0.36.4:

- A repository added from a code host has its default branch from the start. When
  that branch is renamed at the code host, the next sync follows it. A default
  branch a person chose stays.
- The repository page names a default branch or a visibility only when a scan, a
  signed CI token, the code host or a person said it. Otherwise it says **Default
  branch not known** and offers to set it. The page also asks when the code host
  names another branch, or when the default branch was never scanned and another
  one was.
- Anybody who may change assets can set another default branch on the repository
  page. Run a pipeline on it once afterwards.
- **Compared with default** shows a figure only when both branches were scanned
  alike. Otherwise it reads **Not comparable**, with the reason.
