---
title: Quickstart (5 minutes)
parent: CI/CD integration
grand_parent: Scanning
nav_order: 1
---

# CI/CD quickstart: connect a pipeline
{: .no_toc }

See how it works: [CI runner identity and upload](../how-it-works/integrations/ci-runner.md).

This page connects one GitHub Actions or GitLab CI pipeline to OpenCTEM. The
pipeline scans code, dependencies, secrets and infrastructure-as-code on
every push and pull request. It reports with its own short-lived OIDC
identity, so nothing secret goes into CI, and it fails when the CI gate does.

1. TOC
{:toc}

```mermaid
flowchart LR
  a[1. Pick the CI system] --> b[2. Name the organization<br/>and default branch]
  b --> c[3. Copy the snippet<br/>into the repository]
  c --> d[4. Push or open a PR:<br/>first run arrives]
  d --> e[5. Make the check required]
```

## What you need

- An OpenCTEM account with `scans:ci:write` (owners and administrators).
- A repository on github.com, or on GitLab (gitlab.com or self-managed), where
  you can add a workflow file. For GitHub Enterprise Server, or an enterprise
  with its own token issuer, choose **Fill in every rule yourself** on the
  first step of the wizard
  ([Organization rollout](ci-rollout.md#github-enterprise)).
- The platform URL as the CI runners reach it, for example
  `https://openctem.example.com`. The runners need outbound HTTPS to it.

## 1. Open the wizard

Open **Discovery › CI/CD**. **Connect a CI provider** is in the page header, on
every tab, and on the empty **Connections** tab of a new organization. The
wizard has four steps: **Provider**, **Projects**, **Pipeline** and **First
job**. On **Provider**, choose the **CI system**.

![Step 1 of Connect a CI provider: choose GitLab CI, GitHub Actions, Azure Pipelines, Bitbucket Pipelines, CircleCI or Jenkins]({{ site.baseurl }}/assets/images/scanning/ci/ci-wizard-1-provider.png)

## 2. Say which projects may send results

For GitHub, enter the **Organizations or owners** whose pipelines may report,
comma separated; if the GitHub App is installed, its organizations are offered.
Choose **Which branches** may report (**Every branch, merge requests included** or
**Only the default branch**) and set the **Default branch**: pushes to it are scanned in full and become the
baseline that pull requests are compared with.

![Step 2, Projects: the organization example-labs, the GitHub App installation and which branches may report]({{ site.baseurl }}/assets/images/scanning/ci/ci-wizard-2-organization.png)

For GitLab, leave **Your GitLab address** empty for gitlab.com, or enter the
address of a self-managed GitLab exactly as its tokens carry it (https, no
trailing slash). Then choose **Which projects may send results** (**Every project
in these groups, subgroups included**, **Projects directly in these groups** or
**Only these projects**) and **Which branches** (**Every branch, merge requests
included** by default for GitLab, **Only the default branch**, or
**Only protected branches and tags (safest)**).

If OpenCTEM uses a certificate from a private authority, add a group variable
`SSL_CERT_FILE` of type **File** with that authority and the public roots, or the first
pipeline fails. From v0.36.3 the snippet step names it.

**Connect** saves the trust configuration (it asks for your second factor when
your organization re-verifies
[sensitive actions](ci-integration.md#who-sees-what)). If a trust configuration already admits these organizations, the
wizard reuses it and shows its snippet: running the wizard again never creates
a duplicate.

## 3. Add the pipeline snippet to the repository

The snippet has your platform URL and organization id filled in. Its jobs ask
for a token whose audience is `openctem:tenant:<organization id>`, so a token
made for your organization is useless to any other.

![Step 3, Pipeline: the GitHub Actions workflow to save as .github/workflows/openctem.yml]({{ site.baseurl }}/assets/images/scanning/ci/ci-wizard-3-snippet.png)


### GitHub Actions

Save as `.github/workflows/openctem.yml`:

```yaml
name: OpenCTEM
on:
  pull_request:
  push:
    branches: [main]

jobs:
  openctem:
    uses: openctemio/ci/.github/workflows/scan.yml@{{ site.data.versions.ci }}
    with:
      capabilities: sast,sca,secrets,iac
      api-url: https://openctem.example.com
      tenant-id: <organization id>
    permissions:
      contents: read
      id-token: write          # the job asks GitHub for an OIDC token; no stored secret
      security-events: write   # the workflow's scan job asks for it
```

Grant all three permissions. The reusable workflow's scan job asks for
`security-events: write` even when `upload-sarif` is off, and GitHub refuses
to start a called job that asks for more than its caller grants. If the
console's snippet lacks the line, add it.

### GitLab CI

Add to `.gitlab-ci.yml` (the scan jobs run in the `test` stage, the gate job in `.post`):

```yaml
include:
  - remote: https://raw.githubusercontent.com/openctemio/ci/{{ site.data.versions.ci }}/gitlab/templates/all.yml

variables:
  OPENCTEM_API_URL: https://openctem.example.com
  OPENCTEM_TENANT_ID: <organization id> # jobs use their ID token; no stored secret
```

Pin the release (or its commit) as shown, never a branch such as `main`. The
platform refuses a release older than {{ site.data.versions.min_ci }} with `RUNNER_OUTDATED`. See [Reference](ci-reference.md#versions-to-pin).

## 4. Push and watch the first run

After adding the snippet, click **I added it**. Push a commit to the default
branch, or open a pull request. The wizard shows **Waiting for the first job…**
and then **First run received from** your repository. **Open the run** shows the
findings and the verdict.

![Step 4, First job: waiting for the first job]({{ site.baseurl }}/assets/images/scanning/ci/ci-wizard-4-waiting.png)

Run the pipeline once on the default branch first. Until that branch has been
scanned, every finding on a pull request counts as new.

If the wizard says **A pipeline was refused**, it shows the rule that refused
the pipeline and how to fix it. **CI/CD › Connections** shows, for each
configuration, its refused jobs of the last 7 days, with a one-click fix where
there is one (for example **Allow branch** or **Add this pipeline file**). Every code is listed in
[Troubleshooting](ci-troubleshooting.md).

## 5. Make the check required

1. Under **CI/CD › Pull request feedback**, install the GitHub App, or
   connect the GitLab group with a group access token
   ([details](ci-integration.md#connect-github-and-gitlab)).
2. In the repository's branch protection (or ruleset), require the
   **OpenCTEM gate** check, and set its expected source to the OpenCTEM app.
   Any other source, such as a workflow's own token, could post a check with
   the same name.

## Next

- The gate starts in **Warn** mode; switch it to **Enforce** when teams are used to it:
  [Gate policies](ci-policies.md). A repository you switch blocks alone; the
  others keep warning.
- Admit only your central workflow, and leave fork pull requests off:
  [Organization rollout](ci-rollout.md).
- Show developers how to read a blocked pull request:
  [Understand a blocked pull request](ci-blocked-pr.md).
