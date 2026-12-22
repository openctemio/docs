---
title: Repository layout
parent: Developers
nav_order: 2
---

# Repository layout

The product you deploy (API and web console) lives in one repository,
[openctemio/openctem](https://github.com/openctemio/openctem). Parts that run elsewhere or have
their own consumers live in their own repositories under the
[openctemio](https://github.com/openctemio) organization.

## The repositories

| Repository | Language | License | What it is | Released as |
|---|---|---|---|---|
| [openctem](https://github.com/openctemio/openctem) | Go, TypeScript | GPL-3.0 | The platform: API (`server/`), web app (`web/`), platform console app (`web/console/`), all-in-one image (`deploy/allinone/`) | `vX.Y.Z` tags; images `ghcr.io/openctemio/{{ site.data.versions.server_image }}`, `openctem-web`, `openctem-console`, `openctem-gateway`, `openctem` (all-in-one), `migrations`, `seed` |
| [sensor](https://github.com/openctemio/sensor) | Go | GPL-3.0 | The sensor (`openctemio-sensor`) that runs scanners where the targets are and reports to the platform | its own tags; image `ghcr.io/openctemio/sensor` |
| [sdk-go](https://github.com/openctemio/sdk-go) | Go | Apache-2.0 | The Go SDK: sensor runtime (`pkg/sensorkit`), tool contract (`pkg/tool`), protocol client, the `openctem` developer CLI | Go module with its own semver |
| [ctis](https://github.com/openctemio/ctis) | Go, JSON Schema | Apache-2.0 | CTIS, the CTEM Interchange Schema 2.0: specification, JSON Schemas, Go types, report importers, the `ctis` validator and converter command, and the format adapters under `interop/` (SARIF, CycloneDX, SPDX, CSAF, OpenVEX, OCSF); spec CC BY 4.0, code Apache-2.0 | Go module `github.com/openctemio/ctis/v2`; adapters `github.com/openctemio/ctis/v2/interop/<format>` |
| [contract](https://github.com/openctemio/contract) | Go | Apache-2.0 | The platform-sensor contracts: the capability taxonomy, tool settings, outcomes, scope helpers, transfer bundles. It does not depend on ctis | Go module `github.com/openctemio/contract` with its own semver |
| [ci](https://github.com/openctemio/ci) | Go | GPL-3.0 | `openctem-ci`, the GitHub Action and GitLab templates for scanning in CI pipelines | its own tags; images `ghcr.io/openctemio/ci`, `ci-<tool>` |
| [helm-charts](https://github.com/openctemio/helm-charts) | Helm | Apache-2.0 | The `openctem` Helm chart (optionally with a bundled sensor) | chart releases |
| [connector-tenable](https://github.com/openctemio/connector-tenable) | Go | GPL-3.0 | The [Tenable.sc connector](../sensors/connector-tenable.md) | its own tags; image `ghcr.io/openctemio/connector-tenable` |
| [openctem-ansible](https://github.com/openctemio/openctem-ansible) | Ansible | Apache-2.0 | The Ansible kit that installs and upgrades the platform on hosts | its own repository |
| [docs](https://github.com/openctemio/docs) | Markdown | | This documentation site | published on merge |

The old `openctemio/api` repository was renamed to `openctemio/openctem` (its links redirect), and
`openctemio/ui` is archived: its history lives under `web/`.

## How they fit together

```mermaid
flowchart LR
  browser[Browser] --> gw[Gateway]
  gw --> web[web: Next.js console]
  gw -->|own site| pconsole[console: platform administration]
  web -->|/api/v1| api[api: Go control plane]
  pconsole -->|/api/v1/admin, console listener| api
  gw -->|sensor mTLS on 443 to api:9443, MCP, SCIM, webhooks| api
  api --> pg[(PostgreSQL)]
  api --> redis[(Redis)]
  sensor[sensor, built on sdk-go] -->|/api/v2/sensor, CTIS results| gw
  ci[openctem-ci] -->|CI runs, CTIS results| gw
  ctis[ctis: schema, importers, adapters] -.-> api
  ctis -.-> sensor
  ctis -.-> ci
  contract[contract: capabilities, settings] -.-> api
  contract -.-> sensor
```

- **web to api.** Every console screen is REST calls to `/api/v1`. The console holds no business
  logic; authorization is always enforced by the API. Its wire types are generated from the API's
  OpenAPI spec, so an API change and the web change that uses it land in one pull request.
- **sensor to api.** The sensor authenticates with its own credential on the sensor plane
  (`/api/v2/sensor`), takes work, runs tools and submits CTIS results.
- **sdk-go.** The sensor is built on it. Build your own collector or tool on the same SDK.
- **ctis is a shared contract, not a leaf.** The API, the SDK, the sensor and `openctem-ci` all
  decode CTIS strictly, and CTIS 2.0 documents are the only ones the platform accepts. Change the
  format in `ctis` first, then bump it in the consumers. Capabilities and tool settings are in
  `contract`, not in `ctis`. The API
  does not import `sdk-go`.

## Inside openctem

```
openctem/
├── Makefile            root targets: setup, generate, dev-api, dev-web, build, test, lint, check
├── versions.yaml       the released versions the platform pins (sensor, SDK, CI runner)
├── server/             Go module github.com/openctemio/openctem/server (api/ up to v0.20.x)
│   ├── cmd/            server, openctem-migrate, bootstrap-admin, rekey, refingerprint,
│   │                   asset-canonical, seed, content-bundle, release-feed, chainaudit, signer,
│   │                   code generators (gen-modules, envdoc, ...)
│   ├── internal/
│   │   ├── app/        application services (use cases)
│   │   ├── config/     configuration from the environment
│   │   └── infra/      adapters: http (routes, handlers, middleware), postgres, redis,
│   │                   notifier, jira, scm, llm, websocket, jobs, ...
│   ├── pkg/            shared packages: domain (entities, value objects), apierror,
│   │                   pagination, filterspec, httpsec, sensorproto, ...
│   ├── migrations/     SQL migrations (baseline + later ones), seed/
│   ├── configs/        asset-types.yaml, relationship-types.yaml, lead-types.yaml, modules/,
│   │                   sensor-products/
│   ├── api/openapi/    generated spec (not committed), sensor protocol spec, lint baselines
│   ├── deploy/         Compose deployment, installers, the gateway (Caddy), sensor overlay
│   ├── tests/          unit and integration tests
│   ├── tools/          code generators and linters (routestyle, openapicontract, ...)
│   ├── changelog.d/    one changelog fragment per change
│   └── docs/           architecture notes, RFCs, development and deployment docs
├── web/                Next.js apps
│   ├── src/            the tenant app: app/ (routes), features/, components/, lib/ (API client), config/
│   ├── console/        the platform console app (its own site and image)
│   └── e2e/            Playwright tests
├── deploy/             allinone/ image, airgap/ kit, binary/ install files, observability/ stack
├── scripts/            generate-in-docker.sh, docs_check.py, rfc_index.py, signing/
├── .github/            workflows, composite actions, scripts
└── .githooks/          pre-commit, pre-push and commit-msg hooks
```

The API follows a layered (clean) architecture: domain types have no infrastructure dependencies,
application services hold the use cases, and `internal/infra` adapts HTTP, the database and
external systems. Design notes and decisions live in
[`server/docs/architecture`](https://github.com/openctemio/openctem/tree/develop/server/docs/architecture)
and [`server/docs/rfcs`](https://github.com/openctemio/openctem/tree/develop/server/docs/rfcs).

## Where to make a change

| I want to... | Go to |
|---|---|
| add or change an endpoint, a domain rule or a migration | `openctem/server` |
| change a screen | `openctem/web` |
| change an API response the console reads | `openctem`, one pull request: handler, `make generate`, web change |
| add a scanner or change sensor behavior | `sensor` (and `sdk-go` for runtime or tool-contract surface); see [Writing a tool](tool-authoring.md) |
| change the ingested data format, an importer or a format adapter | `ctis` first, then bump it in `openctem/server`, `sdk-go`, `sensor` |
| change a capability, the tool settings contract or transfer bundles | `contract` |
| change Kubernetes packaging | `helm-charts` |
| change these docs | `docs` |
