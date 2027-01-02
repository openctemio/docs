---
title: TLS and the gateway
parent: Install
nav_order: 5
---

# TLS and the gateway
{: .no_toc }

OpenCTEM is exposed through one HTTPS port. A built-in gateway (Caddy with a
fixed configuration) terminates TLS and routes every request to the API or the
web console. Browsers, sensors, API-key clients, SCIM, MCP clients and inbound
webhooks all use the same address, `https://<host>`. The API, the web console,
PostgreSQL and Redis are never published.

The same gateway files run in the [Compose stack](docker-compose.md), inside the
[all-in-one image](all-in-one.md) and, as `gateway.mode: caddy`, in the
[Helm chart](kubernetes.md).

1. TOC
{:toc}

---

## How it fits together

```mermaid
flowchart LR
    B[Browsers] -->|HTTPS 443| G
    S[Sensors] -->|HTTPS 443| G
    K[API-key clients, SCIM, MCP] -->|HTTPS 443| G
    H[Inbound webhooks, IdP callbacks] -->|HTTPS 443| G
    subgraph host["OpenCTEM host (internal network)"]
        G["gateway (Caddy)"]
        W["web console :3000"]
        C["platform console :3000"]
        A["API :8080"]
        P[(PostgreSQL)]
        R[(Redis)]
        G -->|"sensor, SCIM, MCP, inbound, SAML,<br/>WebSocket and token requests"| A
        G -->|"everything else, including the<br/>browser's /api/v1 calls"| W
        G -->|"console site (own port or host name)"| C
        C -->|"console listener :8081"| A
        W -->|"session-authenticated proxy"| A
        A --> P
        A --> R
    end
```

- **One firewall rule**: inbound TCP 443 (plus 80 if you add the redirect).
- **One origin**: the console, the API and the WebSocket share it, so there is no
  CORS to maintain beyond setting the public origin.
- **Internal endpoints stay internal**: `/metrics`, `/ready` and `/debug/*` answer
  404 at the gateway.

## TLS modes

`OPENCTEM_TLS_MODE` selects one of four modes. The gateway checks its settings
before it starts and exits with code 64 and a message naming the missing
variable (`openctem-gateway: ...`).

### `internal`: the gateway's own CA

The default. For LAN installs, air-gapped sites and bare IP addresses. The
gateway creates a private CA named "OpenCTEM Internal CA" and issues a
certificate for `OPENCTEM_HOSTNAME`.

```bash
OPENCTEM_HOSTNAME=192.0.2.10
OPENCTEM_PUBLIC_URL=https://192.0.2.10
OPENCTEM_TLS_MODE=internal
```

- Works with IP addresses: clients that connect to an IP send no SNI, and the
  gateway serves the right certificate anyway.
- The root certificate is exported, world-readable, to
  `./ca/openctem-root-ca.crt` (Compose) or `/data/ca/openctem-root-ca.crt`
  (all-in-one), and refreshed if the CA changes. Give it to sensors and, if you
  like, to browsers. The API's sensor install snippets include it when
  `PLATFORM_CA_CERT_FILE` points at it (the Compose stack does this).
- The CA's private key lives in the gateway's data volume (`gateway-data` in
  Compose). Back it up: if it is lost the gateway creates a new CA, and every
  sensor and browser must be given the new root.

Check the fingerprint of the root you distribute:

```bash
openssl x509 -in ca/openctem-root-ca.crt -noout -subject -fingerprint -sha256
```

Browsers show a warning until the root is imported into their trust store.

### `acme`: Let's Encrypt

For a public DNS name that resolves to the host and is reachable from the
internet on port 443.

```bash
OPENCTEM_HOSTNAME=ctem.example.com
OPENCTEM_PUBLIC_URL=https://ctem.example.com
OPENCTEM_TLS_MODE=acme
ACME_EMAIL=ops@example.com
```

Port 443 alone is enough (TLS-ALPN-01 challenge). Publishing port 80 as well
(`docker-compose.http-redirect.yml`) adds the HTTP-01 challenge and the
redirect from `http://`. Certificates renew automatically. `ACME_CA` selects
another ACME directory (for example a staging or internal ACME CA).

