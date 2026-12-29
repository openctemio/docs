---
title: "Organization settings and audit permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 29
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Organization settings and audit: permissions

The organization, its settings (security, SSO, evidence, retests, asset sources), its limits, support access grants and the audit log.

- **Modules:** `priority_rules` (the routes answer `403 MODULE_NOT_ENABLED` when the module is off)
- **Permissions:** `attack_surface:scope:read`, `audit:read`, `ctem:priority_rules:read`, `findings:suppressions:read`, `integrations:read`, `scans:ci:read`, `scans:content:read`, `scans:read`, `settings:read`, `settings:sla:read`, `settings:write`, `team:assignment_rules:read`, `team:delete`, `team:groups:read`, `team:members:invite`, `team:members:read`, `team:members:write`, `team:read`, `team:update`

## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.

| Permission | Roles |
|---|---|
| `attack_surface:scope:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, AppSec engineer, Scan operator, Sensor operator, Validation engineer, Validation lead, External tester, Bug-bounty triager, Threat intelligence analyst, Auditor |
| `audit:read` | Owner, Administrator, Auditor |
| `ctem:priority_rules:read` | Owner, Administrator, CTEM program lead, Vulnerability manager, Auditor |
| `findings:suppressions:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, AppSec engineer, Bug-bounty triager, Risk approver, Auditor |
| `integrations:read` | Owner, Administrator, Member, Viewer, AppSec engineer, CI integrator |
| `scans:ci:read` | Owner, Administrator, Member, Viewer, Remediation lead, AppSec engineer, CI integrator |
| `scans:content:read` | Owner, Administrator, Scan operator |
| `scans:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, CI integrator, Scan operator, Sensor operator, Validation engineer, Validation lead, Researcher, Auditor |
| `settings:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| `settings:sla:read` | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Risk approver, Auditor, Executive viewer |
| `settings:write` | Owner, Administrator |
| `team:assignment_rules:read` | Owner, Administrator, Vulnerability manager |
| `team:delete` | Owner, Administrator |
| `team:groups:read` | Owner, Administrator, Member, Viewer, Auditor |
| `team:members:invite` | Owner, Administrator |
| `team:members:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| `team:members:write` | Owner, Administrator |
| `team:read` | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, CI integrator, Scan operator, Sensor operator, Validation engineer, Validation lead, Detection engineer, External tester, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor, Executive viewer |
| `team:update` | Owner, Administrator |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/audit-logs` | `audit:read` | config: audit log (admin) |  | Owner, Administrator, Auditor |
| GET | `/api/v1/audit-logs/export` | `audit:read` | config: audit log (admin) |  | Owner, Administrator, Auditor |
| GET | `/api/v1/audit-logs/resource/{type}/{id}` | `audit:read` | config: audit log (admin) |  | Owner, Administrator, Auditor |
| GET | `/api/v1/audit-logs/stats` | `audit:read` | config: audit log (admin) |  | Owner, Administrator, Auditor |
| GET | `/api/v1/audit-logs/user/{id}` | `audit:read` + the permission, or the caller's own record | config: audit log (admin) |  | Owner, Administrator, Auditor |
| GET | `/api/v1/audit-logs/verify` | team role admin | config: audit log (admin) |  | Owner, Administrator |
| GET | `/api/v1/audit-logs/{id}` | `audit:read` | config: audit log (admin) |  | Owner, Administrator, Auditor |
| POST | `/api/v1/invitations/accept` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| POST | `/api/v1/invitations/accept-with-refresh` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| POST | `/api/v1/invitations/decline` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| POST | `/api/v1/invitations/lookup` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| GET | `/api/v1/invitations/{token}` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| POST | `/api/v1/invitations/{token}/accept` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| POST | `/api/v1/invitations/{token}/accept-with-refresh` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| POST | `/api/v1/invitations/{token}/decline` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| GET | `/api/v1/invitations/{token}/preview` | no permission: invitation token IS the authorization | system: invitation acceptance (token) |  | see Requires |
| GET | `/api/v1/module-presets` | no permission: auth-only catalog read (public preset list) | system: module preset catalog |  | see Requires |
| GET | `/api/v1/organization/limits` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/security-overview` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/ai` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/ai` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/ai/assistant` | `settings:read` | config: organization settings |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| PUT | `/api/v1/organization/settings/ai/assistant` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/ai/auto-triage` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/ai/auto-triage` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/ai/autonomy` | `settings:read` | config: organization settings |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| PUT | `/api/v1/organization/settings/ai/autonomy` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/ai/masking` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/ai/masking` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| DELETE | `/api/v1/organization/settings/ai/masking/evidence` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/settings/ai/masking/evidence` | `settings:write` + team role admin | config: organization settings | yes | Owner, Administrator |
| POST | `/api/v1/organization/settings/ai/masking/preview` | `settings:read` + team role admin | scoped: reads one finding under the caller's data scope and pentest campaign rules (GetFindingWithScope) and returns it masked; owner or administrator only |  | Owner, Administrator |
| DELETE | `/api/v1/organization/settings/ai/masking/real-data` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/settings/ai/masking/real-data` | `settings:write` + team role admin | config: organization settings | yes | Owner, Administrator |
| DELETE | `/api/v1/organization/settings/ai/masking/real-data/secrets` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/settings/ai/masking/real-data/secrets` | `settings:write` + team role admin | config: organization settings | yes | Owner, Administrator |
| POST | `/api/v1/organization/settings/ai/test` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/ai/use-cases` | `settings:read` | config: organization settings |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| PUT | `/api/v1/organization/settings/ai/use-cases/{use_case}` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/asset-reconciliation` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/asset-reconciliation` | team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/settings/asset-reconciliation/preview` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/branch-state` | `settings:read` | config: organization display threshold for a finding's per-branch state (days an open occurrence stays current); no asset data |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| PUT | `/api/v1/organization/settings/branch-state` | `settings:write` + team role admin | config: organization display threshold for a finding's per-branch state (days an open occurrence stays current); no asset data |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/closure` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/closure` | team role admin | config: organization settings |  | Owner, Administrator |
| DELETE | `/api/v1/organization/settings/closure/pending` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/credentials` | team role admin | config: organization leaked-credential policy (whether imported secret values are kept); owner or administrator only |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/credentials` | team role admin | config: organization leaked-credential policy (whether imported secret values are kept); owner or administrator only |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/cycles` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/cycles` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/emerging-threats` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/emerging-threats` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/evidence` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/evidence` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/finding-correlation` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PATCH | `/api/v1/organization/settings/finding-correlation` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/finding-views` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PATCH | `/api/v1/organization/settings/finding-views` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/license-policy` | `settings:read` | config: organization settings |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| PUT | `/api/v1/organization/settings/license-policy` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/owner-confirmation` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/owner-confirmation` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/retest` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/retest` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/risk-scoring/last-model-change` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/security/two-factor-impact` | `settings:read` + team role owner | config: organization settings |  | Owner |
| GET | `/api/v1/organization/settings/shared-sensors` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/shared-sensors` | team role owner | config: organization settings |  | Owner |
| GET | `/api/v1/organization/settings/vuln-matching` | team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/vuln-matching` | team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/settings/work-email` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| PUT | `/api/v1/organization/settings/work-email` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/organization/support-access/active` | `team:read` | config: organization settings |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, CI integrator, Scan operator, Sensor operator, Validation engineer, Validation lead, Detection engineer, External tester, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor, Executive viewer |
| GET | `/api/v1/organization/support-access/grants` | `settings:read` + team role admin | config: organization settings |  | Owner, Administrator |
| POST | `/api/v1/organization/support-access/grants` | team role owner | config: organization settings | yes | Owner |
| DELETE | `/api/v1/organization/support-access/grants/{grant_id}` | `settings:write` + team role admin | config: organization settings |  | Owner, Administrator |
| GET | `/api/v1/rule-suggestions/assignment` | `team:assignment_rules:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Vulnerability manager |
| GET | `/api/v1/rule-suggestions/ci-gate` | `scans:ci:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, Remediation lead, AppSec engineer, CI integrator |
| GET | `/api/v1/rule-suggestions/content-rule` | `scans:content:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Scan operator |
| GET | `/api/v1/rule-suggestions/group-scope` | `team:groups:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, Auditor |
| GET | `/api/v1/rule-suggestions/license-policy` | `settings:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/rule-suggestions/priority` | `ctem:priority_rules:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, CTEM program lead, Vulnerability manager, Auditor |
| GET | `/api/v1/rule-suggestions/scan-approval` | `scans:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, CI integrator, Scan operator, Sensor operator, Validation engineer, Validation lead, Researcher, Auditor |
| GET | `/api/v1/rule-suggestions/scan-window` | `scans:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, CI integrator, Scan operator, Sensor operator, Validation engineer, Validation lead, Researcher, Auditor |
| GET | `/api/v1/rule-suggestions/scope-exclusion` | `attack_surface:scope:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, AppSec engineer, Scan operator, Sensor operator, Validation engineer, Validation lead, External tester, Bug-bounty triager, Threat intelligence analyst, Auditor |
| GET | `/api/v1/rule-suggestions/sla-policy` | `settings:sla:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, Fixer, Fix lead, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Risk approver, Auditor, Executive viewer |
| GET | `/api/v1/rule-suggestions/suppression` | `findings:suppressions:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, AppSec engineer, Bug-bounty triager, Risk approver, Auditor |
| GET | `/api/v1/rule-suggestions/ticket-mapping` | `integrations:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, AppSec engineer, CI integrator |
| GET | `/api/v1/rule-suggestions/ticket-routing` | `integrations:read` | scoped: suggested rules for the add-rule forms: tag, crown jewel, criticality, asset group and license counts over the assets the caller may list (dataScopeCondAt); templates only when the scope cannot be resolved (docs/architecture/rule-suggestions.md) |  | Owner, Administrator, Member, Viewer, AppSec engineer, CI integrator |
| GET | `/api/v1/tenants` | no permission: base-auth + RequireMembership/RequireTeam* (role-gated, not permission-gated) | config: organization administration (team roles) |  | see Requires |
| POST | `/api/v1/tenants` | no permission: base-auth + RequireMembership/RequireTeam* (role-gated, not permission-gated) | config: organization administration (team roles) |  | see Requires |
| DELETE | `/api/v1/tenants/{tenant}` | `team:delete` + team role owner | config: organization administration (team roles) | yes | Owner |
| GET | `/api/v1/tenants/{tenant}` | `team:read` | config: organization administration (team roles) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, CI integrator, Scan operator, Sensor operator, Validation engineer, Validation lead, Detection engineer, External tester, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor, Executive viewer |
| PATCH | `/api/v1/tenants/{tenant}` | `team:update` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/invitations` | `team:members:read` | config: organization administration (team roles) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| POST | `/api/v1/tenants/{tenant}/invitations` | `team:members:invite` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| DELETE | `/api/v1/tenants/{tenant}/invitations/{invitationId}` | `team:members:invite` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/invitations/{invitationId}/link` | `team:members:invite` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/invitations/{invitationId}/renew` | `team:members:invite` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/invitations/{invitationId}/resend` | `team:members:invite` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/members` | `team:members:read` | config: organization administration (team roles) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/tenants/{tenant}/members/stats` | `team:members:read` | config: organization administration (team roles) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| PATCH | `/api/v1/tenants/{tenant}/members/{userId}` | `team:members:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/members/{userId}/reactivate` | `team:members:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/members/{userId}/suspend` | `team:members:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings` | `settings:read` | config: organization administration (team roles) |  | Owner, Administrator, Member, Viewer, CTEM program lead, Security analyst, Vulnerability manager, Remediation owner, Remediation lead, AppSec engineer, Scan operator, Validation engineer, Validation lead, Detection engineer, Bug-bounty triager, Threat intelligence analyst, Risk approver, Auditor |
| GET | `/api/v1/tenants/{tenant}/settings/asset-identity` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/asset-identity` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/asset-lifecycle` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PUT | `/api/v1/tenants/{tenant}/settings/asset-lifecycle` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/asset-lifecycle/dry-run` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/branding` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/general` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/modules` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/modules` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/modules/graph` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/modules/presets` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/modules/presets/{presetId}/apply` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/modules/presets/{presetId}/preview` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/modules/reset` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/modules/validate` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/pentest` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/pentest` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/risk-scoring` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/risk-scoring` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| GET | `/api/v1/tenants/{tenant}/settings/risk-scoring/presets` | `settings:read` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/risk-scoring/preview` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/settings/risk-scoring/recalculate` | `settings:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| PATCH | `/api/v1/tenants/{tenant}/settings/security` | `settings:write` + team role owner | config: organization administration (team roles) | yes | Owner |
| GET | `/api/v1/tenants/{tenant}/settings/sso/changes` | team role owner | config: organization administration (team roles) |  | Owner |
| POST | `/api/v1/tenants/{tenant}/settings/sso/changes/{changeId}/approve` | team role owner | config: organization administration (team roles) | yes | Owner |
| POST | `/api/v1/tenants/{tenant}/settings/sso/changes/{changeId}/reject` | team role owner | config: organization administration (team roles) |  | Owner |
| POST | `/api/v1/tenants/{tenant}/users` | `team:members:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
| POST | `/api/v1/tenants/{tenant}/users/{userId}/setup-link` | `team:members:write` + team role admin | config: organization administration (team roles) |  | Owner, Administrator |
