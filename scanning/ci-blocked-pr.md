---
title: Understand a blocked pull request
parent: CI/CD integration
grand_parent: Scanning
nav_order: 2
---

# Understand a blocked pull request
{: .no_toc }

See how it works: [CI policy gate and break-glass](../how-it-works/integrations/ci-policy-gate.md).

For developers: what the **OpenCTEM gate** check means, how to see why it
failed, and what to do next.

1. TOC
{:toc}

## What you see on the pull request

- **One check**, **OpenCTEM gate** (GitHub), or a commit status of the same
  name (GitLab). It succeeds or fails. It is neutral when the gate would fail
  but runs in warn mode or under a break-glass. It asks for action when a
  scanner failed and the run could not be judged.
- **One comment** that the platform keeps up to date. It lists the findings
  this change **introduced** that must be fixed first, then the other new
  ones: what each one is, where it is, how to fix it and a link to it. Older
  problems that do not fail the check are one line with their number. A value
  that looks like a credential is hidden. On a **public repository** the comment, the check and the
  job log give details only of problems this change adds; older ones are a
  count and a link to the console. A repository whose visibility the CI system
  does not state counts as public: Azure Pipelines, CircleCI, Bitbucket and Jenkins.
  When a GitHub repository becomes public, later runs rewrite the older
  comments on its open pull requests. On GitLab, older merge request comments
  are usually not rewritten: check them and edit or delete them by hand.
- **Details** on the check opens the run in the console.

The comment never notifies anybody: scanner text is escaped, so a finding
title with an at sign (`@all`) mentions nobody, and `%`, `$` and `:` cannot
start a milestone, snippet, math or emoji reference or a scheme link. A pull request that is closed, merged or locked
gets no comment (the check or commit status is still set, and the run says why
the comment was skipped). When the code host refuses the status, check or
note, the run's feedback state says what to change: an expired or revoked
GitLab token, the `api` scope and Developer role a GitLab group access token
needs, a project outside the connected group, or the GitHub App permissions
(Checks and Pull requests: write). Rate limits and server errors are retried
with backoff.

## Read the run

The run sheet shows the verdict, the policy that applied, how many findings
were judged (new, already on the target branch, accepted) and each blocking
reason. When a judged run closed no finding, the sheet says why and what to do
next.

![A failed run of example-corp/payments-api on feature/refund-flow: two blocking findings, a committed AWS key and an SQL query built from user input]({{ site.baseurl }}/assets/images/scanning/ci/ci-run-blocked.png)
*Figure: A failed run. Two of five findings are new and block. Three were already on `main`.*

If the sheet says **This run is not available to you**, the run's repository
is not in your access. The pull request comment still lists what this change
added that blocks it.
You see the runs of the repositories your team owns: ask an administrator to
assign the repository to your team.
A role with the permission **View CI Runs Only** is enough to open the
runs of your repositories and read why each one failed.

## Why it failed

| Reason | Means | Usual fix |
|---|---|---|
| Secret | The change adds a committed credential | Remove it from the code **and rotate it**: it is in the history |
| Secret already on the default branch | A secret that is open on the default branch. On a pull request this is a note, not a block; it blocks default-branch runs | Rotate it and close the finding |
| Known exploited | A dependency vulnerability on the CISA KEV list | Upgrade the dependency |
| EPSS | A vulnerability at or above the policy's exploit-probability threshold | Upgrade the dependency |
| Severity | A new finding at or above the policy's severity | Fix the code or upgrade |
| Scan failure | A scanner failed to run or to report: the run cannot be judged | Re-run; see the job log |
| Expected scan missing | The repository must report this capability (for example SAST) and the run did not, often because the pipeline was edited. Another scan with the same tool does not count | Restore the scan in the pipeline |
| No baseline | The target branch was never scanned, so every finding counts as new (a note) | Run the pipeline once on the target branch |
| Scan did not reach the platform | The job reported that a scan it ran did not fully reach the platform (it failed, was partial or was not uploaded) | Re-run the job; see the job log |
| Too many findings to judge | The run reported more than 100,000 findings, more than the gate judges. The findings are still stored | Fix or exclude the noisy rule, then re-run |
| Break-glass | An administrator let this commit through (a note) | Nothing; the reason is recorded |

A library takes one line in the job log, the comment and the run: its installed version,
how many vulnerabilities, the worst severity and the version to move to. What the change adds comes
first. When not everything fits, they say how many findings are not shown, how many of them block, and
link to the list. A script that reads one finding for each reason must read `count`.