### `files`: your own certificate

```bash
OPENCTEM_HOSTNAME=ctem.example.com
OPENCTEM_PUBLIC_URL=https://ctem.example.com
OPENCTEM_TLS_MODE=files
```

Put the certificate in `./certs` (Compose; `TLS_CERT_DIR` changes the
directory) or mount it at `/certs` (all-in-one):

- `tls.crt`: PEM, full chain, leaf first, valid for `OPENCTEM_HOSTNAME`.
- `tls.key`: PEM private key.

`TLS_CERT_FILE` and `TLS_KEY_FILE` change the file names. After replacing the
files, restart the gateway (`docker compose restart gateway`). The gateway runs as uid
1000 in Compose and 1004 in the all-in-one image, and must be able to read both files. If the issuing CA
is private, clients must trust it as described for `internal`.

### Changing from the built-in certificate to your own

The API gives each new sensor the root certificate in `./ca/openctem-root-ca.crt`.
In v0.38.4 to v0.38.6 that file stays the built-in root when you move from
`internal` to `files` or `acme`. New sensors then receive the wrong root and
cannot connect. From v0.38.7 the platform leaves the built-in root out by itself: after the
upgrade and a restart of the gateway and the API there is nothing to do. On an older release correct it once, in the folder of the Compose files, after the
gateway serves the new certificate.

**Your certificate comes from a private CA.** Put the root certificate of that
CA in place. The file holds certificates only, never a key:

```bash
cp /path/to/your-ca-root.crt ca/openctem-root-ca.crt.new
chmod 0644 ca/openctem-root-ca.crt.new
mv -f ca/openctem-root-ca.crt.new ca/openctem-root-ca.crt
```

Nothing needs a restart.

**Your certificate is publicly trusted.** Sensors need no root of yours. In
`.env`, leave these two empty:

```bash
SENSOR_CA_CERT_FILE=
TENABLE_CONNECTOR_CA_CERT_FILE=
```

Then set the built-in root aside and start the stack again, with every `-f` file
you normally use:

```bash
mv ca/openctem-root-ca.crt ca/openctem-root-ca.crt.internal
docker compose up -d
```

Do not run the `mv` without the two empty settings: the bundled sensor, the relay
and the Tenable connector stop when a file they are told to use is missing.

In both cases, sensors paired before the change must be paired again.

### `http`: behind your own TLS proxy

Only when an existing proxy or load balancer already terminates TLS for
browsers and sensors. The gateway then speaks plain HTTP on port 80 and still
does all the routing.

```bash
OPENCTEM_TLS_MODE=http
OPENCTEM_ALLOW_PLAIN_HTTP=true
OPENCTEM_HOSTNAME=ctem.example.com
OPENCTEM_PUBLIC_URL=https://ctem.example.com
OPENCTEM_TRUSTED_PROXIES=192.0.2.5/32
# the address your proxy uses
GATEWAY_BIND=127.0.0.1
```

```bash
docker compose -f docker-compose.yml -f docker-compose.plain-http.yml up -d
```

- The gateway refuses to start unless `OPENCTEM_ALLOW_PLAIN_HTTP=true`, and logs
  a warning on every start in this mode.
- The overlay publishes port 8081 instead of 443 (`GATEWAY_HTTP_PORT` changes the port). The
  interface is `GATEWAY_BIND`, and the `.env` that `setup.sh` writes sets it to `0.0.0.0` (all
  interfaces). Set it to the address your proxy uses before you start the overlay, for example
  `127.0.0.1` for a proxy on the same host.
- The overlay keeps the platform console's port (`OPENCTEM_ADMIN_BIND`, loopback by
  default, and `OPENCTEM_ADMIN_PORT`).
- Set `OPENCTEM_TRUSTED_PROXIES` to your proxy's address (space-separated CIDRs)
  so client addresses survive; without it the platform console refuses every request. A proxy on the same host reaches the port through
  Docker, so the gateway sees the Docker network's gateway address (`.1` of the
  internal network): check the `remote_ip` in `docker compose logs gateway`.
