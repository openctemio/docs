---
title: Local setup
parent: Developers
nav_order: 1
---

# Local setup

This page runs the API and the web console from a checkout of
[openctemio/openctem](https://github.com/openctemio/openctem), with PostgreSQL and Redis in
containers.

## Prerequisites

| Tool | Version | Used for |
|---|---|---|
| Go | 1.27 (the toolchain pinned in `server/go.mod`) | the API |
| Node.js | 26 (`web/.nvmrc`) | the web console |
| Docker with Compose | recent | PostgreSQL 17, Redis 7, optional containerized API |
| GNU Make, Git | any recent | the root `Makefile` |

## 1. Clone and install

```bash
git clone https://github.com/openctemio/openctem.git
cd openctem
make setup      # go mod download (server/), npm ci (web/), git hooks, then make generate
```

`make setup` also generates the contract files (OpenAPI spec, web API types) that are not
committed; see [Generated files](generated-files.md). If you only have Docker, run
`make generate-docker` instead of the generate step.

Run Go commands from `server/` with `GOWORK=off`, as CI does, so a `go.work` file in a parent
directory is not picked up.

## 2. Configure the API

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

- `APP_ENV=development` must stay: an unset `APP_ENV` means `production`, which refuses to start
  without TLS to PostgreSQL and Redis.
- `APP_ENCRYPTION_KEY`, `FINGERPRINT_KEY` and `AUTH_JWT_SECRET` hold public development values
  that work as they are. The API refuses them whenever `APP_ENV` is not `development`; for
  anything else generate your own (`openssl rand -hex 32` for the first two,
  `openssl rand -hex 64` for the JWT secret). `FINGERPRINT_KEY` is required outside
  development.
- `DB_*` and `REDIS_*` already match the development Compose file (`openctem` / `secret` on
  `localhost`).

## 3. Start PostgreSQL and Redis

```bash
docker compose -f docker-compose.yml up -d postgres redis
```

The base Compose file publishes PostgreSQL on `5432` and Redis on `6379` (change with
`DB_EXTERNAL_PORT` and `REDIS_EXTERNAL_PORT`). These ports are for development only.

## 4. Apply the migrations

```bash
make migrate-up          # runs this tree's openctem-migrate with go run; nothing to install
```

## 5. Run the API

From the repository root:

```bash
make dev-api             # runs the API (go run ./cmd/server) on http://localhost:8080
```

or from `server/`, with hot reload:

```bash
make -C server install-tools   # once: golangci-lint, staticcheck, air, mockgen
make -C server dev             # air
```

Check it: `curl http://localhost:8080/health`.

### Alternative: the API in a container

```bash
cd server
make docker-dev          # postgres, redis and the API with air hot reload
```

The development container applies migrations on start, mounts the source and exposes the API on
`8080` and a Delve debugger on `2345`.

## 6. Run the web console

```bash
cd web
cp .env.example .env.local     # BACKEND_API_URL=http://localhost:8080
cd ..
make dev-web                   # next dev on http://localhost:3000
```

The console calls the API through its own server (`/api/v1/*` is proxied to `BACKEND_API_URL`), so
the browser only talks to `localhost:3000`.

## 7. Create the first users

The seed files create no users or organizations. Create them the way a real installation does,
with `bootstrap-admin`: a platform administrator, and the first organization with you as its
Owner.

```bash
cd server
SMTP_BASE_URL=http://localhost:3000 GOWORK=off go run ./cmd/bootstrap-admin \
  -db "postgres://openctem:secret@localhost:5432/openctem?sslmode=disable" \
  -email admin@example.com -no-backup \
  -org-name "Dev" -org-slug dev -org-owner-email you@example.com
```

Open the printed one-time `/set-password#token=...` link to choose the Owner's password, then sign
in at `http://localhost:3000/login`. The platform administrator does not use the main
application: it signs in on the platform console, a separate Next.js app (step 8).

## 8. Run the platform console (optional)

The platform console (organizations, sign-up policy, platform sensors, system e-mail) is its
own application with its own site. To run it locally, start the API's console listener and the
console app. In `server/.env` set `ADMIN_LISTEN_ADDR=127.0.0.1:8081` and restart the API; then:

```bash
cd web
ADMIN_API_URL=http://localhost:8081 npm run dev:console   # http://localhost:3001
```

Sign in with the printed temporary password; the first sign-in asks you to choose a password
and enroll an authenticator.

## Seed data

`server/migrations/seed/` holds optional data:

| File | What | How |
|---|---|---|
| `seed_required.sql` | data the system needs (currently none; everything is created at run time) | `make -C server seed-required` or `make -C server docker-seed-required` |
| `seed_test.sql` | a placeholder for development data | never in production |
| `seed_components_demo.sql` | demo CVEs, assets, packages and findings; attaches to the first organization whose name or slug contains `org`, and stops if there is none (the `dev` organization created above does not match) | Export `DATABASE_URL` for your database, then `go run ./cmd/seed -file migrations/seed/seed_components_demo.sql` from `server/` |

To start again from an empty database: `make -C server db-fresh` (drops the `public` schema in the
Docker PostgreSQL, applies the migrations and the required seed).

## Optional: a sensor

To run scans locally, start a sensor from [openctemio/sensor](https://github.com/openctemio/sensor)
and pair it with your organization: see [Sensors](../sensors/index.md). Point it at
`http://localhost:8080` (development only; real installations use HTTPS).

## Troubleshooting

| Symptom | Fix |
|---|---|
| `APP_ENCRYPTION_KEY has invalid length` | replace the placeholder in `.env` (step 2) |
| "Generated contract files are missing", `api.types` not found | `make generate` (or `make generate-docker`) at the repository root |
| The API refuses to start: schema behind | apply the migrations (step 4) |
| `connection refused` to PostgreSQL | `docker compose -f server/docker-compose.yml ps`; check `DB_HOST`/`DB_PORT` |
| golangci-lint reports issues you did not touch | lint only new code: `make -C server lint-new` |
