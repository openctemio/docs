---
title: Log reference
parent: Operations
nav_order: 8
---

# Log reference
{: .no_toc }

Where each component logs, what the lines look like, and the messages worth
knowing. Every component writes to standard output; there is no log file inside
the containers. For the audit trail of user and administrator actions, which is
stored in the database, see [Audit log](../security/audit-log.md).

1. TOC
{:toc}

---

## Where to find the logs

| Deployment | Command |
|---|---|
| Docker Compose | `docker compose logs -f api` (or `web`, `console`, `gateway`, `signer`, `migrate`, `db-check`, `db-roles`, `postgres`, `redis`) |
| All-in-one | `docker logs -f openctem`. Each line is prefixed `[api]`, `[web]`, `[console]`, `[gateway]`, `[signer]`, `[migrate]` or `[supervise]`. |
| Kubernetes | `kubectl -n openctem logs deploy/openctem-api` (or `deploy/openctem-ui`, `deploy/openctem-gateway`, `job/openctem-api-migrations`) |

The Compose stack rotates container logs with Docker's `json-file` driver: 50 MB
per file, 5 files per container. To keep logs longer, ship them with your log
collector (Docker logging driver, Fluent Bit, Vector, the Kubernetes node agent).

## API

### Format

`LOG_FORMAT=json` (the default outside `APP_ENV=development`) writes one JSON
object per line:

```json
{"time":"2026-10-08T07:29:08.0031889Z","level":"INFO","msg":"starting application","app":"openctem","env":"production"}
```

`time`, `level` and `msg` are always present; the rest are attributes of the
event. `LOG_FORMAT=text` writes the same as `key=value` pairs.

### Levels

`LOG_LEVEL` sets the minimum level: `debug`, `info` (default outside
development), `warn` or `error`. Production refuses `debug`.

### Request log

Each HTTP request writes one `http request` line after it completes:

```json
{"time":"2026-10-08T07:30:24.413037991Z","level":"WARN","msg":"http request","method":"GET","path":"/api/v1/assets","status":401,"duration":820294,"request_id":"4af35544-ddcb-4e9a-bda4-0645bb34062e","remote_addr":"198.51.100.10:50446","user_agent":"curl/8.5.0"}
```