- Your proxy must forward everything for the host to the gateway without
  splitting paths, keep the `Host` header, pass `X-Forwarded-For` and
  `X-Forwarded-Proto`, allow WebSocket upgrades, and not buffer or time out long
  requests. No HSTS header is added in this mode; set it on your proxy.

An nginx example:

```nginx
map $http_upgrade $connection_upgrade { default upgrade; '' close; }

server {
    listen 443 ssl;
    http2 on;
    server_name ctem.example.com;
    ssl_certificate     /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/privkey.pem;

    client_max_body_size 256m;
    proxy_request_buffering off;
    proxy_buffering off;
    proxy_read_timeout 1h;

    location / {
        proxy_pass http://127.0.0.1:8081;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }
}
```

## Routing

The gateway routes by path first, then by credential. The path list is
generated from the API's route table (each route belongs to a "plane"), and CI
fails when the two disagree.

| Request | Goes to |
|---|---|
| `/api/v2/sensor/*`, `/api/v3/sensor/*`, `/api/v1/agent/*`, `/api/v1/validation/evidence` | API: sensors (protocol v2, the HTTPS transport of protocol v3, and older sensor paths) |
| `/hooks/*` and `/api/v1/webhooks/incoming/*` | API: inbound webhooks (Jira at `/hooks/jira-integrations/{id}`, GitHub at `/hooks/github-integrations/{id}`; HMAC-verified) |
| `/scim/v2/*` | API: SCIM provisioning |
| `/api/v1/mcp`, `/.well-known/oauth-*`, `/oauth/*` | API: MCP server (`oct_` API key, and its OAuth endpoints) |
| `/api/v1/auth/saml/*`, `/api/v1/auth/sso-test/*`, `/api/v1/auth/backchannel-logout` | API: called by the identity provider, and the test sign-in of a provider |
| `/api/v1/ws` | API: the browser's WebSocket (session cookie) |
| `/api/v1/ci/oidc/exchange` | API: the CI runners' token exchange (its credential is in the request body, so it cannot go through the console's proxy; the other CI run endpoints reach the API by their bearer token) |
| `/health`, `/openapi.yaml`, `/docs` | API: liveness and the API description (in production `/openapi.yaml` needs a sign-in and `/docs` is off) |
| `/api/*` with `Authorization: Bearer oct_...` or an `X-API-Key` header | API: API-key clients |
| `/api/*` with `Authorization: Bearer ...` and no `auth_token` cookie | API: other token clients |
| `/metrics`, `/ready`, `/debug/*` | Blocked: 404 |
| Everything else, including the browser's cookie calls to `/api/v1/*` | Web console |

Why the credential rules: the console's `/api/v1` proxy authenticates with the
browser's session cookie and does not forward the caller's `Authorization`
header, so a token client sent there would get 401. A browser always carries the
session cookie, so "Bearer token and no session cookie" is never a browser call.

{: .note }
A script that sends a Bearer token and an `auth_token` cookie together is routed
to the web console and its token is ignored. Send one or the other.

## The platform console's site

Platform administrators use the platform console, a separate app that the
gateway serves on a site of its own, never under the main address.
`OPENCTEM_ADMIN_SITE` chooses where:

- `port` (the default in the Compose stack and the all-in-one image):
  `https://<OPENCTEM_HOSTNAME>:<OPENCTEM_ADMIN_PORT>/`, with the same
  certificate settings as the main site (the port must differ from 443). Compose
  publishes the port on `127.0.0.1` (`OPENCTEM_ADMIN_BIND`), so other computers
  need an SSH tunnel until you set a private or VPN address there;
- `host`: `https://<OPENCTEM_ADMIN_HOST>/` on port 443, its own DNS name; with
  `acme` it gets its own certificate. Recommended for production, because the
  browser isolates a different host completely;
- `off`: no console site.

