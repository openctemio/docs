---
title: Gate policies
parent: CI/CD integration
grand_parent: Scanning
nav_order: 3
---

# Gate policies
{: .no_toc }

See how it works: [CI policy gate and break-glass](../how-it-works/integrations/ci-policy-gate.md).

For AppSec admins: what fails a pipeline, how a policy is chosen, and how to
change it safely. Open **CI/CD** and the **Gate** tab (section **Gate policy**).

Changing gate policies and expected scans needs `scans:ci:policy`. Owners and
administrators have it, and so does the **AppSec engineer** role template, so
an AppSec team can run the gate without being administrators.

1. TOC
{:toc}

![The Gate policy tab: the always-on rules, the organization policy and a repository policy in warn mode]({{ site.baseurl }}/assets/images/scanning/ci/ci-gate-policy.png)
*Figure: Gate policies of example-corp.*

## Always on

Whatever the policy says:

- a committed secret that the change adds fails the run. While a secret is
  open on the baseline branch, every default-branch run fails too, unless you
  turn off **Secrets in the baseline still block default-branch runs** in
  the policy (it is on by default). A secret known to be dead, or matched only by a heuristic rule,
  does not block and follows the policy like any finding;
- false positives, duplicates and approved suppression rules are honored, and
  accepted risks until their end date (see [below](#accepted-risk-ends));
- from v0.36.4 a suppression rule covers a finding only when as many people approved
  it as your [approval levels](../user-guide/exceptions.md#when-the-approval-level-is-raised)
  ask now for a finding this serious. Otherwise the finding counts;
- a scanner that fails to run fails the run;
- a repository that is **expected** to report a capability fails a run that
  does not report it (see [Expected scans](#expected-scans)).

## Which policy applies

The policy of a repository is built one setting at a time, from the top:

1. The built-in default: warn, high and above, new findings only, KEV reported.
2. The organization policy, for each setting it sets.
3. The business unit policies of the repository. When several set the same
   setting, the strictest value wins.
4. The repository's own policy, for each setting it sets, while it is active.
   A repository policy can have an end date; after it, the repository falls
   back to the layers above.

An organization or business unit policy can **lock** a setting. A business
unit or repository value that would loosen a locked setting is dropped, and
it has no effect. A repository policy does not replace the
whole policy: a setting it does not set keeps the value from above.

Last, if the policy allows the repository's `.openctem.yml`, its values that
are stricter apply ([A repository's own file](#a-repositorys-own-file)).

## Settings

The built-in policy, used when no policy of yours is saved, **warns**:
the run reports what would fail (new findings of high severity and above, KEV,
live secrets) and passes. Every reason is still shown in the verdict, the job log
and the pull request feedback, and the Gate tab says that pipelines are not
failed yet and how to fail them. Turning blocking on for one
repository or business unit blocks only that scope; other repositories keep
warning. Only organizations whose pipelines the built-in policy already failed
before v0.33.1 keep enforce. A saved mode
(organization, business unit or repository) always wins, and blocking stays off
unless your organization turns it on. To fail pipelines, choose **Set policy**
and mode **Enforce**.

| Setting | Values | Default |
|---|---|---|
| Mode | **Enforce** (fail the run) or **Warn** (report what would fail and pass) | Warn (see above) |
| Fail on severity | critical, high, medium, low, or none (only secrets, KEV and EPSS fail) | high and above |
| New findings only | Only findings the change introduced count, compared with the target branch | On |
| Known exploited (KEV) fails | A vulnerability on the CISA KEV list fails, whatever its severity | On |
| EPSS threshold | 0 to 1; a vulnerability at or above it fails | Off |
| Block only when a fix exists | A dependency or image vulnerability with no known fix does not block. From v0.36.3 a fix is a newer version named by the scanner, the CVE catalog or the upgrade advice, and the job log says "not known" when there is none. KEV still fails; code, secret and IaC findings are not affected | Off |
| Fail the job when the platform cannot be reached | From v0.36.1. An outage stops merges instead of only warning, where the mode is **Enforce** ([below](#when-the-platform-cannot-be-reached)) | Off |

The dialog also holds the [gate baseline](ci-integration.md#the-gate-baseline)
settings (record it on the first run, grace days, secrets in the baseline) and
the locks.

The API also takes per-capability and per-rule modes (block, comment,
monitor), `allow_repo_policy` and `enabled`
(`PATCH /api/v1/ci/gate-policies/{id}`). The console does not edit them yet.

## When the platform cannot be reached

By default an outage never fails a build: the job passes with a warning that
nothing was judged. From v0.36.1, turn on **Fail the job when the platform
cannot be reached** if nothing may merge unjudged. It can be set for the
organization, a business unit or one repository, and locked like the other
settings.

- It works only in **Enforce** mode. In **Warn** the job still passes.
- The job ends with exit code `2` and says that the platform could not be
  reached. A gate that fails on findings stays exit code `1`.
- `OPENCTEM_ON_UPLOAD_ERROR: warn` in a pipeline does not turn it off.
- The runner needs a release newer than v0.7.1. No such release exists yet, so
  set `OPENCTEM_ON_UPLOAD_ERROR: fail` in the pipeline for now. An older runner
  keeps passing with the warning.
- The job learns the setting when it signs in. A job that cannot sign in at all
  still passes: set `OPENCTEM_ON_UPLOAD_ERROR: fail` in that pipeline for this
  case.

## Suggested policies

When you add a repository or business unit policy, the form opens with a short
list of suggestions on top. They appear when the organization's policy lets
more through than failing on high and above and on known exploited
vulnerabilities. Each reads "Tighten: ...", starts with the repositories that
have the most open critical or high findings and no policy of their own, and
counts only the findings you may see. **Use** fills the form; nothing is saved
until you save it. When the organization's policy is already as strict,
nothing is suggested.

## Change a policy safely

```mermaid
flowchart TD
  edit([Edit or add a policy]) --> warn{New or risky?}
  warn -->|yes| w[Save it in Warn mode first:<br/>runs show 'would fail' and pass]
  w --> watch[Watch the runs for a few days]
  watch --> enf[Switch to Enforce]
  warn -->|no| save[Save]
  enf --> save
  save --> loosen{Does the change loosen the gate?}
  loosen -->|no| ok[Saved and audited]
  loosen -->|yes| step[Reason, and your second factor<br/>if the organization asks for it]
  step --> alert[Saved, audited, and every administrator is notified]
```

- **Loosening** means: enforce to warn, a higher severity threshold, turning
  on "new findings only", turning KEV off, turning on "block only when a fix
  exists", clearing or raising the EPSS threshold, a weaker capability or rule
  mode, or disabling or deleting a policy so that a looser one applies.
- A repository policy can be created, changed or deleted only for a
  repository in your access.

![The Edit gate policy dialog: mode, severity, EPSS, new findings only, KEV, fixable only, the baseline settings and the locks for business units and repositories]({{ site.baseurl }}/assets/images/scanning/ci/ci-gate-policy-edit.png)

## Expected scans

On the **Coverage** tab, **Expect** marks the capabilities a repository
must report: sast, sca, secrets, iac, or all four (an expectation that names
none means all four). Setting it needs `scans:ci:policy`. Each CI run of an expected
repository must report every expected capability. A run that reports no tool
for one fails with **Expected scan missing**. A pull request that edits its
pipeline to drop a scanner therefore cannot pass on silence. Coverage also
alerts when an expected repository stops being scanned.

From v0.36.4 a scan counts for what it did, not for what its tool could do. A job
that only scanned infrastructure code is no dependency scan, even when the same
tool can do both. An expected scan that no job of the shared run did fails with
**Expected scan missing**, so a project can turn red after the upgrade: add the
missing job, or take the scan off the expected ones. Uploaded files that do not
name their scan, and jobs that report in runs of their own, get the note
**Expected scan not seen**, which never fails the run.

The tools a run reports are self-declared, so this cannot prove that a scan
really ran. It closes the "report nothing" path.

## Accepted risk ends

Every accepted risk has an end date. A request names it, 90 days ahead
unless set, at most a year. A risk accepted through an accepted-risk
suppression rule takes the rule's expiry. When the date passes, the gate
counts the finding again, so a pipeline that passed because of it can fail.
Renew the acceptance before then if the risk still holds. See
[Known false positives](../user-guide/known-false-positives.md).

## A repository's own file

A repository can make the gate **stricter** for itself, and request
exceptions, with `.openctem.yml` at its root:

```yaml
gate:
  fail_on_severity: medium      # critical | high | medium | low
  new_findings_only: false
  fail_on_kev: true
  epss_threshold: 0.2
  block_rules:                  # at most 100
    - go.lang.security.audit.crypto.math_random
  exceptions:                   # at most 20; each becomes a pending request
    - rule_id: python.lang.security.audit.md5-used
      path: app/util.py
      reason: MD5 is used for a cache key, not for security
      expires: 2026-12-31       # at most 90 days ahead
```

A value applies only when it is stricter than the policy. The file can never
make a finding pass. A policy with `allow_repo_policy` off ignores the file.

An exception becomes a **pending suppression request** only from a run on
the default branch, of a commit the CI provider signed, and never from a fork:
the file there has been reviewed and merged. It is sent once per rule and
path, and changes nothing until an administrator approves it. Inline ignore
comments and `.semgrepignore` patterns become requests the same way
([Reference](ci-reference.md#what-a-scan-does-not-read)).