A finding whose accepted risk has ended counts again under its usual reason.
Fix it, or ask for the acceptance to be renewed.

A finding also counts when its exception was approved by fewer people
than your organization asks now. The message says so without naming the exception:
ask your security team for the missing approval.

**New compared with what?** A pull request into the default branch or a
protected branch is compared with that branch, when the platform can confirm
the base branch (GitHub signs it, GitLab is asked through the connection).
Anything else is compared with the default branch. A branch name such as
`main` or `release/x` alone never makes a branch count.

## Fix it, or ask for an exception

```mermaid
flowchart TD
  blocked([The check failed]) --> open[Open Details: the run sheet]
  open --> what{What blocks it?}
  what -->|a real issue| fix[Fix it and push]
  fix --> rerun[The next run judges the new commit;<br/>the check and comment update]
  what -->|false positive or accepted risk| exc["Request an exception in .openctem.yml<br/>(reason, expiry ≤ 90 days)<br/>and merge it"]
  exc --> approve[AppSec approves the suppression request]
  approve --> rerun
  what -->|urgent release, cannot wait| bg["Ask AppSec for a break-glass<br/>for this exact commit"]
  bg --> rerun2[Re-run the pipeline on that commit:<br/>it passes and the check turns green]
  what -->|scanner failed or expected scan missing| pipe[Fix the pipeline or re-run the job]
  pipe --> rerun
```

### Request an exception from the repository

Add an exception to `.openctem.yml` at the repository root. Once the change
is merged and the pipeline runs on the default branch, the exception becomes
a **pending suppression request** that an administrator approves. The file
can never make a finding pass on its own, and an exception added in the pull
request does not unblock that pull request.

```yaml
gate:
  exceptions:
    - rule_id: python.lang.security.audit.formatted-sql-query
      path: app/reports/legacy.py
      reason: Query string is a constant; tracked in SEC-142
      expires: 2026-12-31
```

The reason must be 10 to 500 characters. The expiry must be at most 90 days
ahead. The same file can make the gate **stricter** for the repository: see
[Gate policies](ci-policies.md#a-repositorys-own-file).

An inline ignore comment (`nosemgrep`, `nosem`, `noopengrep`) or a
`.semgrepignore` entry does not hide a result either. The scanner still
reports it and the gate counts it. From the default branch, each one becomes
a pending suppression request, like an exception in the file.

False positives, duplicates and approved suppressions decided in the console
are always honored. An accepted risk is honored until its end date. The job
leaves results that are already decided out of its log, its SARIF and its
merge request report, so you see only what still needs a decision
([Known false positives](../user-guide/known-false-positives.md)).

### A decision reopens the check

When someone with the right marks a blocking finding as a false positive or
a duplicate, accepts its risk with an end date, or fully approves a
suppression rule, the platform judges the blocked pull request again with
the decisions of now. If nothing else blocks the commit, the **OpenCTEM
gate** check turns green without a new push or a new scan.

- Only decisions open a check. A changed severity, KEV or EPSS value, or a
  re-run of the check, never does by itself.
- A scanner failure, an upload that was not applied or a missing expected
  scan is never cleared by a decision: fix it and re-run the job.
- It covers the open pull request or merge request's current head commit,
  and runs from the last 14 days. A fork or an unverified commit is never
  reopened. A commit whose scan is still running is judged when the scan
  ends.
- On GitHub, **Re-run** on the OpenCTEM gate check asks for the same
  re-judge, with the decisions of now. It needs the GitHub App to be
  subscribed to the **Check run** event
  ([GitHub App permissions](ci-integration.md#github-app-permissions)).
- Each verdict is kept; a re-judge adds a new revision and never rewrites the
  first one.
- A retried gate-only job gets the latest verdict. A retried scan job that
  uploads again is judged fresh with the decisions of now.

Someone with CI settings access can switch this off for the organization
(`reopen_on_decision`, on by default). To protect against a misused account,
more than 20 reopens with a serious blocking reason (a secret, a known
exploited vulnerability or a critical finding) by one person in an hour
pauses that person's reopens: they are held, not dropped, and their
decisions still apply to findings. Owners and administrators are notified
of every serious reopen and every pause, and an owner resumes a paused person
in the CI settings. Reopens that no person asked for (check re-runs) are
limited the same way.

### Ask for a break-glass

For an urgent release, ask someone with `scans:ci:override` to break-glass the
commit ([Break-glass](ci-break-glass.md)). It covers that exact commit for a
limited time. After it is created, **re-run the pipeline on that commit**: the
new run passes and the check turns green.
