---
title: User guide
nav_order: 7
has_children: true
permalink: /user-guide/
---

# User guide

This guide is for the people who work in the OpenCTEM web console every day:
security analysts, engineers, team leads and organization owners. It explains
what each part of the console does and how to do the tasks you will actually
do, step by step.

Coming from the earlier look of the console? Start with
[What changed in the new interface](new-interface.md).

Installing, configuring or operating the platform is covered in
[Install](../install/index.md), [Configuration](../configuration/index.md) and
[Operations](../operations/index.md). Scanning infrastructure (sensors, scan
zones) is covered in [Sensors](../sensors/index.md) and
[Scanning](../scanning/index.md).

## The mental model: the CTEM loop

OpenCTEM is organized around **Continuous Threat Exposure Management (CTEM)**, a
repeatable five-stage loop. The left sidebar follows that loop from top to
bottom, and so does this guide.

```mermaid
flowchart LR
    S["<b>Scoping</b><br/>what is in scope,<br/>what matters<br/><br/>Overview, Cycles,<br/>Business context,<br/>Scope, Threat model"]
    D["<b>Discovery</b><br/>assets, exposures,<br/>findings<br/><br/>Scans, Sensors, CI/CD,<br/>Attack surface, Assets,<br/>Exposures, Credential leaks,<br/>Components"]
    P["<b>Prioritization</b><br/>rank by real risk<br/><br/>Attack paths, Threat intel,<br/>Emerging threats, Indicators, Detections,<br/>Business impact,<br/>Compensating controls,<br/>Priority rules"]
    V["<b>Validation</b><br/>is it really<br/>exploitable?<br/><br/>Overview,<br/>Attack simulation,<br/>Control testing,<br/>Retest queue, ATT&CK coverage"]
    M["<b>Mobilization</b><br/>fix it, track it,<br/>enforce SLAs<br/><br/>Remediation,<br/>SLA compliance,<br/>Exceptions, Automations"]
    S --> D --> P --> V --> M
    M -->|"lessons and<br/>scope refinement"| S
    I["<b>Insights</b>: Program health, Data quality, Executive summary,<br/>CTEM maturity, Reports, Compliance"]
    M ~~~ I
```

Each box lists the sidebar entries of that stage. **Findings**,
**Vulnerabilities**, **Approvals**, **Ready to close** and
[**Campaigns**](campaigns.md) sit at the top of the sidebar, next to the
dashboard and **My work**, because every stage uses them.

| Stage | Goal | Chapter |
|---|---|---|
| **Scoping** | Decide what is in scope and attach business context | [Scoping](03-scoping.md) |
| **Discovery** | Find assets and the exposures on them | [Discovery and the asset inventory](04-discovery.md), [Asset duplicates and merge](asset-duplicates.md), [Asset owners and assignment rules](asset-owners.md), [Scan profiles, windows and approvals](scan-profiles-windows-approvals.md), [Exploration](exploration.md), [Exposures and findings](05-exposures-and-findings.md), [The vulnerabilities list](vulnerabilities.md), [Known false positives](known-false-positives.md), [Closing findings](closing-findings.md), [Stop using a source](stop-using-a-source.md), [AI suggestions and approval](ai-suggestions-and-approval.md) |
| **Prioritization** | Rank what to fix first | [Prioritization](06-prioritization.md), [Emerging threats](emerging-threats.md) |
| **Validation** | Prove that exposures are real and that fixes and controls work | [Validation](07-validation.md) |
| **Mobilization** | Drive remediation to closure and automate the routine | [Mobilization](08-mobilization.md), [Exceptions](exceptions.md) |

