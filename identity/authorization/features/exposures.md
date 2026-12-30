---
title: "Exposures and leaked credentials permissions"
parent: "Authorization reference"
grand_parent: "Identity and access"
nav_order: 11
---

<!-- Generated from the OpenCTEM source by `go run ./cmd/gen-authz-docs` in server/. Do not edit by hand. -->

# Exposures and leaked credentials: permissions

Non-vulnerability exposures (misconfiguration, identity, leaked credentials, lookalike domains) and the leaked-credential register.

- **CTEM stages:** discovery, prioritization
- **Modules:** `attack_surface`, `credentials`, `exposures` (the routes answer `403 MODULE_NOT_ENABLED` when the module is off)
- **Permissions:** `findings:approve`, `findings:credentials:read`, `findings:credentials:reveal`, `findings:credentials:write`, `findings:delete`, `findings:exposures:delete`, `findings:exposures:read`, `findings:exposures:triage`, `findings:exposures:write`, `findings:read`, `findings:severity`, `findings:write`

## Who can do it

Built-in roles and role templates whose permissions pass each route. Owner and administrator are included where the route allows them.

| Permission | Roles |
|---|---|
| `findings:approve` | Owner, Administrator, Risk approver, Program owner |
| `findings:credentials:read` | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| `findings:credentials:reveal` | Owner, Administrator |
| `findings:credentials:write` | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| `findings:delete` | Owner, Administrator |
| `findings:exposures:delete` | Owner, Administrator |
| `findings:exposures:read` | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| `findings:exposures:triage` | Owner, Administrator, Member, Security analyst, Security lead, Risk approver, Application security engineer, Program owner, Threat intelligence analyst |
| `findings:exposures:write` | Owner, Administrator, Member, Security analyst, Security lead, Threat intelligence analyst |
| `findings:read` | Owner, Administrator, Member, Viewer, Remediator, Remediation lead, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Bug hunter, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, CI integrator, Remediation owner, Remediation lead |
| `findings:severity` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Tester, Bug-bounty triager, Threat intelligence analyst, Validation lead |
| `findings:write` | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Tester, Bug hunter, Bug-bounty triager, Threat intelligence analyst, Validation lead, Remediation owner, Remediation lead |

## Routes

| Method | Path | Requires | Data scope | Step-up | Roles that pass |
|---|---|---|---|---|---|
| GET | `/api/v1/attack-surface/exposures` | `findings:exposures:read`, `findings:read` | scoped: Exposure Items view: filterspec.Compile adds the tenant and the asset data scope; exposures without an asset reach unrestricted callers only (TestExposureItems_DataScopeAndTenant_DB) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/attack-surface/exposures/assets` | `findings:exposures:read`, `findings:read` | scoped: Exposure Items view: filterspec.Compile adds the tenant and the asset data scope; exposures without an asset reach unrestricted callers only (TestExposureItems_DataScopeAndTenant_DB) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/attack-surface/exposures/stats` | `findings:exposures:read`, `findings:read` | scoped: Exposure Items view: filterspec.Compile adds the tenant and the asset data scope; exposures without an asset reach unrestricted callers only (TestExposureItems_DataScopeAndTenant_DB) |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| GET | `/api/v1/credentials` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| GET | `/api/v1/credentials/enums` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| GET | `/api/v1/credentials/identities` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| GET | `/api/v1/credentials/identities/{identity}/exposures` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| POST | `/api/v1/credentials/import` | `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| POST | `/api/v1/credentials/import/csv` | `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| GET | `/api/v1/credentials/import/template` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| GET | `/api/v1/credentials/stats` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| GET | `/api/v1/credentials/{id}` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| POST | `/api/v1/credentials/{id}/accept` | `findings:approve`, `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator |
| POST | `/api/v1/credentials/{id}/disposition/reject` | `findings:approve`, `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator |
| POST | `/api/v1/credentials/{id}/false-positive` | `findings:approve`, `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator |
| POST | `/api/v1/credentials/{id}/reactivate` | `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| GET | `/api/v1/credentials/{id}/related` | `findings:credentials:read` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Program owner, Auditor, Threat intelligence analyst |
| POST | `/api/v1/credentials/{id}/resolve` | `findings:credentials:write` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) |  | Owner, Administrator, Security analyst, Security lead, Threat intelligence analyst |
| POST | `/api/v1/credentials/{id}/reveal` | `findings:credentials:reveal` | scoped: leaks on in-scope assets; asset-less leaks: unrestricted callers only (L-10) | yes | Owner, Administrator |
| GET | `/api/v1/exposures` | `findings:exposures:read`, `findings:read` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| POST | `/api/v1/exposures` | `findings:exposures:write`, `findings:write` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Security analyst, Security lead, Threat intelligence analyst |
| POST | `/api/v1/exposures/ingest` | `findings:exposures:write`, `findings:write` | scoped: each item's asset ref goes through FilterAssetRefs and asset-less items need an unrestricted caller; an out-of-scope exposure is never overwritten (TestAuthz170F3_ExposureIngest_ScopedMemberCannotTouchOutOfScope) |  | Owner, Administrator, Member, Security analyst, Security lead, Threat intelligence analyst |
| GET | `/api/v1/exposures/stats` | `findings:exposures:read`, `findings:read` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| DELETE | `/api/v1/exposures/{id}` | `findings:delete`, `findings:exposures:delete` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator |
| GET | `/api/v1/exposures/{id}` | `findings:exposures:read`, `findings:read` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| POST | `/api/v1/exposures/{id}/accept` | `findings:approve`, `findings:exposures:triage` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Risk approver, Program owner |
| POST | `/api/v1/exposures/{id}/disposition/reject` | `findings:approve`, `findings:exposures:triage` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Risk approver, Program owner |
| POST | `/api/v1/exposures/{id}/false-positive` | `findings:approve`, `findings:exposures:triage` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Risk approver, Program owner |
| GET | `/api/v1/exposures/{id}/history` | `findings:exposures:read`, `findings:read` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Viewer, Security analyst, Security lead, Risk approver, Application security engineer, Tester, Executive, Program owner, Auditor, Scan operator, Bug-bounty triager, Threat intelligence analyst, Detection engineer, Validation lead, Remediation owner, Remediation lead |
| POST | `/api/v1/exposures/{id}/reactivate` | `findings:exposures:triage`, `findings:write` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Threat intelligence analyst |
| POST | `/api/v1/exposures/{id}/resolve` | `findings:exposures:triage`, `findings:write` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Threat intelligence analyst |
| PATCH | `/api/v1/exposures/{id}/severity` | `findings:exposures:triage`, `findings:severity` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Threat intelligence analyst |
| POST | `/api/v1/exposures/{id}/start-progress` | `findings:exposures:triage`, `findings:write` | scoped: exposure service scope; POST / checks asset_id with AssertAssetRef |  | Owner, Administrator, Member, Security analyst, Security lead, Application security engineer, Threat intelligence analyst |
