---
title: Contributing
parent: Developers
nav_order: 3
---

# Contributing

Contributions are welcome in every repository of the
[openctemio](https://github.com/openctemio) organization. This page describes the workflow of the
platform repository, [openctemio/openctem](https://github.com/openctemio/openctem). The other
repositories (sensor, sdk-go, ctis, contract, ci, helm-charts, docs) use the same commit and changelog
conventions, but their pull requests target `main`; check their own `CONTRIBUTING.md` where
there is one.

Security issues are not contributions: report them privately to <!--email_off-->[security@openctem.io](mailto:security@openctem.io)<!--/email_off--> (see
[Vulnerability disclosure](../security/vulnerability-disclosure.md)).

## Branches

```
main      released code; vX.Y.Z tags are cut here by the release train
develop   integration branch; every pull request targets develop
  feature/..., fix/..., docs/..., chore/...   your branch
```

1. Fork the repository and branch from `develop`.
2. Open the pull request against `develop`. One pull request may change both `server/` and `web/`;
   an API contract change and the web code that uses it belong in the same pull request.
3. When the required checks are green and the change is approved, it goes through the GitHub
   merge queue, which tests it again on top of the current `develop`.

## Before you push

```bash
make setup             # once: dependencies, git hooks, generated files
make lint test check   # what CI gates on, for both components
```

`make setup` enables the repository's git hooks (`.githooks/`):

- `pre-commit` runs `gofmt` on staged Go files, and the TypeScript type check and lint-staged
  when web files are staged;
- `pre-push` runs `scripts/precheck.sh --verify`: it refuses a branch that is behind the branch its
  pull request targets, then runs the lint and static checks CI gates on. `make precheck` syncs the
  branch with its base first and then runs the same checks;
- `commit-msg` rejects AI-tool attribution lines (`Co-Authored-By:` an AI assistant, "Generated
  with ..." footers, session links). Commits are authored by people.

## Commit messages

[Conventional Commits](https://www.conventionalcommits.org/), scoped by component where useful:

```
feat(api): add per-key rate limit to MCP
fix(web): keep the findings filter when paging
docs: explain the list query contract
ci: pin actionlint
feat(api)!: remove the deprecated bulk triage route
```

The type matters: the release train proposes the next version from the commits since the last tag
(`feat` is a minor bump, a `!` or a `BREAKING CHANGE:` footer is a major bump from 1.0.0 on,
anything else a patch).

## Code style

- **Go:** [Effective Go](https://go.dev/doc/effective_go), `gofmt`, the pinned linters. Domain
  types (`server/pkg/domain`) have no infrastructure dependencies; application services
  (`server/internal/app`) are named `...Service` and built with `New...` constructors; handlers deal
  with HTTP only. Wrap errors with context (`fmt.Errorf("create asset: %w", err)`); return domain
  errors and let the handler map them to the [error envelope](../api/conventions.md#errors).
  Prefer table-driven tests.
- **SQL:** every query on a tenant table filters by `tenant_id`; values are always parameters,
  never concatenated. See [Database migrations](migrations.md) for schema rules.
- **TypeScript:** ESLint and Prettier as configured in `web/`; use the generated API types, never
  hand-written response shapes; reuse the shared components and design tokens.
- **Routes:** follow the [API conventions](../api/conventions.md) and the route-style lint.

## Changelog fragments

A user-visible change adds **one new file** `server/changelog.d/<short-slug>.md` instead of editing
`server/CHANGELOG.md`, so pull requests never conflict on the changelog:

```markdown
### Fixed: deactivated access groups stop granting access at once

- What changed and who it affects, with the migration number if there is one.
- **Upgrade note:** anything an operator must do.
```

The category is one of `Security`, `Behaviour change`, `Removed`, `Deprecated`, `Added`, `Changed`,
`Fixed`. API CI runs `python3 server/scripts/changelog.py check`, which rejects a fragment without a
valid `### <Category>: <title>` heading, an entry written directly under `## Unreleased` in
`CHANGELOG.md`, and committed merge-conflict markers. `changelog.py preview` shows the assembled
section. At release the fragments are folded into `CHANGELOG.md`.

## What review and CI look for

Eight checks are required on `main` and `develop`: **API CI OK**, **Web CI OK**, **E2E OK**,
**CodeQL OK**, **All-in-one OK**, **Secret Scanning**, **Workflow Lint** and **security-gate**; `develop`
also requires **Docs check**. Beyond
tests, CI enforces:

- **Every new route is documented** (`// @Router` annotation; the OpenAPI contract check fails
  otherwise) and **has an authorization gate** or an allowlist entry with a reason.
- **Route style** (`tools/lint/routestyle`): lowercase kebab-case paths, plural collections,
  `{snake_case}` parameters, the closed verb list for actions, no tenant in the path, no secrets in
  the URL. See [api-conventions.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/api-conventions.md).
- **Migrations are safe**: unique versions and expand-contract only (see
  [Database migrations](migrations.md)).
- **Lint on new code**: `go vet`, staticcheck and golangci-lint (pinned in `server/Makefile`) on the lines your
  branch adds (`make -C server lint-ci` locally); ESLint, Prettier and `tsc` for the web.
- **Security gate**: a pull request that touches authentication or authorization, tenant
  isolation, cryptography, the sensor protocol, the scope gate, upload and download handlers,
  the SSRF guard, CI workflows or deployment defaults (the list is `.github/security-paths.yml`)
  is labelled `security-sensitive` and gets an automated review comment. The `security-gate`
  check passes once a maintainer has reviewed it, added the `security-ack` label (contributors
  never add it) and no HIGH finding is open. Every other pull request passes at once.
- **Security scans**: secret scanning of your commits, tenant-scope analysis, govulncheck, Trivy,
  Semgrep, CodeQL.
- **Dependency Review** (pull requests only, not a required check): fails when a Go module, npm
  package or GitHub Action that the pull request adds or upgrades has a known high or critical
  advisory in the GitHub Advisory Database. Treat a red result as a blocker unless a maintainer
  agrees otherwise; dependencies already on `develop` are covered by govulncheck, `npm audit` and
  Trivy.
- **Contract report**: for an API change, CI comments on the pull request with the operations,
  parameters and route permissions that changed. Breaking changes are reported, and a reviewer
  decides whether they are intended.

Reviewers also check that:

- tenant isolation holds (the organization comes from the credential, every query is scoped);
- input from scans, imports and webhooks is treated as untrusted;
- tests cover the change, including the authorization and isolation paths;
- a feature is documented: user-facing behavior in these docs, design decisions in an RFC and an
  architecture note in `server/docs`.

## Licensing

The platform, sensor, CI and Tenable connector repositories are licensed under GPL-3.0; `sdk-go`, `ctis`, `contract`, `helm-charts`,
`openctem-ansible`, `programfeed` and `vulnfeed` under Apache-2.0; `sast-rules` under MIT (see each
repository's `LICENSE`). Contributions are accepted under the Contributor License Agreement below.

## Contributor License Agreement

Every outside contribution is accepted under the OpenCTEM Contributor License
Agreement (CLA). It keeps your copyright with you and grants the project a
license that lets it offer OpenCTEM under its open source license and under
other terms (for example a commercial license). The full texts are the
[Individual CLA](../legal/cla.md) and the
[Corporate CLA](../legal/cla-corporate.md).

### How to sign

1. Make sure the e-mail address of your commits is
   [added to your GitHub account](https://github.com/settings/emails). The
   check can only match commits that are linked to a GitHub account.
2. Open your pull request. If a commit author has not accepted the CLA yet,
   the `cla` check fails and comments on the pull request.
3. Read the agreement and post this comment on the pull request:

   ```text
   I have read the CLA Document and I hereby sign the CLA
   ```

   The check re-runs and passes. You sign once; the signature covers every
   repository of the `openctemio` organization and your earlier
   contributions. Post `recheck` to run the check again.
4. If you contribute as part of your job and your employer has rights in your
   work, your employer signs the [Corporate CLA](../legal/cla-corporate.md) as well.

The maintainer and the dependency bots are on the check's allowlist. A
maintainer who opens a pull request with someone else's commits makes sure
those authors have signed; the check also runs then for every commit linked
to another GitHub account.

### What is recorded

Your acceptance is recorded in a private repository that only the maintainer
can read: your GitHub username and numeric account id, the id and time of
your signing comment, and the repository and pull request where you signed.
No e-mail address is stored. The signing comment itself stays public on the
pull request. The record is kept for as long as the project distributes your
contribution, because it is the evidence of the license. To see or correct
your record, or to ask for its removal, write to info@openctem.io; anything
not needed as evidence of the license is removed.
