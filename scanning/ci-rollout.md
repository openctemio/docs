---
title: Organization rollout
parent: CI/CD integration
grand_parent: Scanning
nav_order: 5
---

# Organization rollout
{: .no_toc }

For AppSec admins and CISOs: put the gate on every repository of an
organization, keep it unbeatable, and keep track of coverage.

1. TOC
{:toc}

## The plan

```mermaid
flowchart TD
  a[1. Connect the code host:<br/>GitHub App or GitLab group token] --> b[2. One trust per organization<br/>or top-level group]
  b --> c[3. A central workflow or template,<br/>pinned to a release]
  c --> d[4. Pin trust to that workflow:<br/>pipeline files]
  d --> e[5. Policy in Warn mode]
  e --> f[6. Mark expected scans on<br/>critical repositories]
  f --> g[7. Require the OpenCTEM gate check<br/>source: the OpenCTEM app]
  g --> h[8. Switch the policy to Enforce]
```

## 1. Connect the code host

Install the GitHub App on the organization, or connect the GitLab group with a
group access token
([Connect GitHub and GitLab](ci-integration.md#connect-github-and-gitlab)).
This is what posts the **OpenCTEM gate** check and the comment.

## 2. One trust per organization

A trust configuration that names an **owner** (a GitHub organization or a
GitLab top-level group) admits every repository in it. You do not need a
configuration per repository. Narrow it only when you need to:

| Rule | Use it to |
|---|---|
| Repositories | Admit only some repositories: `acme/api`, `acme/*` (one level), `acme/**` (any depth) |
| Branches and tags | Admit only some refs: `main`, `release/*`, `feature/**`. A GitHub pull request is matched as `pull/<number>` (add `pull/*`), a GitLab merge request pipeline by its source branch or as `merge-requests/<number>`. See [Trust rules](ci-integration.md#trust-rules-branches-and-tags) |
| Events, Environments | Admit only some triggers or deployment environments |
| Pipeline files (**More rules**) | Admit only jobs that run your central workflow (see below) |
| Tighten: protected branches and tags only (off by default) | Deploy-grade trust: GitLab reads `ref_protected`. On GitHub, list environments whose deployment branch rules admit only protected refs |
| Admit fork pull requests | Leave it off. `pull_request_target`, `workflow_run` and `issue_comment` run fork code with your repository's identity (a GitHub job started by a comment counts as a fork event) |

![The Connections tab: the GitHub Actions trust for example-corp, the GitLab CI trust for example-platform, and the tokens refused before verification]({{ site.baseurl }}/assets/images/scanning/ci/ci-trust.png)
*Figure: Trust for GitHub example-corp and the GitLab group example-platform.*

### GitHub Enterprise

For GitHub Enterprise Server, or an enterprise on github.com with its own
token issuer, open **Connect a CI provider**, choose **GitHub Actions** and
**Fill in every rule yourself**, and fill in
**GitHub Enterprise issuer**: `https://<host>/_services/token` for a server,
or `https://token.actions.githubusercontent.com/<enterprise slug>`. The
short form of the wizard covers github.com only. In OpenCTEM, the
repositories and pipeline links of a server are named on its host
(`github.example.com/acme/api`). A server on a private
network needs its range in `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS` on the API.

### Pins

The first exchange of an organization **pins** its immutable id. A
repository name is bound to the repository id that first reported under it.
An organization that is deleted and whose name is registered again cannot
report as the old one, and neither can a recreated repository (see
[Troubleshooting](ci-troubleshooting.md)).

## 3. A central workflow

Keep one reusable workflow (GitHub) or template (GitLab) in a repository your
security team controls. Each repository calls it in a few lines and pins it to
a release ([Reference](ci-reference.md#versions-to-pin)).

## 4. Pin trust to it

In the trust configuration (**CI/CD › Connections**, then **Edit**), under
**More rules**, list that workflow as a pipeline file:

- GitHub: `example-org/security/.github/workflows/openctem.yml@refs/heads/main`
  (the token's `job_workflow_ref`; `*` allowed in the ref);
- GitLab: `gitlab.example.com/platform/ci//openctem.yml@refs/heads/main` (the
  token's `ci_config_ref_uri`).

A pull request that edits or adds a workflow file is then refused
(`workflow_not_allowed`), so it cannot report for the repository. Pipeline
definitions pin **which** workflow runs, not its inputs. That is why step 6
matters.

## 5. Warn first

Set the organization policy to **Warn**. Runs show "would fail" and pass, so
teams see what the gate will block before it does. Watch **Runs** for a few
days, then tune the severity, EPSS and "block only when a fix exists"
settings ([Gate policies](ci-policies.md)).

## 6. Expected scans

On the **Coverage** tab, **Expect** the capabilities each critical
repository must report. A run that skips one fails with **Expected scan
missing**, and Coverage alerts when an expected repository stops being
scanned.

## 7. Require the check

In each repository's branch protection or an organization ruleset, require
**OpenCTEM gate** with the OpenCTEM app as its expected source. On GitLab,
require the pipeline to succeed. The check takes the strictest latest verdict
of every pipeline on a commit, so a second workflow cannot turn it green.

## 8. Enforce

The gate warns until you decide: with no saved policy it reports what would fail
and lets the pipeline pass. Switch the policy to **Enforce** to fail pipelines. A change that loosens it later
notifies every administrator.

## Who does what

- Trust, the CI settings and code host connections stay with owners and
  administrators (`scans:ci:write`, never on a custom role).
- Give the AppSec team a custom role from the **AppSec engineer** template:
  it carries `scans:ci:policy` (gate policies, expected scans) and
  `scans:ci:override` (break-glass).
- Developers see the runs of the repositories their team owns: assign each
  repository asset to its team
  ([data scope](../identity/roles-and-permissions.md#groups-and-data-scope)).

## Track it

| Signal | Where |
|---|---|
| Pipelines that are stale, failing or degraded | **Pipelines** cards and list |
| Repositories with no scan, or with gaps against their expectation | **Coverage** |
| Pipelines refused at the token exchange | **CI/CD > Connections** (**Recent refused pipelines**) |
| Break-glass created or used, a scheduled pipeline that stopped running, gate failing, ungated merge (GitHub; GitLab from v0.36.1), coverage regression, runner outdated, token refusals | Notifications (`ci.*` events) to your channels |

## Offboarding

- **A repository:** retire its pipeline (pipeline sheet › **Retire**). History
  stays. A recreated repository under the same name can report only after the
  old pipeline is retired.
- **An organization:** delete (or disable) its trust configuration, which
  revokes its pipelines and stops running jobs' upload tokens. Then remove the
  GitHub installation or the GitLab connection under **Pull request feedback**.
