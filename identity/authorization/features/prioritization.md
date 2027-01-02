---
title: "Prioritization and SLAs permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 17
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Prioritization and SLAs: permissions

Priority rules and SLA policies that decide what is fixed first and by when.

- **CTEM stages:** prioritization
- **Modules:** `priority_rules` (the routes answer `403 MODULE_NOT_ENABLED` when the module is off)
- **Permissions:** `assets:read`, `ctem:priority_rules:read`, `ctem:priority_rules:write`, `settings:sla:delete`, `settings:sla:read`, `settings:sla:write`

## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.

| Permission | Roles |
|---|---|
| `assets:read` | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, External tester, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| `ctem:priority_rules:read` | Owner, Administrator, Security lead, Program owner, Auditor |
| `ctem:priority_rules:write` | Owner, Administrator, Program owner |
| `settings:sla:delete` | Owner, Administrator |
| `settings:sla:read` | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Executive, Program owner, Auditor, Remediation owner, Remediation lead |
| `settings:sla:write` | Owner, Administrator, Program owner |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/assets/{assetId}/sla-policy` | `assets:read` | scoped: route guard on /assets/{id}/**, list, stats and facets scoped |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, External tester, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| GET | `/api/v1/priority-rules` | `ctem:priority_rules:read` | config: priority rules |  | Owner, Administrator, Security lead, Program owner, Auditor |
| POST | `/api/v1/priority-rules` | `ctem:priority_rules:write` | config: priority rules |  | Owner, Administrator, Program owner |
| POST | `/api/v1/priority-rules/dry-run` | `ctem:priority_rules:read` | config: priority rules |  | Owner, Administrator, Security lead, Program owner, Auditor |
| DELETE | `/api/v1/priority-rules/{id}` | `ctem:priority_rules:write` | config: priority rules |  | Owner, Administrator, Program owner |
| GET | `/api/v1/priority-rules/{id}` | `ctem:priority_rules:read` | config: priority rules |  | Owner, Administrator, Security lead, Program owner, Auditor |
| PUT | `/api/v1/priority-rules/{id}` | `ctem:priority_rules:write` | config: priority rules |  | Owner, Administrator, Program owner |
| GET | `/api/v1/sla-policies` | `settings:sla:read` | config: SLA policies |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Executive, Program owner, Auditor, Remediation owner, Remediation lead |
| POST | `/api/v1/sla-policies` | `settings:sla:write` | config: SLA policies |  | Owner, Administrator, Program owner |
| GET | `/api/v1/sla-policies/control-lowering` | `settings:sla:read` | config: SLA policies |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Executive, Program owner, Auditor, Remediation owner, Remediation lead |
| POST | `/api/v1/sla-policies/control-lowering/apply` | `settings:sla:write` | config: SLA policies | yes | Owner, Administrator, Program owner |
| GET | `/api/v1/sla-policies/default` | `settings:sla:read` | config: SLA policies |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Executive, Program owner, Auditor, Remediation owner, Remediation lead |
| DELETE | `/api/v1/sla-policies/{id}` | `settings:sla:delete` | config: SLA policies |  | Owner, Administrator |
| GET | `/api/v1/sla-policies/{id}` | `settings:sla:read` | config: SLA policies |  | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Executive, Program owner, Auditor, Remediation owner, Remediation lead |
| PUT | `/api/v1/sla-policies/{id}` | `settings:sla:write` | config: SLA policies |  | Owner, Administrator, Program owner |
| GET | `/api/v1/sla-policies/{id}/default-preview` | `settings:sla:write` | config: SLA policies |  | Owner, Administrator, Program owner |
