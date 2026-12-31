---
title: Docker Compose
parent: Install
nav_order: 2
---

# Install with Docker Compose
{: .no_toc }

The production Compose stack runs the gateway, the web console, the platform
console, the API, PostgreSQL and Redis on one host. Only the gateway publishes
ports: one HTTPS port (443) for browsers, sensors and API clients, and the
platform console's own site: port 8443, published on the server itself only, or
its own host name.

1. TOC
{:toc}

---

## Before you start

- A Linux host sized as in [Sizing](sizing.md).
- Docker Engine 24 or later with the Compose plugin 2.24 or later (`docker compose version`). On
  Ubuntu the installer offers to install them.
- Port 443 free on the host, and the DNS name or IP address clients will use.
- For the [by-hand install](#by-hand-install) only: `git` and `openssl`.

## One-command install

The release ships a signed Compose bundle and an installer that takes a Linux host from nothing to a
running, healthy stack. Run this in an empty directory (the block is the release's own, rendered for
{{ site.data.snippets.version }}):

```bash
{% include generated/snippets/install/one-command.sh %}
```

Nothing runs before two checks pass: the keyless signature of the release's `checksums-sha256.txt`
(it must name the release workflow at exactly this tag; cosign runs in the container the installer
pins by digest, so the host needs no cosign) and the bundle's SHA-256. Never pipe a downloaded script
into a shell.

The installer checks Docker Engine and the Compose plugin, the host's memory, disk, ports, network,
DNS and clock, and asks at most five questions with defaults: the host name or address, the e-mail
for a Let's Encrypt certificate (asked only for a DNS name; empty keeps the gateway's own certificate
authority), the first administrator, a break-glass administrator (a different e-mail) and the bundled
sensor (it fetches the vulnerability feed and does not scan yet: to scan,
[add a sensor](../quickstart.md#6-add-a-sensor)). It then asks the recovery passphrase and the kit's file name. It prints its plan and asks before it changes anything. Then it writes `.env` through
`setup.sh`, verifies the keyless signature of every release image, runs the configuration check,
starts the stack, waits until it is healthy, writes the [recovery kit](#recovery-kit), creates the two
platform administrators and prints the addresses (the app, the platform console) and each
administrator's temporary password, once.

The platform console opens only on the server itself until you decide otherwise: from your computer,
use an SSH tunnel (`ssh -L 8443:127.0.0.1:8443 you@<host>`, then `https://localhost:8443/`), or
install with `--admin-bind <private or VPN address of the server>` or `--admin-host <its own DNS
name>` ([Platform console](#platform-console)).

It creates no organization unless you pass `--org-name` and `--org-owner-email`: create it in the
platform console ([Quickstart](../quickstart.md#3-create-the-first-organization)).

All options, as the release prints them (`./install.sh --help`):

```text
{% include generated/snippets/help/install.txt %}
```

The installer also runs the platform's own Tenable.sc connector, as its own container, when the platform has a host name (v0.33.2 and later; it is used only on an installation with one organization): pass `--no-tenable-connector` to leave it out, or `--tenable-connector` to ask for it. See [Where the connector runs](../sensors/connector-tenable.md#where-the-connector-runs).

Without a person at a terminal, give every answer as an option or an `OPENCTEM_INSTALL_*` variable; a
missing required answer is an error and `--yes` never asks. The one-time credentials then go only to
a new file given with `--credentials-file` (mode 0600; read it, then delete it):

```bash
./install.sh --yes --host ctem.example.com \
  --admin-email admin@example.com --backup-admin-email breakglass@example.com \
  --credentials-file /root/openctem-first-admin.txt \
  --recovery-kit-out /root/openctem-recovery-kit.age \
  --recovery-passphrase-file /root/recovery-passphrase.txt
```

<a id="recovery-kit"></a>**Recovery kit.** The installer also writes the recovery kit: one file, encrypted with
age, with what a restore needs besides the database (the secrets of `.env`, the job signer's key, the
internal and sensor certificate authorities and the backup key). At a terminal it asks a recovery
passphrase twice (at least 12 characters, nothing echoed) and the file name (default
`~/openctem-recovery-kit-<host>-<date>.age`, mode 0600, never written over an existing file), writes
the kit once the stack is healthy, prints a 6-character check code and asks for it back; this step
cannot be skipped. Unattended, `--recovery-passphrase-file` (the passphrase on its first line; delete
the file afterwards) and `--recovery-kit-out` write it; without them the install writes no kit and
finishes with one warning naming the command to run. The installer also creates
`backup-secrets/cipher_pass` (mode 0600) when it is missing. Copy the kit off the server and keep the
passphrase apart from it. See [Backup and restore](../operations/backup-restore.md#recovery-kit) for
the restore drill.

**Encrypted backups.** From v0.36.4 the installer also asks whether to encrypt backups with the
recovery passphrase. The default is no. Unattended, add `--encrypt-backups` to the command above.
Without the passphrase an encrypted backup cannot be restored. See
[Encrypt the backups](../operations/backup-restore.md#encrypt-the-backups).

The installer is idempotent: an existing `.env` is reused and never overwritten, a rerun against a
healthy stack recreates nothing, and an answer that differs from the existing `.env` is an error
naming the line to change. It records the compose file set in `.env` (`COMPOSE_FILE`), so later
`docker compose` commands and upgrades use the same files. `setup.sh --set NAME=VALUE` (and
`install.sh --set`) writes any other setting into a new `.env`; a typed secret is checked for
characters that would break a connection URL or Compose, and for its length. Back up `.env` after it
finishes.

## By-hand install

The steps below are what the installer runs, for operators who prefer to run them by hand or work
from a git checkout. From a git checkout of a release tag, `cd {{ site.data.versions.backend_dir }}/deploy && ./install.sh`
also works; a checkout that is not at a release tag needs `--version vX.Y.Z`.

## 1. Get the deployment files

The files live in `{{ site.data.versions.backend_dir }}/deploy/` of the
[openctem repository](https://github.com/openctemio/openctem) at the release you deploy.
Check out that release, so the files match the images. The backend directory is `api/` in
releases up to v0.21.x and `server/` from v0.22.0 (the files themselves did not change); the
commands on this page name the one of {{ site.data.versions.platform }}:

```bash
git clone https://github.com/openctemio/openctem.git
cd openctem
git checkout {{ site.data.versions.platform }}         # the release you deploy
cd {{ site.data.versions.backend_dir }}/deploy
```

| File | Purpose |
|---|---|
| `docker-compose.yml` | The stack. |
| `docker-compose.http-redirect.yml` | Overlay: also publish port 80, redirecting to HTTPS. |
| `docker-compose.plain-http.yml` | Overlay: plain HTTP behind your own TLS proxy (TLS mode `http`). |
| `docker-compose.sensor-passthrough.yml` | Overlay: sensors reach the platform on the same port 443, routed to the API's mutual-TLS listener (see [Transport](../sensors/transport.md)). |
| `docker-compose.sensor.yml` | Overlay: a bundled sensor, enrolled as a shared sensor of the installation (see [Overlays](#overlays)). |
| `docker-compose.clamav.yml` | Overlay: malware scanning of uploaded files (see [File storage](../configuration/file-storage.md)). |
| `docker-compose.backup.yml` | Overlay: scheduled backups with a status file the console health page reads (see [Backup and restore](../operations/backup-restore.md)). |
| `docker-compose.tenable-connector.yml` | Overlay: the platform's own Tenable.sc connector, in its own container (the installer adds it when the platform has a host name; see [Where the connector runs](../sensors/connector-tenable.md#where-the-connector-runs)). |
| `docker-compose.relay-sensor.yml` | Overlay: a feed relay sensor, so the API needs no outbound access (see [Vulnerability feed](#vulnerability-feed)). |
| `docker-compose.job-signer.yml` | Overlay: the optional signed-jobs steps (key set, scope ledger). The signer itself is part of the base file (see [Signed jobs](#signed-jobs)). |
| `openctem` | Operator commands of this deployment: `./openctem recovery-kit` and `./openctem relay-command`. |
| `support.sh` | `./support.sh doctor` checks the installation; `./support.sh bundle` writes a support bundle (see [Support](../operations/support.md)). |
| `lib/` | Shell code shared by `install.sh` and `openctem`. |
| `setup.sh` | Writes `.env` with generated secrets (see step 2). |
| `.env.example` | Settings template. |
| `backup.sh` | Backup, restore check and restore (see [Backup and restore](../operations/backup-restore.md)). |
| `gateway/` | Gateway configuration (Caddyfile, TLS modes, entrypoint). |
| `postgres/least-privilege-roles.sql` | Creates the database roles the stack uses. |
| `sensor/` | The bundled sensor's local policy and seccomp profile (used by `docker-compose.sensor.yml`). |

## 2. Create `.env`

`./setup.sh ctem.example.com` writes `.env` (mode 600) with the host name and
freshly generated secrets, including `FINGERPRINT_KEY`; add
`--acme you@example.com` for a Let's Encrypt certificate. It never overwrites
an existing `.env`. The platform console's site has its own options
(`--admin-site port|host|off`, `--admin-host`, `--admin-port`, `--admin-bind`,
`--admin-cidrs`); see [Platform console](#platform-console). Run
`./setup.sh --help` for the list.

To do it by hand instead, copy the template and fill in a value for every secret. The commands below
generate them; `.env` does not run commands itself.

```bash
cp .env.example .env
for v in DB_SUPERUSER_PASSWORD DB_MIGRATE_PASSWORD DB_ADMIN_PASSWORD DB_PASSWORD REDIS_PASSWORD; do
  sed -i "s|^$v=.*|$v=$(openssl rand -hex 24)|" .env
done
for v in APP_ENCRYPTION_KEY FINGERPRINT_KEY METRICS_TOKEN; do
  sed -i "s|^$v=.*|$v=$(openssl rand -hex 32)|" .env
done
chmod 600 .env
```

Then edit `.env` and set where clients reach the platform:

```bash
OPENCTEM_HOSTNAME=ctem.example.com          # DNS name or IP clients use
# OPENCTEM_PUBLIC_URL=https://ctem.example.com:8443  # only when browsers use a port other than 443
OPENCTEM_TLS_MODE=internal                  # internal | acme | files | http
```

`OPENCTEM_VERSION` is the release every platform image runs. `./setup.sh`
writes it into `.env`: from `--version vX.Y.Z`, else from the release you
checked out (`{{ site.data.versions.backend_dir }}/deploy/VERSION` in a release tag's checkout, else the tag). From
a branch checkout it stops and asks for `--version`. When you write `.env` by
hand, set `OPENCTEM_VERSION={{ site.data.versions.platform }}` yourself: since v0.16.0 the compose file
carries no default. The image names default to the current ones
(`ghcr.io/openctemio/{{ site.data.versions.server_image }}`, `openctem-web`, `openctem-console`,
`openctem-gateway`, `migrations`). Run the release of the files you checked
out.

{: .warning }
Back up `.env`. `APP_ENCRYPTION_KEY` encrypts the credentials stored in the
database (integration tokens, SMTP passwords, identity-provider secrets): a
database backup is useless for those without it. `FINGERPRINT_KEY` keys the
identity of every secret finding: changing it makes every known secret open a
second finding, so never rotate it together with `APP_ENCRYPTION_KEY`. (Sessions
are signed with a key derived from `APP_ENCRYPTION_KEY`; an optional
`AUTH_JWT_SECRET` lets you rotate the encryption key without signing everyone
out.)

Choose the TLS mode in [TLS and the gateway](tls-and-gateway.md). `internal`
works for any name or IP address with no further setup.

The template creates four database roles: `DB_SUPERUSER` (`postgres`, used only
to initialise the database and to create the others), `DB_MIGRATE_USER`
(`openctem_migrator`, owns the schema and runs migrations), `DB_USER`
(`openctem_app`, the API: read and write rows only) and `DB_ADMIN_USER`
(`openctem_console`, the only role that writes the platform console's identity
tables: administrators, console sessions and approvals). Leaving
`DB_MIGRATE_USER` unset runs everything as `DB_USER` instead. The `db-roles` job
creates the roles on every `up`, and `db-grants` runs the same script again after
the migrations so a table a release adds gets its grants before the API starts
(see [Upgrading to a new release](#upgrading-to-a-new-release)).

Platform e-mail (SMTP), the legal texts and the CAPTCHA keys are not part of
`.env`: set them in the platform console (**Settings**, **Email**, **Legal**,
**CAPTCHA**; see [Console settings](../user-guide/11-platform-administration.md)). The old `SMTP_*` and
`LEGAL_*` variables are gone and the API refuses to start while an `SMTP_*`
server variable is set. The CAPTCHA keys can be pinned from the environment
(`CAPTCHA_TURNSTILE_SITE_KEY` with `CAPTCHA_TURNSTILE_SECRET`, in a
`docker-compose.override.yml` listed in `COMPOSE_FILE`; see
[Setting other variables](#setting-other-variables)); the console then shows them as locked.

## 3. Start the stack

Check the configuration first. `-check-config` validates the API settings from
`.env` the way the API does at start-up, prints the first problem or a one-line
summary (never a secret value) and exits `0` (valid) or `1`, without connecting
to anything:

```bash
docker compose run --rm --no-deps api -check-config
```

A secret that still holds example text (`openssl rand -hex 32`, `<CHANGE_ME...>`,
`changeme`) is refused with a message naming the variable.

Then start it:

```bash
docker compose up -d
docker compose ps -a
```

The one-shot jobs `datastore-tls`, `db-check`, `db-roles`, `migrate`, `db-grants` and
`gateway-init` run and exit with code 0; `gateway`, `web`, `console`, `api`, `signer`,
`postgres` and `redis` stay up. The first start takes a minute or two while
PostgreSQL initialises and the migrations run.

Check the platform from the host:

```bash
curl --cacert ca/openctem-root-ca.crt https://ctem.example.com/health
```

(With `acme` or `files` and a publicly trusted certificate, drop `--cacert`.)
`/health` answers `200` once the API is up.

Next: [create the first administrator and organization](first-admin.md).

## What runs

| Service | Image | Role |
|---|---|---|
| `gateway-init` | `openctem-gateway` | Gives the gateway's volumes to its user (uid 1000), then exits. |
| `gateway` | `openctem-gateway` | The only published service: TLS and routing on port 443. Caddy with the layer-4 module, non-root. |
| `web` | `openctem-web` | Web console (Next.js), internal port 3000. |
| `console` | `openctem-console` | Platform console (Next.js), internal port 3000: its own app, served by the gateway on its own site. It reaches the API's console listener (internal port 8081). |
| `api` | `{{ site.data.versions.server_image }}` | API (Go), internal port 8080. Runs the background jobs too. |
| `signer` | `{{ site.data.versions.server_image }}` | Job signer: signs every job before a sensor gets it, no network, internal socket to the API. |
| `recovery-kit` | `{{ site.data.versions.server_image }}` | One-off (profile `tools`): reads what a restore needs besides the database dump and writes it as one encrypted file. Run it through `./openctem recovery-kit` (see [Backup and restore](../operations/backup-restore.md#recovery-kit)); not started by `up`. |
| `tenable-connector`, `tenable-connector-enrollment` | `connector-tenable`, `{{ site.data.versions.server_image }}` | The platform's own Tenable.sc connector and its one-off enrollment. Added by the installer when the platform has a host name (overlay `docker-compose.tenable-connector.yml`). |
| `migrate` | `migrations` | Applies database migrations, then exits. |
| `bootstrap-admin` | `{{ site.data.versions.server_image }}` | One-off (profile `tools`): creates the first administrator and organization; not started by `up`. |
| `db-check` | `migrations` | From v0.38.3: refuses a database with a migration this release does not ship, before any job changes it, then exits. |
| `db-roles` | `postgres:17` | Creates or repairs the least-privilege roles before the migrations, then exits. |
| `db-grants` | `postgres:17` | The same script again after the migrations, so tables a migration just created get their grants before the API starts, then exits. |
| `datastore-tls` | `postgres:17` | Issues a private CA and server certificates for PostgreSQL and Redis, renews them when they are within 30 days of expiry, then exits. |
| `postgres` | `postgres:17` | Database, TLS on. |
| `redis` | `redis:7-alpine` | Cache, queues and rate-limit state; TLS only, password required. |

The API runs with `APP_ENV=production`, which refuses a database or Redis
connection without TLS; the `datastore-tls` job is what makes the bundled
datastores satisfy that. All containers log to Docker's `json-file` driver,
rotated at 50 MB with 5 files kept.

### Volumes

| Volume | Holds | Back up |
|---|---|---|
| `postgres-data` | The database. | Yes, with `backup.sh` (see [Backup and restore](../operations/backup-restore.md)). |
| `api-data` | Uploaded attachments, finding evidence and the sensor CA that signs sensor gRPC certificates (`/app/data`). | Yes. Losing the sensor CA makes sensors on gRPC stop until they get a certificate from the new one (see [Sensor transport](../sensors/transport.md#platform-side-the-sensor-ca)). |
| `api-tmp` | The API's system temp directory (`/tmp`): uploaded archives and form files are spooled here, and feed bundles are staged here. | No. |
| `gateway-data` | Certificates, the ACME account and the internal CA's private key. | Yes, in TLS mode `internal`: losing it creates a new CA that sensors and browsers do not trust. |
| `gateway-config` | Caddy's runtime configuration. | No. |
| `datastore-tls` | The private CA and certificates of PostgreSQL and Redis. | No (re-issued when missing). |
| `redis-data` | Redis append-only file. | No. |
| `signer-pub` | The job signer's public key, read-only for the API and the connector. | No (re-created from the signer's keys). |
| `tenable-connector-data` | The own connector's identity and queued results (overlay `docker-compose.tenable-connector.yml`). | Yes, like a credential. |

The bundled shared sensor and the job signer add their own volumes (`sensor-data`;
`signer-keys`, `signer-state`, `signer-socket`), described under
[Overlays](#overlays).

Never run `docker compose down -v`: it deletes the volumes.

## Platform console

Platform administrators work in the platform console, not in the organization
web console. It is its own app on its own site, set by `OPENCTEM_ADMIN_SITE`:

| Value | Where the console is |
|---|---|
| `port` (default) | `https://<OPENCTEM_HOSTNAME>:<OPENCTEM_ADMIN_PORT>/` (8443), published on `OPENCTEM_ADMIN_BIND`. Needs no extra DNS name. |
| `host` | `https://<OPENCTEM_ADMIN_HOST>/`, its own DNS name on port 443 (must differ from `OPENCTEM_HOSTNAME`). Recommended for production: the browser then isolates the console from the main site. |
| `off` | No console site. |

**Port mode: how to reach it.** From v0.34.0 the port is published on `127.0.0.1` only
(`OPENCTEM_ADMIN_BIND`, the default), so another computer cannot open it directly. Choose one:

- an SSH tunnel: `ssh -L 8443:127.0.0.1:8443 you@<host>`, then open `https://localhost:8443/`;
- set `OPENCTEM_ADMIN_BIND` in `.env` to one private or VPN IPv4 address of the server
  (`--admin-bind` in `install.sh` and `setup.sh`), run `docker compose up -d` and open
  `https://<OPENCTEM_HOSTNAME>:8443/` from that network. Do not use a public address,
  `0.0.0.0` or IPv6: the host firewall does not filter a published port.

In both modes the site then answers only the networks in `OPENCTEM_ADMIN_ALLOWED_CIDRS`
(loopback and private networks by default); set `0.0.0.0/0 ::/0` only behind an access
gateway. A proxy or load balancer in front must be listed in `OPENCTEM_TRUSTED_PROXIES`,
or the console refuses what it forwards.
`setup.sh` prints the address it configured. What the console offers is
described in [the console guide](../user-guide/11-platform-administration.md). The port is not a security
control; the controls are the separate origin, the network list, the console's
own sign-in with a second factor, step-up and its audit log.

Security keys and passkeys of the console are bound to the console's exact origin.
`setup.sh` writes it as `OPENCTEM_ADMIN_PUBLIC_URL` in `.env` and the stack passes it to the
API as `ADMIN_PUBLIC_URL`. If you wrote `.env` by hand, set it
(`https://<OPENCTEM_ADMIN_HOST>` in host mode, `https://<OPENCTEM_HOSTNAME>:<OPENCTEM_ADMIN_PORT>`
in port mode) and run `docker compose up -d api`; left empty, registering a key fails
("Error validating origin" in the API log). Changing it later makes registered keys unusable.

## Setting other variables

The `api` service passes a fixed list of variables from `.env` to the API:
`APP_ENV`, `ADMIN_PUBLIC_URL`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_ADMIN_USER`,
`DB_ADMIN_PASSWORD`, `DB_NAME`, `DB_SSLMODE`, `REDIS_HOST`, `REDIS_PORT`,
`REDIS_DB`, `REDIS_PASSWORD`, `REDIS_TLS_ENABLED`, `REDIS_TLS_CA_FILE`,
`LOG_LEVEL`, `LOG_FORMAT`, `AUTH_PROVIDER`, `AUTH_JWT_SECRET`,
`APP_ENCRYPTION_KEY`, `APP_ENCRYPTION_KEY_PREVIOUS`, `FINGERPRINT_KEY`,
`APP_TEMPLATE_SIGNING_KEY`, `APP_CONTENT_SIGNING_KEY`, `SIGNUP_MODE`,
`SELF_SERVICE_START_LIMITS`, `VERSION_CHECK_ENABLED`, `VERSION_CHECK_URL` and
`METRICS_TOKEN` (empty: `/metrics` off). `AUTH_JWT_SECRET` is optional: unset,
the session secret (and the platform console's CSRF key) is derived from
`APP_ENCRYPTION_KEY`. The API in production refuses to start without one of
the two; with `AUTH_PROVIDER=oidc` set `AUTH_JWT_SECRET` yourself. Platform
email (SMTP) is not an environment variable: set it in the platform console,
**Settings > Email** (see [Email](../configuration/email.md)). It passes the public origin to the API as `APP_URL`
(`OPENCTEM_PUBLIC_URL`, else `https://<OPENCTEM_HOSTNAME>`), and the API derives
`CORS_ALLOWED_ORIGINS`, `SMTP_BASE_URL` and `OAUTH_FRONTEND_CALLBACK_URL`
(`<APP_URL>/auth/callback`, where SSO sign-ins land) from it.

From v0.36.1 the database pool and ingest settings are passed too (empty means the API's own
default): `DB_MAX_OPEN_CONNS`, `DB_MAX_IDLE_CONNS`, `DB_INGEST_MAX_CONNS`, `INGEST_MODE`,
`INGEST_WORKERS`, `INGEST_MAX_RUNNING_PER_TENANT`, `INGEST_MAX_PENDING_PER_TENANT`,
`INGEST_MAX_QUEUED_BYTES_PER_TENANT`, `INGEST_MAX_JOB_DURATION`,
`INGEST_COVERAGE_AUTO_RESOLVE`, `INGEST_SOURCE_RESOLVE` and `INGEST_VEX`.

The outbound and vulnerability feed settings are passed too (empty means the built-in
default): `OPENCTEM_EGRESS_PROXY` and `OPENCTEM_EGRESS_NO_PROXY` (from v0.35.0, the proxy of all
the API's outbound requests), `OPENCTEM_HTTPSEC_ALLOW_PRIVATE_CIDRS`, `VULNFEED_BASE_URL`,
`VULNFEED_MIRRORS`, `VULNFEED_BUNDLE_DIR` and `VULNFEED_ROOT_KEY_ID`. Set them in `.env` and run
`docker compose up -d` ([Set up the vulnerability feed](../operations/vulnerability-feed-setup.md)).

Any other [API variable](../configuration/environment-variables.md) goes in a
`docker-compose.override.yml` next to `docker-compose.yml`. Compose reads that file by itself
only when `COMPOSE_FILE` is not set, and `install.sh` always sets it: add
`:docker-compose.override.yml` at the end of `COMPOSE_FILE` in `.env` (running
`./install.sh` again adds an existing override file for you). For example, to require email
verification at sign-up:

```yaml
services:
  api:
    environment:
      AUTH_REQUIRE_EMAIL_VERIFICATION: "true"
```

Then apply with `docker compose up -d`.

### Hosted service

`MANAGED_SERVICE=true` is for an operator who runs OpenCTEM as a hosted,
multi-tenant service for organizations it does not control; leave it unset on a
self-managed install. It changes defaults only (for example, platform sensors
need a verified domain before they scan a target) and needs no other setting.
The stack does not pass the variable by default; add it in
`docker-compose.override.yml` (listed in `COMPOSE_FILE`, see above):

```yaml
services:
  api:
    environment:
      MANAGED_SERVICE: "true"
```

The platform administrators' actions are recorded in a tamper-evident,
hash-chained audit log in every installation; see
[Audit log](../security/audit-log.md#the-administrators-audit-log) for its
verification, views and export. Do not set any `ADMIN_AUDIT_SINK*` variable:
this build does not support them, and from v0.22.0 the server refuses to start
while one is set ([upgrade step](../operations/upgrade.md#from-v021-to-v022)).

Memory limits default to 2 GB for the API, 1 GB for the web console, 512 MB
for the platform console and 512 MB for the gateway; change them with
`API_MEMORY_LIMIT`, `WEB_MEMORY_LIMIT`, `CONSOLE_MEMORY_LIMIT` and
`GATEWAY_MEMORY_LIMIT` in `.env`. The bundled PostgreSQL's memory settings follow the
`PG_*` variables in `.env.example`. [Sizing](sizing.md#docker-compose) has
values for each installation size. `PG_TOAST_COMPRESSION` (default `lz4`, or
`pglz`) sets the compression of large `jsonb` and `text` values in the bundled
PostgreSQL.

`backup.sh` writes a status file that the console's Health page reads to show
the last backup. It goes to `./backup-status` next to `docker-compose.yml`, and
the stack mounts the same directory read-only into the API. To keep it
elsewhere, set `BACKUP_STATUS_DIR` in `.env` (and in the environment of
`backup.sh`, for example in the cron entry) to the same path.

## Managed PostgreSQL or Redis

To use a managed PostgreSQL 17 or Redis 7 instead of the bundled ones:

1. Set `DB_HOST` (and `DB_PORT`, `DB_NAME`, `DB_SSLMODE`) or `REDIS_HOST` (and
   `REDIS_PORT`, `REDIS_TLS_CA_FILE` when the server's CA is not publicly
   trusted) in `.env`.
2. For PostgreSQL, run `postgres/least-privilege-roles.sql` once as a superuser
   against the database, or keep the `db-roles` job and point `DB_SUPERUSER` at an
   administrative role. The database needs the extensions `pgcrypto`, `pg_trgm`
   and `uuid-ossp`.
3. Remove the bundled `postgres`, `redis` and `datastore-tls` services, and the
   `depends_on` entries that name them, from your copy of the Compose file.

Redis must accept TLS and a password of at least 32 characters.

## Overlays

**An install made with `install.sh`** records its files in `COMPOSE_FILE` in `.env`. Add an overlay at
the end of that line, for example `:docker-compose.clamav.yml`, and run `docker compose up -d`. Do not
use `-f`: it ignores the recorded list, and the overlays on it are dropped.

**A by-hand install** names the files on the command line. Use the same `-f` list for every later
`docker compose` command:

```bash
# Also publish port 80: http:// redirects to https:// (and ACME HTTP-01)
docker compose -f docker-compose.yml -f docker-compose.http-redirect.yml up -d

# TLS mode http, behind your own TLS proxy
docker compose -f docker-compose.yml -f docker-compose.plain-http.yml up -d

# Sensors on the same port 443 (the published gateway image already carries the
# layer-4 module: nothing to build)
docker compose -f docker-compose.yml -f docker-compose.sensor-passthrough.yml up -d

# A bundled sensor, enrolled as a shared sensor of the installation
docker compose -f docker-compose.yml -f docker-compose.sensor.yml up -d

# Malware scanning of uploaded files with ClamAV (about 1.5 GB of memory)
docker compose -f docker-compose.yml -f docker-compose.clamav.yml up -d
```

File storage (a local volume or an S3-compatible bucket), retention and
malware scanning are described in [File storage](../configuration/file-storage.md).

The sensor passthrough overlay is described in
[Sensor transport](../sensors/transport.md#grpc-on-port-443-docker-compose).

### The bundled shared sensor

`docker-compose.sensor.yml` adds a sensor that belongs to the installation, not
to an organization. It adds two services:

- `sensor-enrollment`, a one-shot job that runs after the migrations and
  registers the single-use `SENSOR_INSTANCE_ENROLLMENT_TOKEN` (valid for one
  hour, audited in the console). `setup.sh` writes a token into `.env`; to
  enroll again, put a new value there (`octe_` and 49 letters or digits) and
  run the `up` again.
- `sensor`, which enrolls with that token on its first start and keeps its
  identity in the `sensor-data` volume (back it up like a credential). It runs
  in shared mode: every tool sandboxed and network-confined, a fresh task
  directory per job, and a local policy in `sensor/sensor-policy.yaml`
  (`setup.sh` copies it from `sensor/sensor-policy.example.yaml`; public
  targets only by default). It refuses to start if the host cannot confine
  tools (unprivileged user namespaces must be allowed).

Shared scanning is not available yet, so this sensor takes no organization's scans. It does the
platform's own work, such as relaying the vulnerability feed. See
[Shared sensors](../sensors/shared-sensors.md).

The sensor container is bounded to 2 GB of memory, 2 CPUs and 512 processes;
change them with `SENSOR_MEMORY_LIMIT`, `SENSOR_CPUS` and `SENSOR_PIDS_LIMIT` in
`.env`.

### Signed jobs

The default Compose file runs the `signer` container, from the API image, with no
network and its own key volume that is never mounted into the API. The API reaches it
only through a Unix socket (`SIGNER_SOCKET`), and a command the signer does not sign is
not handed to a sensor, so keep it up. The signer creates its key on first start
(`SIGNER_GENERATE_KEY`) and logs the key id; the bundled sensor pins the public key from
the `signer-pub` volume, which the API cannot write. A production API refuses to start
without `SIGNER_SOCKET` unless `SIGNER_DANGEROUS_ALLOW_UNSIGNED_JOBS=true`.

The API logs "sensor jobs are signed by the job signer" and
`GET /api/v2/sensor/hello` lists the `signed_jobs` feature. Back up the `signer-keys`
volume offline; `signer-state` holds the sequence numbers and the signing log.

`docker-compose.job-signer.yml` is kept as an overlay for the optional steps its
comments describe: creating the key by hand (`run --rm signer keygen -out
/var/lib/openctem-signer/keys/signer.pem`), a key set signed by an offline root key, and
the scope ledger bootstrap on an install that already has scopes (or
`SIGNER_LEDGER=audit` in `.env` until it is done). On an install upgraded with scope already in effect,
run the bootstrap before you switch `SIGNER_LEDGER` to `enforce`; a ledger that recorded changes in `audit`
needs the bootstrap with `-replace`. An organization with nothing in the ledger is not synced.

## Vulnerability feed

The platform needs the signed vulnerability feed (the CVE catalog, with CISA KEV and
EPSS inside it). Until it arrives every user sees "Vulnerability data has not been
loaded yet". With the bundled sensor, a new install receives the feed through that
sensor (relay mode): the sensor host needs HTTPS to `github.com` and its download hosts.
Without the bundled sensor, the API downloads the feed itself and needs that access.
`install.sh` leaves the bundled sensor out when the host is an IP address, so such an
install starts in direct mode; `./install.sh --sensor` adds it. The
summary at the end of `install.sh` prints the feed mode and what it needs (the hosts to
allow, or a relay sensor to designate). If the server has no internet access, run
`./openctem relay-command` and paste the block it prints on a host that has it. Proxies, mirrors and offline sites: [Set up the vulnerability feed](../operations/vulnerability-feed-setup.md).

## Upgrading to a new release

Read the new release's upgrade notes first ([Upgrading](../operations/upgrade.md)), and back up
(`./backup.sh`, see [Backup and restore](../operations/backup-restore.md)).

**An install from the bundle** (the one-command install) has no git checkout. To upgrade to v0.34.0
or later:

1. In a new, empty directory, download and check the new release's bundle: the one-command block
   above with `v=` set to the new release, without the final `cd ... && ./install.sh`.
2. In the new bundle's directory, name the directory of your current install:

   ```bash
   ./install.sh --upgrade-from /path/to/current/install
   ```

   It copies `.env` and the files the install created (`ca/`, `certs/`, `backup-secrets/`,
   `sensor/sensor-policy.yaml`, `docker-compose.override.yml`), checks the signature of every
   release image, starts the new release on the same volumes and waits until it is healthy. The
   `migrate` service applies the database migrations before the API starts. If a check stops it, fix
   the cause and run the same command again. It refuses an older release: going back is a
   [rollback](../operations/upgrade.md#rollback).
3. Work in the new directory from now on, and point the scheduled `backup.sh` there. Once the new
   release is healthy the installer deletes the settings and secrets of the old directory (`.env` and
   its copies, `certs/`, `backup-secrets/`) and leaves a note, `UPGRADED.txt`. Backups in the old
   `backups/` directory stay where they are.

Two older installs need one thing more:

- **Before v0.33.2:** add `--tenable-connector` to the command to get the platform's own Tenable.sc
  connector. Without it **This platform** shows **Not installed**
  ([Tenable.sc connector](../sensors/connector-tenable.md#where-the-connector-runs)).
- **Before v0.35.2:** the installer asks for a recovery passphrase and writes the first
  [recovery kit](../operations/backup-restore.md#recovery-kit). Without a terminal, run
  `./openctem recovery-kit create` afterwards.

**An install from a git checkout**: check out the new release tag and run `./install.sh --upgrade` in
`{{ site.data.versions.backend_dir }}/deploy`. It does the same checks in place. A checkout made before
22 December 2026 must be [cloned again](../operations/upgrade.md#releases-before-v0351) first. An
install that takes its images from your own registry (`API_IMAGE` and the like) is upgraded by hand:
[Upgrading, Docker Compose](../operations/upgrade.md#docker-compose).

The `db-roles` and `db-grants` jobs re-apply
`postgres/least-privilege-roles.sql` on every `up` using `DB_SUPERUSER`, so new
tables get their grants without a manual step (the console's tables too, when
`DB_ADMIN_USER` is set). If you run
your own PostgreSQL and the `db-roles` job does not connect as a superuser, run
the script yourself after every upgrade (from v0.38.3 run `openctem-migrate check` first), with the `admin_user` and
`admin_password` variables when you use `DB_ADMIN_USER`:

```bash
psql "$SUPERUSER_URL" -v ON_ERROR_STOP=1 \
  -v app_user="$DB_USER" -v app_password="$DB_PASSWORD" \
  -v migrator_user="$DB_MIGRATE_USER" -v migrator_password="$DB_MIGRATE_PASSWORD" \
  -v admin_user="$DB_ADMIN_USER" -v admin_password="$DB_ADMIN_PASSWORD" \
  -f postgres/least-privilege-roles.sql
```

## Next steps

- [Create the first administrator](first-admin.md).
- [Load the vulnerability data](../operations/vulnerability-feed-setup.md).
- [Configure email](../configuration/email.md) so invitations and password
  resets are delivered.
- [Set up backups](../operations/backup-restore.md) and
  [monitoring](../operations/monitoring.md).
- Connect a sensor: see the [sensor quickstart](../sensors/index.md#quickstart-a-working-sensor-in-five-minutes).
