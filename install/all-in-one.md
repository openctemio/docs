---
title: All-in-one image
parent: Install
nav_order: 3
---

# Install the all-in-one image
{: .no_toc }

`ghcr.io/openctemio/openctem` runs the API, the web console, the platform
console and the gateway in one container. PostgreSQL and Redis are external: bring your own (managed or
self-hosted). Use it when you already operate PostgreSQL and Redis, or want a
single container to manage. For a self-contained stack with bundled datastores,
use [Docker Compose](docker-compose.md).

1. TOC
{:toc}

---

## What is inside

| Process | Listens on | Notes |
|---|---|---|
| Gateway (Caddy) | `443` (`80` in TLS mode `http`), `8443` for the platform console's site | Same configuration as the Compose gateway: [TLS and the gateway](tls-and-gateway.md). |
| API | `127.0.0.1:8080`, its console listener on `127.0.0.1:8081` | `0.0.0.0:8080` with `GATEWAY=off`. |
| Job signer | a Unix socket only | Signs every job before a sensor gets it. It creates its key in `/data/signer` on the first start. |
| Web console | `127.0.0.1:3000` | `0.0.0.0:3000` with `GATEWAY=off`. |
| Platform console | `127.0.0.1:3001` | Reached only through the gateway's console site (`OPENCTEM_ADMIN_SITE`, default `port`). Not started with `GATEWAY=off`. |

On start the container applies the database migrations (`MIGRATE_ON_START=true`)
under a PostgreSQL advisory lock, so several replicas never migrate at once, and
then starts the processes. Each output line is prefixed `[api]`, `[web]`,
`[console]`, `[gateway]`, `[signer]`, `[migrate]` or `[supervise]`. If any process exits, the container
stops with that process's exit code, so your restart policy restarts it. The
image's health check passes only when every process answers.

The image is published for `linux/amd64` and `linux/arm64`.

## Requirements

- PostgreSQL 17 (recommended; 16 and 18 are supported) with the extensions `pgcrypto`, `pg_trgm` and `uuid-ossp`
  available, reachable over TLS.
