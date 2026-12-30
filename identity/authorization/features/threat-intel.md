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
| `findings:remediation:write` | Owner, Administrator, Member, Remediation lead, Security analyst, Security lead, Application security engineer, Remediation lead |
| `findings:triage` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Bug hunter, Bug-bounty triager, Threat intelligence analyst |
| `findings:vulnerabilities:read` | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| `threat_intel:read` | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| `threat_intel:write` | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/emerging-threats` | `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/emerging-threats/{id}` | `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/emerging-threats/{id}/response` | `findings:remediation:write`, `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Remediation lead, Security analyst, Security lead, Application security engineer, Remediation lead |
| POST | `/api/v1/emerging-threats/{id}/response` | `findings:remediation:write`, `findings:vulnerabilities:read` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Remediation lead, Security analyst, Security lead, Application security engineer, Remediation lead |
| POST | `/api/v1/emerging-threats/{id}/state` | `findings:triage` | scoped: emerging-threat alerts: listed and read only when an asset of the alert is in the caller's data scope (404 otherwise), counts, assets and findings in scope; not affected needs every asset in scope |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Bug hunter, Bug-bounty triager, Threat intelligence analyst |
| GET | `/api/v1/iocs` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| POST | `/api/v1/iocs` | `threat_intel:write` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| GET | `/api/v1/iocs/matches` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| DELETE | `/api/v1/iocs/{id}` | `threat_intel:write` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| GET | `/api/v1/iocs/{id}` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| GET | `/api/v1/iocs/{id}/matches` | `threat_intel:read` | gap: §1.3 IOC matches (L-18) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| GET | `/api/v1/threat-actors` | `threat_intel:read` | system: threat actor catalog |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| POST | `/api/v1/threat-actors` | `threat_intel:write` | system: threat actor catalog |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| DELETE | `/api/v1/threat-actors/{id}` | `threat_intel:write` | system: threat actor catalog |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| GET | `/api/v1/threat-actors/{id}` | `threat_intel:read` | system: threat actor catalog |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Tester, Program owner, Threat intelligence analyst, Detection engineer, Validation lead |
| POST | `/api/v1/threat-intel/enrich` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/enrich/{cveId}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/epss/stats` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/epss/{cveId}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/freshness` | no permission: auth-only, platform-wide state: whether the platform's vulnerability data is current and since when (the stale-data banner every signed-in user sees); no organization data, answered from one cached platform setting | system: global EPSS/KEV feeds |  | see Requires |
| GET | `/api/v1/threat-intel/kev/stats` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/kev/{cveId}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/stats` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/sync` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/threat-intel/sync/{source}` | `findings:vulnerabilities:read` | system: global EPSS/KEV feeds |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
