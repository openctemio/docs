---
title: "Validation and simulation permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 23
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Validation and simulation: permissions

Exploitability validation, attack simulations and control tests.

- **CTEM stages:** validation
- **Modules:** `attack_simulation`, `control_testing` (the routes answer `403 MODULE_NOT_ENABLED` when the module is off)
- **Permissions:** `findings:read`, `findings:write`, `validation:read`, `validation:write`

## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.

| Permission | Roles |
|---|---|
| `findings:read` | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| `findings:write` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Tester, Bug hunter, Bug-bounty triager, Threat intelligence analyst, Validation lead, Remediation owner, Remediation lead |
| `validation:read` | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| `validation:write` | Owner, Administrator, Member, Tester, Validation lead |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/control-tests` | `validation:read` | config: compensating control tests |  | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| POST | `/api/v1/control-tests` | `validation:write` | config: compensating control tests |  | Owner, Administrator, Member, Tester, Validation lead |
| GET | `/api/v1/control-tests/stats` | `validation:read` | config: compensating control tests |  | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| DELETE | `/api/v1/control-tests/{id}` | `validation:write` | config: compensating control tests |  | Owner, Administrator, Member, Tester, Validation lead |
| PATCH | `/api/v1/control-tests/{id}/result` | `validation:write` | config: compensating control tests |  | Owner, Administrator, Member, Tester, Validation lead |
| GET | `/api/v1/findings/{id}/evidence` | `findings:read` | scoped: route guard on /findings/{id}/**, lists and bulk paths scoped |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| POST | `/api/v1/findings/{id}/evidence` | `findings:write` | scoped: route guard on /findings/{id}/**, lists and bulk paths scoped |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Tester, Bug hunter, Bug-bounty triager, Threat intelligence analyst, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/findings/{id}/evidence/notes` | `findings:read` | scoped: route guard on /findings/{id}/**, lists and bulk paths scoped |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| DELETE | `/api/v1/findings/{id}/evidence/notes/{noteId}` | `findings:write` | scoped: route guard on /findings/{id}/**, lists and bulk paths scoped |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Tester, Bug hunter, Bug-bounty triager, Threat intelligence analyst, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/simulations` | `validation:read` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| POST | `/api/v1/simulations` | `validation:write` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Tester, Validation lead |
| GET | `/api/v1/simulations/techniques` | `validation:read` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| DELETE | `/api/v1/simulations/{id}` | `validation:write` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Tester, Validation lead |
| GET | `/api/v1/simulations/{id}` | `validation:read` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| PUT | `/api/v1/simulations/{id}` | `validation:write` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Tester, Validation lead |
| POST | `/api/v1/simulations/{id}/run` | `validation:write` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Tester, Validation lead |
| GET | `/api/v1/simulations/{id}/runs` | `validation:read` | gap: §1.3 validation and simulation |  | Owner, Administrator, Member, Viewer, Tester, Auditor, Detection engineer, Validation lead |
| GET | `/api/v1/validation/coverage` | `findings:read` | gap: §1.3 validation coverage |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| POST | `/api/v1/validation/evidence` | no permission: sensor API-key auth | system: sensor evidence upload (sensor key) |  | see Requires |