- Redis 7 with TLS and a password of at least 32 characters.
- A volume for `/data`.
- About 1 vCPU and 2 GB for the container at the Evaluation size, 2.5 vCPU and
  3 GB at Small; PostgreSQL and Redis are sized separately (see
  [Sizing](sizing.md#all-in-one-image)).

The image runs in production mode unless you say otherwise: an unset `APP_ENV`
means `production`, so a container started without configuration refuses to
start until the production checks pass. In particular it needs:

- `DB_SSLMODE=require` or `verify-full` (the default `disable` is refused);
- `REDIS_PASSWORD` of at least 32 characters and `REDIS_TLS_ENABLED=true`, plus
  `REDIS_TLS_CA_FILE` when the Redis certificate comes from a private CA;
- an `APP_ENCRYPTION_KEY` and a `FINGERPRINT_KEY` (at least 32 characters
  each; `FINGERPRINT_KEY` keys the identity of every secret finding, so keep it
  stable and never rotate it with the encryption key). `AUTH_JWT_SECRET` is
  optional: the session secret is derived from the encryption key.

A secret that still holds example text (`openssl rand -hex 32`, `<CHANGE_ME...>`,
`changeme`) is refused in every mode. The full list is in
[Production checks](../configuration/environment-variables.md#production-checks).

{: .note }
For a short, non-production trial without TLS to the datastores, set
`APP_ENV=development` explicitly. Never use it for real data: development mode
skips the checks above, accepts the development secrets published in the
repository and sends no HSTS header.

## 1. Prepare the database roles

Run the least-privilege script from the release once, as a PostgreSQL superuser,
against the OpenCTEM database. It creates `openctem_migrator` (owns the schema,
runs migrations) and `openctem_app` (the API: read and write rows only), and the
extensions:

```bash
git clone https://github.com/openctemio/openctem.git
git -C openctem checkout {{ site.data.versions.platform }}
export APP_DB_PASSWORD="$(openssl rand -hex 24)"
export MIGRATOR_DB_PASSWORD="$(openssl rand -hex 24)"
psql "postgres://postgres@db.example.com:5432/openctem?sslmode=require" \
  -v ON_ERROR_STOP=1 \
  -v app_password="$APP_DB_PASSWORD" \
  -v migrator_password="$MIGRATOR_DB_PASSWORD" \
  -f openctem/{{ site.data.versions.backend_dir }}/deploy/postgres/least-privilege-roles.sql
```

The script is idempotent; re-run it after restoring a dump and after every
upgrade, so tables a release adds get their grants (the all-in-one image runs
the migrations but does not run this script). To give the platform console's
identity tables their own role, add `-v admin_user=openctem_console -v
admin_password="$(openssl rand -hex 24)"` and set `DB_ADMIN_USER` and
`DB_ADMIN_PASSWORD` in `openctem.env`. `bootstrap-admin` and the
migrations connect as `DB_MIGRATE_USER`.

## 2. Write the environment file

The command below writes `openctem.env` and generates the secrets. It uses the
passwords exported in step 1; set `REDIS_PASSWORD` to your Redis password first.
Replace the host names with yours.

```bash
export REDIS_PASSWORD='your-redis-password'
umask 077
cat > openctem.env <<EOF
OPENCTEM_HOSTNAME=ctem.example.com
OPENCTEM_TLS_MODE=internal
APP_URL=https://ctem.example.com
PLATFORM_CA_CERT_FILE=/data/ca/openctem-root-ca.crt
OPENCTEM_ADMIN_BIND=127.0.0.1

APP_ENV=production
AUTH_PROVIDER=local
APP_ENCRYPTION_KEY=$(openssl rand -hex 32)
FINGERPRINT_KEY=$(openssl rand -hex 32)

DB_HOST=db.example.com
DB_PORT=5432
DB_NAME=openctem
DB_SSLMODE=require
DB_USER=openctem_app
DB_PASSWORD=${APP_DB_PASSWORD:?run step 1 first}
DB_MIGRATE_USER=openctem_migrator
DB_MIGRATE_PASSWORD=${MIGRATOR_DB_PASSWORD:?run step 1 first}

REDIS_HOST=redis.example.com
REDIS_PORT=6379
REDIS_PASSWORD=${REDIS_PASSWORD:?set REDIS_PASSWORD}
REDIS_TLS_ENABLED=true
EOF
```

`APP_ENV=production` and `AUTH_PROVIDER=local` are also what the API uses when
the variables are unset; the file sets them so the intent is visible.
`OPENCTEM_ADMIN_BIND` tells the gateway that the console port is published on
the server itself only, as in [step 4](#4-run-the-container). Without it the
console refuses a connection that comes through an SSH tunnel.
Leave `PLATFORM_CA_CERT_FILE` out in TLS mode `acme`.

If the Redis certificate is not publicly trusted, mount its CA certificate
(`-v /etc/openctem/redis-ca.crt:/etc/openctem/redis-ca.crt:ro`) and add
`REDIS_TLS_CA_FILE=/etc/openctem/redis-ca.crt`.

{: .warning }
Back up `openctem.env`. `APP_ENCRYPTION_KEY` is needed to read the credentials
stored in the database, and `FINGERPRINT_KEY` to recognize known secret
findings. An install that already stores secret findings sets
`FINGERPRINT_KEY` to its current `APP_ENCRYPTION_KEY` value, the key those
fingerprints were made with.

## 3. Check the configuration

Validate the env file before the first start. `-check-config` loads the
configuration the way the API does, prints the first problem or a one-line
summary (never a secret value), exits `0` (valid) or `1` (invalid), and connects
to nothing:

```bash
docker run --rm --env-file openctem.env \
  --entrypoint /opt/openctem/api/server \
  ghcr.io/openctemio/openctem:{{ site.data.versions.platform }} -check-config
```

```text
configuration valid: APP_ENV=production AUTH_PROVIDER=local SIGNUP_MODE=disabled
```

A refusal names the setting, for example
`configuration INVALID: database SSL must be enabled in production (use 'require' or 'verify-full')`.

To verify the image signature before you run it, see
[Verify a release](../operations/versioning.md#verify-a-release).

## 4. Run the container

```bash
docker volume create openctem-data
docker run -d --name openctem --restart unless-stopped \
  -p 443:443 -p 127.0.0.1:8443:8443 \
  -v openctem-data:/data \
  --memory 3g --log-opt max-size=50m --log-opt max-file=5 \
  --env-file openctem.env \
  ghcr.io/openctemio/openctem:{{ site.data.versions.platform }}
docker logs -f openctem
```

Keep Docker's default capabilities. The container starts as root only to prepare
`/data` and to start each process as its own user, without capabilities; with
`--cap-drop ALL` it stops at start (exit code 64), because it cannot switch users.
`--user 1001` also works, but then all processes share one user: use that for an
evaluation only.

`8443` is the platform console's site. Three ways to reach it:

- **SSH tunnel** (the command above): `ssh -L 8443:127.0.0.1:8443 you@<host>`,
  then `https://localhost:8443/`.
- **A private or VPN address of the server:** publish it there
  (`-p 10.0.0.5:8443:8443`) and remove `OPENCTEM_ADMIN_BIND` from
  `openctem.env`. Never use a public address: Docker publishes a port past the
  host firewall.
- **Its own DNS name on port 443:** `OPENCTEM_ADMIN_SITE=host` and
  `OPENCTEM_ADMIN_HOST`.

The console answers only the networks in `OPENCTEM_ADMIN_ALLOWED_CIDRS` (private
networks by default); the image gives the API the same list.
`OPENCTEM_ADMIN_SITE=off` removes the console.

Wait for the API's `application started` line, then check:

```bash
docker cp openctem:/data/ca/openctem-root-ca.crt .
curl --cacert openctem-root-ca.crt https://ctem.example.com/health
```

Next: [create the first administrator](first-admin.md). The `bootstrap-admin`
tool is in the image:

```bash
docker exec openctem /opt/openctem/api/bootstrap-admin \
  -email=admin@example.com -backup-email=breakglass@example.com \
  -org-name="Example Corp" -org-owner-email=owner@example.com
```

It reads the database settings from the container's environment. Then sign in
to the platform console (`https://localhost:8443/` through the tunnel, or your
console host name), as described in [First administrator](first-admin.md#sign-in).

## The `/data` volume

| Path | Holds |
|---|---|
| `/data/attachments` | Uploaded attachments and finding evidence (`STORAGE_LOCAL_PATH`). |
| `/data/gateway` | Gateway certificates, the ACME account and the internal CA's private key. |
| `/data/signer` | The job signer's key and its state. Sensors trust this key. |
| `/data/sensor-ca` | The CA that signs sensor certificates. |
| `/data/ca/openctem-root-ca.crt` | The internal CA's root certificate, for sensors and browsers (TLS mode `internal`). |

Without a volume a new container loses the attachments and creates a new CA and a
new signing key, and sensors stop trusting the platform. Back the volume up with
the database.

## TLS modes

`OPENCTEM_TLS_MODE` works as in the Compose stack
([TLS and the gateway](tls-and-gateway.md)):

- `internal` (image default): the gateway's own CA, for a DNS name or an IP
  address.
- `acme`: Let's Encrypt; also set `ACME_EMAIL`. Port 443 must be reachable from
  the internet.
- `files`: your certificate. Mount the directory holding `tls.crt` (full chain)
  and `tls.key` at `/certs`: `-v /etc/openctem/tls:/certs:ro`. The gateway's user
  (uid 1004) must be able to read both files.
- `http`: plain HTTP on port 80 behind your own TLS proxy. Also set
  `OPENCTEM_ALLOW_PLAIN_HTTP=true` and `OPENCTEM_TRUSTED_PROXIES` (your proxy's
  address), and publish the port only to the proxy:
  `-p 127.0.0.1:8081:80` instead of `-p 443:443`.

## Without the gateway

`GATEWAY=off` serves the API on port 8080 and the web console on port 3000
directly, with no TLS, and does not start the platform console (set
`OPENCTEM_CONSOLE_STANDALONE=true` to start it on `127.0.0.1:3001` when you
front it in the same network namespace, and never publish 3001). Your own proxy must then terminate TLS and route exactly
as the gateway does (sensor, SCIM, MCP, webhook, SAML and WebSocket paths, and
API-key requests, to the API; everything else to the console). The routing table
is in [TLS and the gateway](tls-and-gateway.md#routing). Prefer `GATEWAY=on` with
TLS mode `http` behind your proxy: the routing then stays in the image.

## Upgrading

Read the release's row in [Upgrading](../operations/upgrade.md) and back up. Then pull
the new tag and recreate the container with the same volume and env file, and the same
options as in [step 4](#4-run-the-container). Migrations run on start. An env file
written before v0.34.0 needs the line `OPENCTEM_ADMIN_BIND=127.0.0.1` when the console
port is published on `127.0.0.1`. Re-run the role script afterwards
([step 1](#1-prepare-the-database-roles)).

```bash
NEW_VERSION={{ site.data.versions.platform }}   # the release you upgrade to
docker pull ghcr.io/openctemio/openctem:$NEW_VERSION
docker run --rm --env-file openctem.env --entrypoint /opt/openctem/api/server \
  ghcr.io/openctemio/openctem:$NEW_VERSION -check-config
docker rm -f openctem
docker run -d --name openctem --restart unless-stopped \
  -p 443:443 -p 127.0.0.1:8443:8443 -v openctem-data:/data --env-file openctem.env \
  ghcr.io/openctemio/openctem:$NEW_VERSION
```

Security keys and passkeys of the console are bound to the console's origin. The image derives
`ADMIN_PUBLIC_URL` from the gateway's console site settings. To use another origin, add
`ADMIN_PUBLIC_URL=https://admin.ctem.example.com` to `openctem.env` and recreate the container;
changing it later makes registered keys unusable.

## Hosted service

For a hosted, multi-tenant service set `MANAGED_SERVICE=true` in
`openctem.env`. It changes defaults only (for example, platform sensors need a
verified domain before they scan a target) and needs no other setting. See
[Docker Compose](docker-compose.md#hosted-service).

All environment variables: [Environment variables reference](../configuration/environment-variables.md#all-in-one-image).
