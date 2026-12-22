---
title: Works with
parent: Overview
nav_order: 1.5
description: Everything OpenCTEM connects to today, in one place, from import formats and scanners to CI systems, tickets, chat, sign-in, AI and ways to install.
---

# Works with
{: .no_toc }

What OpenCTEM {{ site.data.versions.platform }} connects to, each with the page that has the steps.
If something is not on this page, assume it is not supported.

1. TOC
{:toc}

## Results of your scanners

**26 file formats.** Upload a file in the console, with the
[`openctem` command](../user-guide/openctem-cli.md) or over the [API](../api/ingest.md#upload-a-report-another-tool-exported).
OpenCTEM finds out the format itself (except for bug bounty CSV files) and shows a preview first.

| Kind | Formats |
|---|---|
| Vulnerability scanners | Nessus, Qualys, Vuls, Nuclei, ZAP |
| Discovery and web | Nmap, testssl.sh, ffuf, Arjun, S3Scanner, reconFTW |
| Code and dependencies | SARIF, Semgrep, Opengrep, Trivy, Grype, OSV-Scanner |
| Secrets | Gitleaks, Betterleaks |
| SBOM and advisories | CycloneDX, SPDX, CSAF, OpenVEX |
| Other | CTIS, DefectDojo Generic Findings, bug bounty reports |

- **Any other CSV, JSON or XML file:** describe it once with an
  [import mapping](../user-guide/import-mappings.md).
- **Burp Suite** results go into a [pentest campaign](../user-guide/07-validation.md), as drafts.
- **Tenable.sc** (Beta): a [connector](../sensors/connector-tenable.md) brings in findings and can
  start scans.
- **DefectDojo:** findings can be pulled in. The connection is made over the API.

## Scanning tools

Your [sensors](../sensors/index.md) run these [tools](../scanning/tools.md) for you:

| Finds | Tool |
|---|---|
| Subdomains and DNS records | subfinder, dnsx |
| Domain registration and network owner | built in |
| Live hosts and open ports | naabu |
| Web services, certificates, technologies, page changes | httpx |
| Pages and hidden paths | katana, built-in path discovery |
| Vulnerabilities, subdomain takeover | nuclei |
| Screenshots | webshot, in the browser image |
| Problems in code, dependencies, infrastructure code, images, and secrets | Opengrep, Semgrep, Trivy, Betterleaks, each in its own image |

You can add [your own rules](../scanning/tools.md#custom-templates) and
[your own tools](../developers/tool-authoring.md). A sensor runs with Docker, on Kubernetes, or as a
program on Linux, macOS and Windows; on macOS and Windows it
[refuses some tools](../sensors/deploy-binary.md).

## Inventory

- **Code hosts:** GitHub, GitLab, Bitbucket and Azure DevOps, to
  [import repositories](../user-guide/10-settings-and-integrations.md#source-control).
- **Systems you run:** VMware vCenter, Active Directory or LDAP, Google Cloud DNS, Splunk and PRTG,
  with the [asset collector](../sensors/asset-collector.md). Its image is private: ask for access.

## CI systems

A pipeline proves who it is with a short-lived token of the CI system, so
[nothing secret is stored](../scanning/ci-integration.md) in it.

| CI system | Scans and gate | Check and comment on the pull request |
|---|---|---|
| GitHub Actions, GitLab CI | yes | yes |
| Azure Pipelines, Bitbucket Pipelines, CircleCI, Jenkins (with its OIDC plugin) | yes | no |

## Tickets

| Tracker | What works |
|---|---|
| [Jira Cloud](../user-guide/connect-jira.md) | Tickets, epics, field mapping, routing, status both ways. Creating tickets needs v0.35.1 or later |
| [GitHub Issues](../how-it-works/remediation/tickets.md) | Issues and status both ways. Issues are created by an automation or over the API |

## Messages and events

[Notification channels](../configuration/notifications.md): e-mail, Slack, Microsoft Teams, Telegram,
Discord, Mattermost and signed webhooks. [Splunk](../user-guide/10-settings-and-integrations.md#event-forwarding)
receives events. For Teams with v0.35.0, use the
[channel's e-mail address](../install/accounts-and-rights.md#teams-slack-and-telegram).

## Sign-in

| For | Works with |
|---|---|
| Members of one organization | [OpenID Connect](../identity/sso-oidc.md) with Microsoft Entra ID, Okta or Google Workspace; [SAML 2.0](../identity/sso-saml.md) with any provider |
| Everybody on the installation | [Sign-in with](../identity/social-login.md) Google, GitHub or Microsoft |
| Users and groups from your directory | [SCIM 2.0](../identity/scim.md), with steps for Entra ID and Okta |
| Second step | [Authenticator apps](../identity/two-factor.md). Security keys and passkeys work for platform administrators only |

## AI

AI is off until you turn it on.

- **Language models for the built-in AI agents:** Anthropic Claude, OpenAI, Google Gemini, or any
  server that speaks the OpenAI API, such as Azure OpenAI, vLLM, Ollama, LM Studio, LiteLLM and
  OpenRouter. A model in your own network is set by a
  [platform administrator](../console/settings.md#ai-provider); a server an
  [organization sets for itself](../user-guide/10-settings-and-integrations.md#ai) needs a public
  `https` address.
- **Your own AI agents, over MCP:** Claude, Claude Code, Codex CLI, Gemini CLI, VS Code, Cursor and
  [other MCP clients](../user-guide/12-connect-an-ai-assistant.md).

## Ways to install

[Docker Compose, one container, Kubernetes with Helm, Ansible, or programs under systemd](../install/index.md#choose-a-deployment),
for amd64 and arm64, also [without internet access](../airgap/index.md). Files go to a local disk or
[S3-compatible storage](../configuration/file-storage.md).

## Not supported today

- **Tickets** in GitLab, Azure DevOps or any tracker not listed above, and Jira Data Center.
- **Reading your cloud accounts** (AWS, Azure, Google Cloud) to build the inventory.
- **Alerts from a SIEM or EDR** coming in. Events go out to Splunk only.
- **Changing data with an API key.** Keys read data, or only send scan reports.

For a tool that is not listed, a [signed webhook](../api/webhooks.md) can carry the events, and an
import mapping can read its export.