The site answers only clients in `OPENCTEM_ADMIN_ALLOWED_CIDRS` (loopback and
private networks by default) and only its own name and, in `port`
mode, `localhost` for an SSH tunnel (`https://localhost:8443`); any other host name
gets `421`. With `OPENCTEM_TLS_MODE=http` and port mode, set `OPENCTEM_HOSTNAME` or
`OPENCTEM_ADMIN_PUBLIC_URL` to the name administrators type, and let your proxy pass
it in `Host` (or `X-Forwarded-Host`, with the proxy in `OPENCTEM_TRUSTED_PROXIES`).
With neither name set, the console answers every name and the gateway warns.
It also serves only the console's own routes
(`/login`, `/api/v1/admin/*` through the console app); the main site answers
404 for `/api/v1/admin/*`. The console site sends HSTS. A request that comes
through a proxy or tunnel is refused with 403 unless `OPENCTEM_TRUSTED_PROXIES`
lists that proxy (`OPENCTEM_CLIENT_IP_HEADERS` names the header with the client
address). See [First administrator](first-admin.md#sign-in) for how to reach the console.

## Sensors and other clients

A sensor's API URL is the gateway URL, with no port and no path:
`https://ctem.example.com`. With `acme`, or `files` and a publicly trusted
certificate, nothing else is needed. With `internal` (or a private CA) the sensor
host must trust the root certificate: see
[Trust a private certificate authority](../sensors/deploy-docker.md#trust-a-private-certificate-authority).

Sensors use the HTTPS transport through the gateway in every TLS mode. For
sensor gRPC on the same port 443, start the stack with the override
`docker-compose.sensor-passthrough.yml`: the published gateway image already
carries the layer-4 module, so nothing is built; the override sets
`OPENCTEM_SENSOR_GATEWAY=alpn`, so a TLS connection
that offers the sensor routing id is passed through, untouched, to the API's
mutual-TLS listener, and every other connection is served as before. It works
with an IP address or one host name and needs no extra port, DNS name or
certificate. It does not work in mode `http` (the gateway must see the TLS
handshake) nor in the all-in-one image (no layer-4 module). See
[Sensor transport](../sensors/transport.md#grpc-on-port-443-docker-compose).

Test from a sensor host before starting the sensor:

```bash
curl --cacert openctem-root-ca.crt https://ctem.example.com/health
```

| Client | URL |
|---|---|
| REST API with an `oct_` key | `https://ctem.example.com/api/v1/...` |
| SCIM 2.0 | `https://ctem.example.com/scim/v2` |
| MCP | `https://ctem.example.com/api/v1/mcp` |
| Inbound webhooks | `https://ctem.example.com/hooks/jira-integrations/{id}`, `.../hooks/github-integrations/{id}` |
| SAML (service-provider metadata, ACS) | `https://ctem.example.com/api/v1/auth/saml/...` |
| OIDC back-channel logout | `https://ctem.example.com/api/v1/auth/backchannel-logout` |
| API description | `https://ctem.example.com/openapi.yaml` (signed in). The readable reference is on this site: [API](../api/index.md) |

Other tools on other machines need the same CA trust in mode `internal`, for
example `curl --cacert`, `NODE_EXTRA_CA_CERTS` for Node.js or
`REQUESTS_CA_BUNDLE` for Python requests.

## Client IP addresses

The audit log, rate limits and IP allowlists use the client's address.

- The gateway overwrites `X-Real-IP` and `X-Forwarded-For` with the address it
  saw; a client cannot choose its own. It reads an incoming `X-Forwarded-For`
  only from `OPENCTEM_TRUSTED_PROXIES` (default: none from outside).
- The API believes these headers only from `SERVER_TRUSTED_PROXIES`. In Compose
  that is the gateway (`.10`), the web console (`.11`) and the platform console (`.13`) on the fixed internal
  network (`OPENCTEM_NET_PREFIX`, default `172.30.80`); in the all-in-one image
  it is `127.0.0.1`.
- The console runs with `TRUST_PROXY_HEADERS=true` so the browser's address
  reaches the API through its proxy. This is safe only because the console is
  not published.

The Compose stack passes the public origin to the API as `APP_URL`
(`OPENCTEM_PUBLIC_URL`, else `https://<OPENCTEM_HOSTNAME>`); the API derives its
CORS allow-list and e-mail links from it. It must be the exact origin browsers
use, including a non-default port: the API checks the WebSocket `Origin` against
it. Set `OPENCTEM_PUBLIC_URL` when the port is not 443.

## Limits and headers

- Request bodies up to `GATEWAY_MAX_BODY_SIZE` (default `256MB`); the API
  enforces the per-route limits. Bodies are streamed and responses flushed
  immediately (long polls, streaming).
- HTTP/1.1 and HTTP/2; no HTTP/3.
- `Strict-Transport-Security: max-age=31536000` in modes `internal`, `acme` and
  `files`; `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and
  `Referrer-Policy: strict-origin-when-cross-origin` as defaults that the
  console's own headers override; the `Server` header is removed.
- The access log redacts `Authorization` and `Cookie`, removes the `X-API-Key`,
  `X-Sensor-Api-Key` and `X-CSRF-Token` headers, and replaces invitation tokens in
  legacy paths. See [Log reference](../operations/logs.md#gateway).

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `x509: certificate signed by unknown authority` | Mode `internal` (or a private CA) and the client does not trust the root. | Install the root certificate on the client. |
| `x509: certificate is valid for X, not Y` | The client uses a name or IP other than `OPENCTEM_HOSTNAME`. | Use the same address everywhere, or change `OPENCTEM_HOSTNAME` and restart the gateway. |
| The console loads but live updates never connect | `OPENCTEM_PUBLIC_URL` differs from the origin in the browser (often the port). | Set it to the exact origin, then `docker compose up -d`. |
| `bind: address already in use` on 443 | Another service holds the port. | Stop it, or set `GATEWAY_HTTPS_PORT=4443` and add `:4443` to `OPENCTEM_PUBLIC_URL` (not 8443: that is the platform console's port). |
| The platform console on port 8443 does not open from another computer | The port is published on `127.0.0.1` only. | Use an SSH tunnel, or set `OPENCTEM_ADMIN_BIND` to a private or VPN address ([Docker Compose](docker-compose.md#platform-console)). |
| The platform console answers 403 | Your network is not in `OPENCTEM_ADMIN_ALLOWED_CIDRS`, or a proxy in front is not in `OPENCTEM_TRUSTED_PROXIES`. The page says which. | Change that setting and run `docker compose up -d`. |
| The gateway exits with `openctem-gateway: ...` | A setting is missing. | The message names the variable. |
| `openctem-gateway: OPENCTEM_SENSOR_GATEWAY=alpn needs the gateway image with the layer4 module` | The sensor routing is set on the stock image. | Start with `docker-compose.sensor-passthrough.yml` (the gateway image already has the module; no build), or unset `OPENCTEM_SENSOR_GATEWAY`. |
| `openctem-gateway: OPENCTEM_SENSOR_GATEWAY=alpn needs a TLS mode` | The sensor routing is set in mode `http`. | Sensors use HTTPS behind your proxy; unset `OPENCTEM_SENSOR_GATEWAY`. |
| The Sensors page says sensors use HTTPS (`foreign_certificate`) | The gateway terminates TLS for sensor connections (the stock image). | Expected. For gRPC see [Sensor transport](../sensors/transport.md#grpc-on-port-443-docker-compose). |
| `ca/openctem-root-ca.crt` is missing | Not mode `internal`, or the CA was not created within 120 s. | Check `docker compose logs gateway`; restart the gateway. |
| `Pool overlaps with other one on this space` | The internal `/24` collides with another network. | Set `OPENCTEM_NET_PREFIX` to a free prefix, for example `172.31.90`. |
| A script with a Bearer token gets 401 | It also sends the `auth_token` cookie. | Do not send the session cookie with a token. |
| `413` on a large upload | Body larger than `GATEWAY_MAX_BODY_SIZE` or the API's per-route limit. | Raise `GATEWAY_MAX_BODY_SIZE` if the route allows it. |
| The audit log shows the proxy's address for every request | Mode `http` or a load balancer in front, without `OPENCTEM_TRUSTED_PROXIES`. | Set it to the proxy's CIDR. |