| Field | Meaning |
|---|---|
| `method`, `path` | The request. Secret path segments of legacy invitation links are replaced with `{redacted}`; the query string is not logged. |
| `status` | Response status. |
| `duration` | Handling time, in nanoseconds in JSON. |
| `route`, `db`, `db_calls` | The route of the request, the time it spent in the database and the number of database calls. The `slow http request` line carries the route and not the path. |
| `request_id` | See [Request IDs](#request-ids). |
| `remote_addr` | The TCP peer (the gateway or the console in a gateway deployment). The client address used for audit and rate limits is resolved separately from trusted proxies. |
| `user_agent` | Client User-Agent, up to 200 characters. Sensors identify as `openctemio-sensor/<version> openctem-sdk-go/<version>`. |
| `user_id`, `tenant_id`, `admin_id` | Who the request authenticated as, once it did (`admin_id` on the platform console's plane), so refused and failed requests can be attributed. Identifiers only, never an e-mail. |

The level follows the outcome: 5xx at ERROR, 4xx at WARN, a request slower than
`LOG_SLOW_REQUEST_SECONDS` (default 2) at WARN as `slow http request`, everything
else at INFO. Downloads and streams are not reported as slow. A database call slower than
`LOG_SLOW_DB_CALL_MS` (default 2000, `0` off) is logged with the function that made it, never with
statement text or values. Health, readiness, metrics and WebSocket requests (`/health`,
`/ready`, `/metrics`, `/api/v1/ws` and similar) are never logged.

A refused sign-in writes a line `sign-in refused` with the `reason`
(`wrong_password`, `account_locked`, `unknown_account` or `no_password`) and the
account's id when there is one, never the address. The address is in the audit log only.

The bundled PostgreSQL keeps values out of its own log: an error line names the role, the application and the error
code, not the statement's values. `PG_LOG_SLOW_MS` in `.env` (default `-1`, off) logs statements that take at least that
many milliseconds.

### Request IDs

Every response carries an `X-Request-ID` header. A client may send its own
(1 to 64 characters from `A-Z a-z 0-9 . _ -`); anything else is replaced with a
new UUID. The same ID appears in the request log line and in every log line the
request produces, so quote it when reporting a problem.

### Redaction

Attribute values whose key names a credential are written as `[REDACTED]`: for
example `password`, `secret`, `token`, `authorization`, `api_key`,
`private_key`, `access_token`, `refresh_token`, `cookie`, `session`, `csrf`,
`client_secret`, `dsn`, `database_url`, and keys containing them such as
`db_password`. In production, recovered panics are logged without a stack trace.

### Sampling

With `LOG_SAMPLING_ENABLED=true`, records with the same level and message beyond
`LOG_SAMPLING_THRESHOLD` per second are sampled at `LOG_SAMPLING_RATE`
(`LOG_ERROR_SAMPLING_RATE` for errors). The `openctem_log_records_total` metric
counts WARN and ERROR records before sampling, labelled by `component`.

### Messages worth knowing

Start-up, in order:

| Message | Level | Meaning |
|---|---|---|
| `starting application` | INFO | Configuration loaded; `env` shows `APP_ENV`. |
| `database connected` | INFO | |
| `database schema up to date` | INFO | `applied_version` equals `latest_migration`. |
| `redis connected` | INFO | `tls` shows whether TLS is on. |
| `credentials encryption enabled` | INFO | `APP_ENCRYPTION_KEY` is in use. |
| `application started` | INFO | Listening; `http_addr` shows the address. |

Problems:

| Message | Level | Meaning |
|---|---|---|
| `failed to load configuration` | ERROR | A setting is invalid or missing; `error` names it. The API exits. See [Production checks](../configuration/environment-variables.md#production-checks). |
| `database schema check failed — refusing to start` | ERROR | The schema is behind, dirty or older than the migration baseline. Run the migrations; see [Upgrading](upgrade.md). |
| `failed to connect to database` / `failed to connect to redis` | ERROR | Host, credentials or TLS settings. |
| `jira webhook preflight: connected Jira integrations have no webhook secret` | WARN | Their inbound webhook deliveries are refused (401) until the organization sets a secret in **Settings > Integrations > Ticketing > Inbound webhook**. |
| `email service not configured, skipping ... email` | WARN | No platform SMTP server is set (platform console, **Settings > Email**); verification and password-reset email is not sent. See [Email (SMTP)](../configuration/email.md). |
| `email task handlers NOT registered - SMTP is not configured; other job handlers still run` | WARN | Same cause. |
| `panic recovered` | ERROR | A handler or background task panicked; the request got 500. Counted by `openctem_panics_recovered_total`. |
| `shutting down...`, `application stopped` | INFO | Graceful shutdown (`SERVER_SHUTDOWN_TIMEOUT`). |

### Alert lines

Platform-level alerts carry an `alert` attribute, so one filter finds them
(`docker compose logs api | grep alert=`). They are also sent to the platform
administrators by e-mail and to the alert webhook (Settings > Alerts) when those are set up.

| `alert` | Level | Meaning |
|---|---|---|
| `system_storage`, `system_backup`, `system_cert` | WARN | Free space, backup age or certificate expiry got worse (System > System health). The line is `system check degraded`, with `check` and `level`. |
| `signup_burst` | WARN | Many sign-ups from one network or e-mail domain. See [Monitoring](monitoring.md). |
| `alert_not_delivered` | WARN | An alert could not be delivered by e-mail or to the webhook. |
| `alert_webhook_failed` | WARN | The previous webhook address could not be told that the receiver changed. |
| `audit_chain_break` | ERROR | The audit log hash chain has a new break. Treat it as a security incident. |
| `platform_setting_changed` | WARN | A platform setting changed in the console. |
| `break_glass_main_site_sign_in` | WARN | A break-glass administrator account tried to sign in on the organization site, where it is refused. |
| `break_glass_sign_in` | WARN | A break-glass administrator signed in to the platform console; the other administrators are e-mailed. |
| `new_network_sign_in` | WARN | An administrator signed in to the platform console from a network not seen before. |
| `admin_roster_change` | WARN | The platform administrator roster or sign-in policy changed. |
| `signup_policy_changed` | WARN | The sign-up policy changed; the other administrators are e-mailed. |
| `audit_chain_rebaselined` | WARN | An organization's audit hash chain was re-baselined by an administrator. |

## Web console and admin console

The Next.js server of the web console (`web`) and of the separate platform admin console app (`console`) write plain-text lines: its start-up banner (`Ready in ...`),
configuration warnings, and
errors from its API proxy. It has no request log; the gateway's access log and
the API's request log cover requests.

## Gateway

Caddy writes its runtime log and one access-log line per request, in readable
console format (not JSON):

```text
2026/10/08 07:30:24.415	INFO	http.log.access.log0	handled request	{"request": {"remote_ip": "203.0.113.7", "client_ip": "203.0.113.7", "proto": "HTTP/2.0", "method": "GET", "host": "ctem.example.com", "uri": "/login", ...}, "status": 200, ...}
```

Before a line is written the gateway redacts the `Authorization` and `Cookie`
headers, deletes `X-API-Key`, `X-Sensor-Api-Key` and `X-CSRF-Token`, and replaces
invitation tokens in legacy paths and WebSocket `ticket` query values with
`REDACTED`. Start-up problems are reported as `openctem-gateway: <message>` with
exit code 64.

## Migrations

The `migrate` job (Compose), the migration Job (Helm) and the `[migrate]` lines
of the all-in-one image print each applied migration as
`<version>/u <name> (<duration>)`, or `no change` when the schema is current. A
failure leaves the schema dirty; see [Troubleshooting](troubleshooting.md#migrations).
