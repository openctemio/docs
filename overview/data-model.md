---
title: Data model
parent: Overview
nav_order: 3
---

# Data model
{: .no_toc }

The main records OpenCTEM keeps and how they relate, with the PostgreSQL table
names used in the code. This is an overview of the key entities, not the full
schema: the schema is defined by the migrations in
[`server/migrations`](https://github.com/openctemio/openctem/tree/develop/server/migrations).

1. TOC
{:toc}

---

## Organizations, people and access

An organization is a row in `tenants`. Accounts (`users`) are global to the
installation; a membership (`tenant_members`) links an account to an
organization with a base role, and custom roles and groups refine what the
member can do and see.

```mermaid
erDiagram
    tenants ||--o{ tenant_members : "has members"
    users ||--o{ tenant_members : "belongs through"
    users ||--o{ user_identities : "signs in with"
    tenants ||--o{ roles : "defines custom"
    roles ||--o{ user_roles : "granted by"
    users ||--o{ user_roles : "holds"
    tenants ||--o{ groups : "has"
    groups ||--o{ group_members : "has"
    users ||--o{ group_members : "is in"
    tenants ||--o{ tenant_identity_providers : "configures SSO"
    tenants ||--o{ verified_domains : "proves"
    users ||--o| admin_users : "may be a platform admin"

    tenants {
        uuid id PK
        string slug
        jsonb settings
    }
    users {
        uuid id PK
        string email
        string auth_provider
    }
    tenant_members {
        uuid tenant_id FK
        uuid user_id FK
        string role "owner, admin, member, viewer"
        string status
    }
    roles {
        uuid id PK
        uuid tenant_id "null for system roles"
        bool has_full_data_access
    }
    groups {
        uuid id PK
        uuid tenant_id FK
        string external_id "SCIM"
    }
    verified_domains {
        uuid tenant_id FK
        string domain
        string purpose "easm or sso"
        string status
    }
    admin_users {
        uuid user_id FK
        string role "super_admin, ops_admin, readonly"
        bool is_break_glass
    }
```

- **System roles** (owner, admin, member, viewer, remediation lead, remediator) are shared rows with no
  `tenant_id`; custom roles belong to one organization.
- **Groups** decide which assets a member sees: through `group_asset_scope_rules`
  and the per-asset `asset_access_grants`, resolved into
  `user_accessible_assets`.
- **Platform administrators** (`admin_users`) are linked to an account. The account may also
  have memberships; a break-glass administrator's account has none.

## Assets, findings and exposures

```mermaid
erDiagram
    tenants ||--o{ assets : owns
    assets ||--o{ asset_relationships : "source of"
    assets ||--o{ asset_relationships : "target of"
    assets ||--o{ findings : "has"
    assets ||--o{ exposure_events : "has"
    assets ||--o{ asset_software : "runs or contains"
    software_products ||--o{ software_versions : "has"
    software_versions ||--o{ asset_software : "used as"
    asset_software ||--o{ asset_software_edges : "dependency graph"
    software_versions |o--o{ findings : "vulnerable in"
    findings ||--o{ finding_evidence : "proved by"
    findings ||--o{ finding_activities : "history"
    findings ||--o{ finding_comments : "discussed in"

    assets {
        uuid id PK
        uuid tenant_id FK
        string asset_type
        string sub_type
        string name
        uuid parent_id
    }
    asset_relationships {
        uuid source_asset_id FK
        uuid target_asset_id FK
        string relationship_type
        string discovery_method "automatic, imported, manual, inferred"
        string confidence
        timestamp last_verified
    }
    findings {
        uuid id PK
        uuid tenant_id FK
        uuid asset_id FK
        string fingerprint "de-duplication"
        string status
        string severity
        string priority_class
        bool is_in_kev
        float epss_score
        uuid component_id "software version, for package findings"
    }
    exposure_events {
        uuid id PK
        uuid asset_id FK
        string event_type
        string state
        string fingerprint
    }
    software_products {
        uuid id PK
        uuid tenant_id "null for the feed's global products"
        string name
        string purl_type "package identity"
    }
    software_versions {
        uuid id PK
        uuid product_id FK
        string raw "version as reported"
        string purl
    }
    asset_software {
        uuid asset_id FK
        uuid software_version_id FK
        string source "package, technology, service, open_port, os"
        string relationship "direct, transitive, unknown"
        string location "manifest path"
    }
    asset_software_edges {
        uuid parent_id FK
        uuid child_id FK
    }
    finding_evidence {
        uuid finding_id FK
        uuid retest_id
    }
```

- A **finding** is one weakness on one asset; its `fingerprint` makes a rescan
  update the same row instead of adding a new one. Its statuses are described in
  [Exposures and findings](../user-guide/05-exposures-and-findings.md#status-workflow).
- A finding's **evidence** items have a role (baseline, proof, verification or
  supporting) and a position, and every change to them raises the finding's
  `evidence_version`. Findings on one issue are linked through issue groups rather
  than merged; the earliest finding is the original.
- An **exposure event** is one attack-surface change on an asset, with a state
  (active, in progress, resolved, accepted, false positive) and first and last sightings.
- **Components** are packages in the **software catalog**. A package is a row of
  `software_products` identified by a purl, a version is a row of
  `software_versions`, and which asset uses which version, from which manifest
  and as a direct or transitive dependency, is an `asset_software` row (with
  `asset_software_edges` for the dependency graph). Products from the
  vulnerability feed are shared by the installation (no `tenant_id`); a package
  that an organization's own reports name is private to it.

## Scans, sensors and scope

```mermaid
erDiagram
    scan_workflows ||--o{ scan_workflow_steps : "defines"
    scan_workflows ||--o{ scan_workflow_versions : "frozen as"
    scans }o--o| scan_workflows : "runs"
    scans ||--o{ scan_runs : "fires"
    scan_runs ||--o{ scan_run_steps : "has"
    scan_run_steps ||--o{ commands : "cut into tasks"
    sensors ||--o{ commands : "claims"
    sensors ||--o{ sensor_keys : "signs with"
    sensors ||--|| sensor_grants : "limited by"
    scan_zones ||--o{ scan_zone_sensors : "pool"
    sensors ||--o{ scan_zone_sensors : "member of"
    scan_zones |o--o{ commands : "routes"
    tenants ||--o{ scope_targets : "authorizes"
    tenants ||--o{ scope_exclusions : "excludes"
    assets ||--o| asset_attributions : "owned?"
    tenants ||--o{ integrations : "connects"
    sensors }o--o{ tools : "reports"

    scans {
        uuid id PK
        uuid tenant_id FK
        uuid scan_workflow_id FK
        string schedule_type
        string schedule_rrule
        string status "active, paused, disabled"
    }
    scan_runs {
        uuid id PK
        uuid scan_id FK
        int scan_workflow_version
        string kind "scan, quick, retest, validation..."
        string status
    }
    scan_run_steps {
        uuid id PK
        uuid scan_run_id FK
        string status
    }
    commands {
        uuid id PK
        uuid scan_run_step_id FK
        uuid sensor_id FK
        string status
        timestamp lease_expires_at
    }
    sensors {
        uuid id PK
        uuid tenant_id "null for a shared sensor"
        string scope "instance (shared) or organization"
        string trust_level
    }
    sensor_grants {
        uuid sensor_id FK
        string profile
        int tier_ceiling "0, 1, 2 (T0 to T2)"
    }
    tools {
        uuid id PK
        uuid tenant_id "null for platform tools"
        string name
        jsonb config_schema
        jsonb metadata "origin sensor_manifest for a declared tool"
    }
    scope_targets {
        uuid id PK
        string target_type
        string pattern
        string status
        int max_tier "0, 1, 2 (T0 to T2); a ceiling only under Strict"
    }
    scope_exclusions {
        uuid id PK
        string exclusion_type
        string pattern
        string path_prefix "path exclusions"
        string methods "blocked HTTP methods"
        string testing "blocked, read_only, allowed"
    }
    asset_attributions {
        uuid asset_id FK
        string state "confirmed, discovered, needs_review, rejected, ..."
    }
    integrations {
        uuid id PK
        string category
        string provider
        bytes credentials_encrypted
    }
```

- **Tasks** are rows of `commands`: each belongs to one step run, may be pinned
  to a scan zone, and carries the lease of the sensor that claimed it.
- A run records the **version** of the scan workflow it executes
  (`scan_workflow_versions`), so editing a workflow never changes a run in
  progress.
- **Scope**: `scope_targets` authorize full scans; `scope_exclusions` always
  win, and a path exclusion carries its prefix, blocked methods and testing
  mode. `asset_attributions` holds an asset's ownership decision; an
  inventory asset no entry covers and nobody excluded or rejected is
  unclassified ([Unclassified assets](../scanning/scope.md#unclassified-assets)).
- A sensor's **grant** (`sensor_grants`) and **keys** (`sensor_keys`, public
  keys only) are checked on every request; `scan_zone_sensors` is the zone's pool.
  A **shared sensor** (`sensors.scope = 'instance'`) belongs to the installation,
  not to an organization; the operator groups them in `instance_scan_zones`
  (`instance_scan_zone_sensors`, `instance_scan_zone_tenants`).
- The **tool catalog** (`tools`) holds the platform's tools (no `tenant_id`)
  and each organization's own: tools a member added and tools a sensor of the
  organization declares in its manifest, projected from the tool's
  descriptor ([Tools your sensors declare](../scanning/tools.md#tools-your-sensors-declare)).
- **Integrations** hold per-organization credentials, encrypted with
  `APP_ENCRYPTION_KEY`; notification channels are integrations too.

## Organization isolation in the schema

Every organization-owned table has a `tenant_id` column, and the application
filters every query on it. Child rows that have no `tenant_id` of their own
(for example `scan_workflow_steps`, `scan_run_steps`, `group_members`) are only
reached through a parent row that has one. A few tables are installation-wide by
design: `users`, `permissions`, `admin_users`, the platform settings, the
feed's global rows of the software catalog and the shared sensors. See [Tenancy and isolation](architecture.md#tenancy-and-isolation).