You run the loop as **CTEM cycles**: time-boxed passes with a written charter and
a frozen scope, so every round is measurable and each one learns from the last.
That is the most important workflow in the product; it is covered first in
[Scoping](03-scoping.md#ctem-cycles-start-here).

## Chapters

- [What changed in the new interface](new-interface.md): what moved and what
  works differently in the console's new look.

1. [Getting started and the dashboard](01-getting-started.md): sign in
   (password, two-factor, SSO), choose an organization, accept an invitation, the
   dashboard, notifications and your own account.
2. [Team and access](02-team-and-access.md): members and invitations, roles and
   permissions, teams (data scope) and assignment rules, sign-in policy, SCIM,
   API keys, outside AI apps (MCP) and the audit log.
3. [Scoping](03-scoping.md): CTEM cycles, business context (crown jewels,
   services, business units), the scan scope, the threat model.
4. [Discovery and the asset inventory](04-discovery.md): scans, scan runs and
   scan workflows, sensors, CI/CD, the attack surface, the asset inventory,
   credential leaks and software components (SBOM).
   [Asset duplicates and merge](asset-duplicates.md): how possible duplicates
   are found, merge or keep them separate, and what a merge keeps.
   [Asset owners and assignment rules](asset-owners.md): owner types, set
   owners one by one or in bulk, direct access grants, and rules that route new
   findings to teams.
   [Scan profiles, windows and approvals](scan-profiles-windows-approvals.md):
   pass/fail rules, when scans may run, which scans need a person, and what a
   held scan shows.
   [Import with the `openctem` CLI](openctem-cli.md): import the output of a
   tool you ran yourself.
   [Exploration](exploration.md): the next steps the platform plans to learn
   more about an asset, and how to approve, dismiss or ask for one.
5. [Exposures and findings](05-exposures-and-findings.md): the findings
   workbench, triage, approvals, re-verification and the exposure views.
   [Tags](tags.md): label assets and use the labels across the product.
   [The vulnerabilities list](vulnerabilities.md): one row per CVE across your
   assets, saved views, and actions on many vulnerabilities at once.
   [Vulnerability matching](vulnerability-matching.md): how the software your
   assets run becomes findings, and which matches the platform keeps.
   [Known false positives](known-false-positives.md): how a decision is
   requested, approved, kept across scanners and re-opened.
   [Closing findings](closing-findings.md): when a scan may close a finding, the
   closing modes, and the Ready to close and Recently auto-closed lists.
   [Stop using a source](stop-using-a-source.md): refuse a source's data and
   archive the findings only it reported, with a preview, and undo it exactly.
   [Import any CSV, JSON or XML with a mapping](import-mappings.md): describe a
   file once, then import it as findings from the console, the API or a pipeline.
   [AI suggestions and approval](ai-suggestions-and-approval.md): what AI triage
   shows, what an AI agent may change, and why risk-lowering needs a person.
   [AI agents](ai-agents.md), [knowledge sources](ai-knowledge-sources.md), [Ask](ask.md), [AI use cases](ai-use-cases.md) and
   [AI data masking](ai-data-masking.md), [AI check of many findings](ai-check.md): the Settings pages that decide who may
   act on findings as an AI agent, what applies on its own and what the model is
   shown.
6. [Prioritization](06-prioritization.md): priority classes, exposure chains and
   attack paths, threat intelligence, business impact, compensating controls,
   priority rules and risk scoring.
   [Emerging threats](emerging-threats.md): alerts when a new or newly exploited
   vulnerability matches software you run.
7. [Validation](07-validation.md): automated re-verification, pentest
   campaigns, the retest queue, ATT&CK coverage, attack simulation and control
   testing.
8. [Mobilization](08-mobilization.md): remediation tasks and campaigns, solution
   families, tickets, SLA policies and compliance, exceptions and automations.
   [Exceptions](exceptions.md): ask for, approve, end and delete a suppression
   rule, and what it does to the findings it matches.
9. [Insights and reports](09-insights-and-reports.md): program health, data
   quality, executive summary, CTEM maturity, reports and compliance.
10. [Settings and integrations](10-settings-and-integrations.md): the settings
    area, organization settings, modules, policies, scanning settings and
    integrations.
    [Connect Jira](connect-jira.md): connect a Jira Cloud site, choose when
    tickets are filed and keep statuses in step.
    [Groups that update themselves](groups-that-update-themselves.md): asset
    groups filled by a rule, a pasted list or picked assets.
11. [Platform administration](11-platform-administration.md): the platform
    console for platform administrators.
12. [Connect an AI assistant](12-connect-an-ai-assistant.md): let an AI
    assistant work with your organization's data, as you, within your
    organization's policy. Then see [what your AI app can do](what-your-ai-app-can-do.md).

## Things worth knowing up front

- **Confirming your identity.** This guide says where an action needs a recent
  sign-in or asks you to confirm your identity. A small core of actions always asks.
  The others ask only when your organization turned that on: see
  [Re-verification policy](../identity/two-factor.md#re-verification-policy).
- **Your organization is isolated.** Everything you see and do is scoped to the
  organization you are working in. You can belong to several and switch between
  them.
- **What you can do depends on your roles.** Access is allow-only: your
  abilities are the union of the permissions your roles grant. If a button is
  missing or disabled, you most likely lack the permission (hover a disabled
  control: it usually says why).
- **What you can see depends on your teams.** Members who are in no team see no
  assets or findings until an administrator adds them to a team or grants them
  an asset. Owners, admins and roles with full data access see everything. See
  [Team and access](02-team-and-access.md#teams-and-assignment-rules).
- **What appears in the sidebar depends on modules.** If a whole area is missing,
  its module is turned off under
  [Organization settings › Organization › Modules](10-settings-and-integrations.md#modules).
- **Most assets come from scans and integrations.** You enrich them with
  context: criticality, owner, business unit, crown-jewel status.
- **Sensitive actions can need a second person.** Accepting a risk and marking a
  finding a false positive go through an approval request at the level your
  organization sets under **Organization settings > Organization > Approval rules**; until it chooses,
  one person with the approve permission decides.
  Verifying a fix is a separate permission from triaging it.
- **Lists start empty.** Until the first scan or import, most data pages show an
  honest empty state with a suggested next step, not sample numbers.
