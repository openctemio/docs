---
title: Kubernetes (Helm)
parent: Install
nav_order: 4
---

# Install on Kubernetes with Helm
{: .no_toc }

The `openctem` chart from
[openctemio/helm-charts](https://github.com/openctemio/helm-charts) deploys the
API with the job signer, the web console, the platform console, the migrations, an
optional single-port gateway and an optional bundled sensor. The chart's
[README](https://github.com/openctemio/helm-charts/blob/main/charts/openctem/README.md)
documents every value; this page covers a production install.

1. TOC
{:toc}

---

## Chart and versions

```bash
helm repo add openctem https://openctemio.github.io/helm-charts
helm repo update
helm search repo openctem/openctem
```

The chart's `appVersion` is the default tag of the API, web console, platform
console and migrations images (`ghcr.io/openctemio/{{ site.data.versions.server_image }}`,
`openctem-web`, `openctem-console`, `migrations`) and of the gateway. `helm search repo openctem/openctem --versions` lists each chart
version with the OpenCTEM release it targets. Pin the chart version you tested
(`--version`).

The chart is released separately from the platform: a platform release is
followed by a chart whose `appVersion` is that release
([Versioning](../operations/versioning.md#sensors-sdk-and-helm-chart)).
The newest chart is **{{ site.data.versions.chart }}**, whose `appVersion` is **{{ site.data.versions.chart_app }}**.
{% if site.data.versions.chart_app == site.data.versions.platform -%}
It installs the newest platform release, so no image tag override is needed: drop
any tag overrides an earlier install set. Check `helm search repo openctem/openctem --versions`
(and the [chart releases](https://github.com/openctemio/helm-charts/releases)) before you install.
{%- else -%}
The newest platform release ({{ site.data.versions.platform }}) has no chart of its own yet.
Check `helm search repo openctem/openctem --versions` (and the
[chart releases](https://github.com/openctemio/helm-charts/releases)) before you
install. To run {{ site.data.versions.platform }} with chart {{ site.data.versions.chart }}, set the image tags of every platform
component to {{ site.data.versions.platform }} in your values file. That
combination is what you choose to run: the chart's own tests cover its
`appVersion`. Once a chart whose `appVersion` is the release you want is
published, drop the tag overrides.
{%- endif %}

The chart is secure by default: `api.appEnv` is `production`, so the API refuses
to start without TLS to PostgreSQL and Redis, a JWT secret of at least 64
characters, an encryption key and secure cookies. See
[Production checks](../configuration/environment-variables.md#production-checks).

## Requirements

- PostgreSQL 17 (recommended; 16 and 18 are supported) and Redis 7, external and
  reachable over TLS. The chart can bundle
  Bitnami PostgreSQL and Redis subcharts, for evaluation only: they are single
  instance, not backed up, and the bundled Redis cannot serve TLS, so it never
  passes the production checks (with `api.appEnv: production` the chart refuses
  to render with it).
- A default StorageClass (attachments volume, gateway data, sensor state), or
  S3-compatible storage for attachments.
- The least-privilege database roles: run
  [`least-privilege-roles.sql`](https://github.com/openctemio/openctem/blob/develop/server/deploy/postgres/least-privilege-roles.sql)
  once as a superuser (see [All-in-one image](all-in-one.md#1-prepare-the-database-roles)
  for the command). It creates `openctem_migrator` and `openctem_app`.
- Cluster capacity for the size you install, and a PostgreSQL instance class to
  match: see [Sizing](sizing.md). The chart's `values-small.yaml`,
  `values-medium.yaml` and `values-large.yaml` presets set requests, limits and
  replicas; layer one over your production values with a second `-f`.

## 1. Create the secrets

Keep secrets in Kubernetes Secrets (or create them with External Secrets or
sealed-secrets), not in the values file. `APP_ENCRYPTION_KEY` and
`AUTH_JWT_SECRET` must stay stable for the life of the installation: a new
encryption key makes stored credentials unreadable, a new JWT secret signs
everyone out.

```bash
kubectl create namespace openctem

kubectl -n openctem create secret generic openctem-api-secrets \
  --from-literal=APP_ENCRYPTION_KEY="$(openssl rand -hex 32)" \
  --from-literal=AUTH_JWT_SECRET="$(openssl rand -hex 64)"

# FINGERPRINT_KEY keys the identity of every secret finding. Keep it for the life
# of the installation; never rotate it with APP_ENCRYPTION_KEY. On an upgraded
# install that already has secret findings, use the current APP_ENCRYPTION_KEY
# value instead of a new one. (api.fingerprint.key would put it in the values
# file; a Secret keeps it out.)
kubectl -n openctem create secret generic openctem-fingerprint \
  --from-literal=FINGERPRINT_KEY="$(openssl rand -hex 32)"

kubectl -n openctem create secret generic openctem-db \
  --from-literal=DB_USER=openctem_app \
  --from-literal=DB_PASSWORD='the openctem_app password'

kubectl -n openctem create secret generic openctem-db-migrator \
  --from-literal=DB_MIGRATE_USER=openctem_migrator \
  --from-literal=DB_MIGRATE_PASSWORD='the openctem_migrator password'

kubectl -n openctem create secret generic openctem-redis \
  --from-literal=REDIS_PASSWORD='your Redis password, 32+ characters'

# The job signer's key. Production needs it: the chart does not render without one.
# The command prints the key id; note it.
docker run --rm -v "$PWD:/out" --entrypoint /app/openctem-signer \
  ghcr.io/openctemio/{{ site.data.versions.server_image }}:{{ site.data.versions.platform }} keygen -out /out/signer.pem
kubectl -n openctem create secret generic openctem-signer-key --from-file=signer.pem
```

Back up `openctem-api-secrets`, `openctem-fingerprint` and `signer.pem` outside the cluster, then
delete the local `signer.pem`. Without the signing key every sensor must trust a new one.

## 2. Write the values file

`values.yaml` for one public hostname served by the chart's bundled gateway
(Caddy) with a Let's Encrypt certificate:

```yaml
api:
  appEnv: production
  image:
    tag: {{ site.data.versions.platform }}          # pins the release; must not differ from the chart appVersion ({{ site.data.versions.chart_app }}) unless you choose to
  fingerprint:
    existingSecret: openctem-fingerprint
    keyRef: FINGERPRINT_KEY
  auth:
    provider: local
    existingSecret: openctem-api-secrets
    jwtSecretKey: AUTH_JWT_SECRET
  encryption:
    existingSecret: openctem-api-secrets
    keyRef: APP_ENCRYPTION_KEY
  signer:
    key:
      existingSecret: openctem-signer-key
  redis:
    tlsEnabled: true
  migrations:
    sslMode: require
    image:
      tag: {{ site.data.versions.platform }}
  signupMode: disabled
  bootstrapAdmin:
    enabled: true
    email: admin@example.com
    backupEmail: breakglass@example.com
    org:
      name: Example Corp
      ownerEmail: owner@example.com

postgresql:
  enabled: false
database:
  host: postgres.example.com
  port: 5432
  name: openctem
  auth:
    existingSecret: openctem-db
    createSecret: false
  migrator:
    existingSecret: openctem-db-migrator

redis:
  enabled: false
redisConfig:
  host: redis.example.com
  port: 6379
  auth:
    existingSecret: openctem-redis
    createSecret: false

ui:
  image:
    tag: {{ site.data.versions.platform }}
console:                   # the platform console
  image:
    tag: {{ site.data.versions.platform }}
admin:
  site:
    mode: host             # the console on its own DNS name (recommended)
    host: admin.ctem.example.com
  allowedCidrs:            # the networks your administrators come from
    - 203.0.113.0/24

gateway:
  mode: caddy
  host: ctem.example.com
  trustedProxies:
    - 10.244.0.0/16        # your cluster's pod CIDR
  caddy:
    image:
      tag: {{ site.data.versions.platform }}
    tls:
      mode: acme
      acme:
        email: ops@example.com
```

The platform console is its own Deployment on its own site. `admin.site.mode`
is `host` (its own DNS name on the gateway's port 443, recommended: point
`admin.ctem.example.com` at the same address), `port` (a second port, 8443, on a
ClusterIP Service: use `kubectl port-forward`; for evaluation or private
networks) or `off`. With `gateway.mode` `ingress` or `httpRoute`, publish it
with `console.ingress` in host mode. The chart sets the API's `ADMIN_PUBLIC_URL`, the
address security keys are bound to, from these values (`admin.publicUrl` overrides it).

Only the networks in `admin.allowedCidrs` reach the console. The default is private
networks, and behind a `LoadBalancer` or `NodePort` Service the chart (from 0.48.0) refuses
to render with a private range there, because a load balancer that hides the client's address
would let everyone in. List your administrators' public networks as above, name the
proxies in front in `gateway.caddy.frontProxies`, or, when the load balancer keeps
the client's address, set `admin.loadBalancerPreservesSource: true`.

`gateway.trustedProxies` is the pod CIDR of your cluster (`10.244.0.0/16` on
kubeadm with flannel, `10.42.0.0/16` on k3s): only those addresses may assert a
client IP to the API.

The bundled gateway also carries the sensor gRPC binding on the same port
443 (sensors are routed by their ALPN id), so one address serves browsers, API
clients and sensors.

When your PostgreSQL or Redis certificate comes from a private CA, put the CA in
a Secret (key `ca.crt`) and add it, with `sslMode: verify-full`:

```yaml
api:
  migrations:
    sslMode: verify-full
  redis:
    ca:
      existingSecret: openctem-redis-ca
database:
  tls:
    ca:
      existingSecret: openctem-db-ca
```

To have the first organization owner's set-password link e-mailed on a fresh
install, give the bootstrap Job the relay (see
[Email](../configuration/email.md#headless-installs)):

```yaml
api:
  bootstrapAdmin:
    extraEnv:
      - name: BOOTSTRAP_SMTP_HOST
        value: smtp.example.com
      - name: BOOTSTRAP_SMTP_FROM
        value: openctem@example.com
      - name: BOOTSTRAP_SMTP_USER
        value: openctem
      - name: BOOTSTRAP_SMTP_PASSWORD
        valueFrom:
          secretKeyRef: {name: openctem-smtp, key: password}
```

## 3. Install

```bash
helm upgrade --install openctem openctem/openctem \
  -n openctem -f values.yaml
helm test openctem -n openctem
```

On the first install the migrations run as a post-install Job, once the
release's objects exist, so the API can log errors about missing tables for a
minute until it finishes. On upgrades the Job runs before the new pods. The
gateway Service is a `LoadBalancer` exposing port 443; point `ctem.example.com`
at its address (`kubectl -n openctem get svc`).

`helm test` checks the API's `/health` and `/ready` (PostgreSQL and Redis
reachable) and the console's `/api/health`.

Every pod runs non-root with a read-only root filesystem, no capabilities,
seccomp `RuntimeDefault` and no service account token.

## First administrator

With `api.bootstrapAdmin.enabled`, a post-install Job runs `bootstrap-admin`
(see [First administrator](first-admin.md)). It prints the temporary passwords
once to its log and is kept until you delete it:

```bash
kubectl -n openctem logs job/openctem-api-bootstrap-admin
kubectl -n openctem delete job openctem-api-bootstrap-admin
```

Administrators then sign in to the platform console (see
[First administrator](first-admin.md#sign-in)).

The Job name is `<release>-openctem-api-bootstrap-admin`, or
`<release>-api-bootstrap-admin` when the release name contains `openctem`. To run
the tool later (for example to add an organization):

```bash
kubectl -n openctem exec -it deploy/openctem-api -c api -- /app/bootstrap-admin \
  -email=admin@example.com -backup-email=breakglass@example.com \
  -org-name="Second Org" -org-owner-email=owner2@example.com
```

## Key values

| Value | Default | Meaning |
|---|---|---|
| `api.appEnv` | `production` | `APP_ENV`. Keep `production`. |
| `api.auth.provider` | `local` | `AUTH_PROVIDER`. |
| `api.auth.existingSecret` / `api.encryption.existingSecret` | empty | Secrets holding `AUTH_JWT_SECRET` and `APP_ENCRYPTION_KEY`. With `appEnv: production` the chart refuses to render without stable values for both. `FINGERPRINT_KEY` goes in through `api.fingerprint.existingSecret` (see step 1); empty, it falls back to the encryption key. |
| `api.signer.key.existingSecret` / `api.signer.key.generate` | empty / `false` | The job signer's key: a Secret (step 1), or `true` to create it on the first start in its own volume. Production needs one of the two. |
| `api.replicaCount` | `1` | Keep 1: see [Scaling](../operations/scaling.md). The chart refuses more unless `api.allowMultipleReplicas` is set. |
| `api.signupMode` | `disabled` | `SIGNUP_MODE`: `disabled`, `domain` or `open` ([Sign-up and invitations](../identity/sign-up-and-invitations.md#creating-organizations)). `open` needs the platform e-mail and, in production, the Turnstile keys. |
| `admin.site.mode` / `admin.site.host` / `admin.site.port` | `port` / empty / `8443` | Where the platform console is reached (`host`, `port` or `off`) and its DNS name or port. |
| `admin.allowedCidrs` | private networks | Client networks that may reach the platform console. Behind a `LoadBalancer`, see [step 2](#2-write-the-values-file). |
| `console.enabled` / `console.image.tag` | `true` / `appVersion` | The platform console Deployment. |
| `api.attachments.storage` | `local` | `local`: a 10 GiB ReadWriteOnce volume at `/app/data`. `s3`: an S3-compatible bucket (`api.attachments.s3.*`). Encryption, retention, malware scanning and direct downloads: [File storage](../configuration/file-storage.md). |
| `database.console.existingSecret` | empty | The console's own database role (`DB_ADMIN_USER`, `DB_ADMIN_PASSWORD`): the API writes administrators, console sessions and approvals through it, and `bootstrap-admin` connects as it. Needs `database.migrator`. Run `least-privilege-roles.sql` with `-v admin_user=… -v admin_password=…` first, and again on every upgrade (below). |
| `api.extraEnv` / `api.extraEnvFrom` | empty | Any other [API variable](../configuration/environment-variables.md). The chart refuses names the API removed (for example `SMTP_HOST`: the relay is set in the console). |
| `api.bootstrapAdmin.extraEnv` | empty | Variables for the bootstrap Job only, such as `BOOTSTRAP_SMTP_*`. |
| `database.tls.ca.existingSecret` / `api.redis.ca.existingSecret` | empty | Secrets holding the CA (`ca.crt`) of a private PostgreSQL / Redis certificate. |
| `api.goMemLimit` / `database.maxOpenConns` | empty | `GOMEMLIMIT` and `DB_MAX_OPEN_CONNS`; the size presets set them. |
| `ui.replicaCount` | `1` | Web console replicas; 2 or more in production. |
| `gateway.mode` | `none` | `none`, `ingress`, `httpRoute` or `caddy`. See below. |
| `gateway.host` / `gateway.publicUrl` | empty / `https://<host>` | Public name and origin. Sets the API's `APP_URL`, `CORS_ALLOWED_ORIGINS` and `SMTP_BASE_URL`. |
| `gateway.caddy.tls.mode` | `internal` | `internal`, `acme`, `files` or `http`, as in [TLS and the gateway](tls-and-gateway.md). |
| `gateway.caddy.image` | `ghcr.io/openctemio/openctem-gateway:<appVersion>` | The gateway image, with the layer4 module that routes sensor gRPC on port 443. |
| `postgresql.enabled` / `redis.enabled` | `true` | Bundled datastores, evaluation only. Set `false` in production. |
| `monitoring.enabled` | `false` | Sets `METRICS_TOKEN` from a generated Secret, plus optional ServiceMonitor and PrometheusRule. See [Monitoring](../operations/monitoring.md). |
| `networkPolicy.enabled` | `false` | Default-deny ingress for the release's pods plus the flows the platform needs. Needs a CNI that enforces NetworkPolicy; a dedicated namespace is recommended. |
| `sensor.enabled` | `false` | Run a sensor in the cluster. See [Sensors on Kubernetes](../sensors/deploy-kubernetes.md). |

### Gateway modes

| `gateway.mode` | Renders | TLS | API-key clients on any `/api/*` path |
|---|---|---|---|
| `caddy` | The gateway as a Deployment with a `LoadBalancer` Service and a volume for its CA and certificates. Also carries sensor gRPC on port 443. | `gateway.caddy.tls.mode` | Yes. |
| `httpRoute` | One Gateway API `HTTPRoute`. | Your Gateway's listener. | Yes (header matching). |
| `ingress` | One `Ingress`. | Your ingress controller (cert-manager annotations supported). | Only on the dedicated API paths: an Ingress cannot match headers. |
| `none` | Nothing; use the per-component `api.ingress` / `ui.ingress`. | | |

With TLS mode `internal`, give sensors the root certificate:

```bash
kubectl -n openctem exec deploy/openctem-gateway -- \
  cat /data/caddy/pki/authorities/local/root.crt > openctem-root-ca.crt
```

## Hosted service

For a hosted multi-tenant service add `MANAGED_SERVICE: "true"` to `api.extraEnv`.
It changes defaults only (for example, platform sensors need a verified domain
before they scan a target) and needs no other setting. Keep every
`ADMIN_AUDIT_SINK*` variable out of `api.extraEnv` and `api.extraEnvFrom`: this
build does not support them, and from v0.22.0 the server refuses to start while
one is set ([upgrade step](../operations/upgrade.md#from-v021-to-v022)).

## Feeds

By default the API downloads the public feeds itself. In a cluster without direct internet access
choose one of these ([Feeds](../operations/feeds.md) explains the modes):

- **A relay sensor.** The bundled sensor (`sensor.enrollment: instance`, with its pinned
  job-signing key) relays the signed feed files to the API; the API then makes no outbound feed
  request, and the files are kept in PostgreSQL, so no volume is needed. On a new database
  `feedRelay.newInstallRelay: true` starts in relay mode; the chart default is `false`, and an
  existing installation stays on direct delivery until an administrator selects relay in the
  console. `sensor.feedRelay.enabled: false` stops that sensor from relaying, and
  `sensor.feedRelay.origins` adds your own mirror to the allowed download origins.
- **A proxy.** Set it in the platform console under
  [Outbound connections](../console/settings.md#outbound-connections), or set `OPENCTEM_EGRESS_PROXY`
  on the API (a Secret through `api.extraEnvFrom`, because the URL may hold a password). From
  v0.35.0 every outbound request of the API uses it, except e-mail (SMTP).
- **A bundle directory** (`VULNFEED_BUNDLE_DIR`) that you fill yourself.

Step by step for every mode, how to check it and what each error means:
[Set up the vulnerability feed](../operations/vulnerability-feed-setup.md).

## Backups

The platform's data is in your PostgreSQL, so use the managed service's snapshots and
point-in-time recovery. The chart can also run a scheduled logical dump: `backup.enabled: true`
creates a CronJob (`17 2 * * *` UTC) that runs `pg_dump`, encrypts the dump with an rclone
`crypt` remote and uploads it to S3-compatible storage or an SFTP host. The storage settings are in
a Secret with the key `rclone.conf` (`backup.rclone.existingSecret`). Give its credential no delete
right and expire old dumps with a bucket rule (`backup.retentionDays` defaults to `0`, no
deletion). The dump holds the database only: back up the attachments volume or bucket and the
Secrets as in [Backup and restore](../operations/backup-restore.md#managed-postgresql-and-kubernetes).
The chart README, "Backups to off-cluster storage", has the Secret and the restore command.

## Upgrades and rollback

```bash
helm repo update
helm upgrade openctem openctem/openctem -n openctem -f values.yaml --version <chart-version>
```

The migration Job runs before the new pods. `helm rollback` reverts the
Kubernetes objects only, not the database schema; see
[Upgrading](../operations/upgrade.md). Read the chart README's "Upgrading to"
sections for the chart versions you cross.

If you use `database.console`, re-run `least-privilege-roles.sql` as a superuser (with `admin_user` and `admin_password`) on every platform upgrade, so new console tables get their grants ([Upgrading](../operations/upgrade.md)).
