---
title: "Threat intelligence permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 24
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Threat intelligence: permissions

EPSS, KEV, threat actors and indicators of compromise.

- **CTEM stages:** prioritization
- **Modules:** `iocs`, `threat_intel` (the routes answer `403 MODULE_NOT_ENABLED` when the module is off)
- **Permissions:** `findings:remediation:write`, `findings:triage`, `findings:vulnerabilities:read`, `threat_intel:read`, `threat_intel:write`

## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.

| Permission | Roles |
|---|---|
| `findings:remediation:write` | Owner, Administrator, Member, Fix lead, Vulnerability manager, Remediation lead |
| `findings:triage` | Owner, Administrator, Member, Security analyst, Vulnerability manager, AppSec engineer, Researcher, Bug-bounty triager, Threat intelligence analyst |
| `findings:vulnerabilities:read` | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| `threat_intel:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| `threat_intel:write` | Owner, Administrator, Threat intelligence analyst |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/emerging-threats` | `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/emerging-threats/{id}` | `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/emerging-threats/{id}/response` | `findings:remediation:write`, `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Fix lead, Vulnerability manager, Remediation lead |
| POST | `/api/v1/emerging-threats/{id}/response` | `findings:remediation:write`, `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Fix lead, Vulnerability manager, Remediation lead |
| POST | `/api/v1/emerging-threats/{id}/state` | `findings:triage` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Security analyst, Vulnerability manager, AppSec engineer, Researcher, Bug-bounty triager, Threat intelligence analyst |
| GET | `/api/v1/iocs` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| POST | `/api/v1/iocs` | `threat_intel:write` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Threat intelligence analyst |
| GET | `/api/v1/iocs/matches` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| DELETE | `/api/v1/iocs/{id}` | `threat_intel:write` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Threat intelligence analyst |
| GET | `/api/v1/iocs/{id}` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| GET | `/api/v1/iocs/{id}/matches` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| GET | `/api/v1/threat-actors` | `threat_intel:read` | system: threat actor catalog |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| POST | `/api/v1/threat-actors` | `threat_intel:write` | system: threat actor catalog |  | Owner, Administrator, Threat intelligence analyst |
| DELETE | `/api/v1/threat-actors/{id}` | `threat_intel:write` | system: threat actor catalog |  | Owner, Administrator, Threat intelligence analyst |
| GET | `/api/v1/threat-actors/{id}` | `threat_intel:read` | system: threat actor catalog |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Validation engineer, Validation lead, Detection engineer, Threat intelligence analyst |
| POST | `/api/v1/threat-intel/enrich` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/enrich/{cveId}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/epss/stats` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/epss/{cveId}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/freshness` | no permission: auth-only, platform-wide state: whether the platform's vulnerability data is current and since when (the stale-data banner every signed-in user sees); no organization data, answered from one cached platform setting | system: global EPSS/KEV feeds |  | see Requires |
| GET | `/api/v1/threat-intel/kev/stats` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/kev/{cveId}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/stats` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/sync` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/threat-intel/sync/{source}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
