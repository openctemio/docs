---
title: Conventions
parent: API
nav_order: 2
---

# Conventions: pagination, errors, rate limits

These rules hold across the tenant API (`/api/v1`). The style guide new routes follow is
[api-conventions.md](https://github.com/openctemio/openctem/blob/develop/server/docs/architecture/api-conventions.md)
([RFC-041](https://github.com/openctemio/openctem/blob/develop/server/docs/rfcs/RFC-041-api-path-design.md)); some older routes still differ and converge over time, so check the
[OpenAPI document](index.md#the-openapi-document) for the exact shape of an endpoint.

## Requests and responses

- Bodies are JSON (`Content-Type: application/json`) unless an endpoint says otherwise (file
  imports are `multipart/form-data`).
- Field names are `snake_case`.
- Timestamps are RFC 3339 in UTC, for example `2026-10-08T09:30:00Z`.
- Identifiers are lowercase UUID strings.
- Clients must ignore response fields they do not know and tolerate new enum values.
- Send `X-Request-ID` to correlate your request with server logs; the API echoes it (or the one
  it generated) in the response.

### Methods

| Operation | Method and path | Success |
|---|---|---|
| List | `GET /things` | `200` |
| Get one | `GET /things/{id}` | `200` |
| Create | `POST /things` | `201` |
| Partial update | `PATCH /things/{id}` (fields you leave out are unchanged) | `200` |
| Replace a whole document (for example a settings section) | `PUT /things/{id}` | `200` |
| Delete | `DELETE /things/{id}` | `204` |
| Aggregates | `GET /things/stats` | `200` |
| Action | `POST /things/{id}/{verb}` (for example `.../revoke`, `.../retry`) | `200` or `202` |
| Bulk action | `POST /things/bulk/{verb}` with `{"ids": [...]}` | `200` |

`GET` never changes state.

## Pagination

List endpoints page with `page` (1-based) and `per_page`:

```bash
curl -H "Authorization: Bearer $OPENCTEM_API_KEY" \
  "https://openctem.example.com/api/v1/assets?page=2&per_page=50"
```

```json
{
  "data": [ { "id": "6f1c...", "name": "app.example.com" } ],
  "total": 412,
  "page": 2,
  "per_page": 50,
  "total_pages": 9
}
```

- `per_page` defaults to 20 on most lists and is capped at 100; a larger value is lowered to 100.
- A `page` or `per_page` that is not a positive whole number is `400`.
- Append-only or very large collections (audit logs, event streams, exports) page with an opaque
  `cursor` instead and return `next_cursor`; an empty `next_cursor` means the end.

## Filtering

Findings (and web endpoints) use the **list query contract** ([RFC-048](https://github.com/openctemio/openctem/blob/develop/server/docs/rfcs/RFC-048-list-query-contract.md)). Other lists accept the
filters listed for them in the OpenAPI document.

- A filter parameter is the singular name of the response field; several values are separated by
  commas: `severity=critical,high`.
- Operators are suffixes: `_not`, `_gt`, `_gte`, `_lt`, `_lte`, `_null`, `_contains`. Example:
  `cvss_score_gte=7`, `first_detected_at_gte=2026-09-01T00:00:00Z`.
- Booleans start with `is_` or `has_`: `is_in_kev=true`.
- Free text is `q`.
- Sorting is `sort=field,-other` (a leading `-` means descending).

```bash
curl -H "Authorization: Bearer $OPENCTEM_API_KEY" \
  "https://openctem.example.com/api/v1/findings?severity=critical,high&epss_score_gte=0.1&q=log4j&sort=-priority_class"
```

Findings can be narrowed by the asset they are on:

| Parameter | Meaning |
|---|---|
| `asset_type`, `asset_type_not` | the asset's type: `domain`, `subdomain`, `ip_address`, `certificate`, `service`, `application`, `host`, `repository`, ... |
| `asset_domain`, `asset_domain_not` | `example.com`: the domain and every asset that belongs under it (names, the addresses they resolve to unless shared CDN or hosting addresses, services on them, certificates, web applications); `*.example.com`: only under it. Up to 20 values; a public suffix is refused |
| `asset_name`, `asset_name_not` | an asset name pattern: `*` any characters, `?` one, everything else literal; at most 3 wildcards and 200 characters; up to 10 values |

```bash
# Everything of example.com.vn
curl -H "Authorization: Bearer $OPENCTEM_API_KEY" \
  "https://openctem.example.com/api/v1/findings?asset_domain=example.com.vn"
# Subdomain assets under example.com.vn, without the domain itself
curl -H "Authorization: Bearer $OPENCTEM_API_KEY" \
  "https://openctem.example.com/api/v1/findings?asset_domain=*.example.com.vn&asset_type=domain,subdomain"
# Findings on repositories only
curl -H "Authorization: Bearer $OPENCTEM_API_KEY" \
  "https://openctem.example.com/api/v1/findings?asset_type=repository"
```

`seen_from_outside=true` keeps the findings a sensor on the internet reported. `false` is everything else,
also what is not known ([Say where a sensor stands](../sensors/pairing.md#say-where-a-sensor-stands)).

`last_change` on a finding says when a person, an AI agent or the platform last changed it, who did, and
the status or severity before and after. `updated_at` changes with every rescan, so it does not say that.
A finding whose timeline records no change has no `last_change`, and neither has a campaign finding.

With `count=capped`, `GET /api/v1/findings` and `POST /api/v1/findings/search` stop counting at 10,000 and answer
faster: `total` is then at most 10,000, and `total_capped` says that more findings match.

A request takes at most two pattern or `_contains` filters; a third is `400 INVALID_FILTER`
("narrow the filter"). A list that runs past its time limit answers `503 QUERY_TIMEOUT`.

For OR conditions and nesting, `POST /api/v1/findings/search` takes a filter document (as a `POST`, it
needs a session; API keys can only `GET`):

```json
{"v": 1, "filter": {"all": [ ... ]}, "sort": ["-epss_score"]}
```

`GET /api/v1/meta/filters/findings` returns the machine-readable contract: every field, its
operators, its enum values, and the JSON Schema of the filter document. `GET /api/v1/findings/stats`
and `GET /api/v1/findings/groups` take the same parameters as the list, so their counts match it.

Limits: 50 conditions, nesting depth 3, 100 values per list (500 ids in a search document), 200
characters per value (`q`: 255), 32 KB search body, 2 pattern or contains filters. A filter that does not parse, or a field that
cannot be sorted, is `400 INVALID_FILTER` with `details` naming each bad parameter or JSON path.

Older parameter names on findings (`severities`, `search`, ...) still work as deprecated aliases and
answer with `Deprecation` and `Sunset` headers. Move to the new names.

### Saved views

`/api/v1/views` stores a filter document plus page state. `?view=<id>` on `/findings`,
`/findings/stats`, `/findings/groups` and `/findings/export` runs the view's filter as the caller,
with the request's own parameters overriding it field by field.

### Export

`GET /api/v1/findings/export` (or `POST` with a filter document) streams CSV or NDJSON in the
list's `sort` order from one database snapshot, at most 10,000 rows, and needs `findings:export`.
`X-Export-Max-Rows` states the cap. After the last row come the trailers `X-Export-Rows`, the number of
rows, and `X-Export-Truncated`, which reports a cut: narrow the filter for a larger set. An export that
breaks off ends with a transfer error, never like a whole file, so check for it in a script (curl exits
with an error). Rows (CSV and NDJSON alike) carry only 40 allowlisted columns: no
evidence, scanner output, descriptions, free-form metadata or secret details. An unknown filter
parameter answers `400 INVALID_FILTER`. One export per user runs at a time. Exports are
audit-logged.

### Bulk change by filter

`POST /api/v1/findings/bulk/by-filter/status` and `POST /api/v1/findings/bulk/by-filter/assignee`
apply a change to every finding the list's filter selects, recompiled on the server in the
caller's data scope. Send `expected_count`: when the selection no longer matches it the answer is
`409 SELECTION_CHANGED` with the new count. The cap is 10,000 findings; up to 1,000 run in the
request and more run in the background as an operation you read with `GET /api/v1/operations/{id}`
(only its creator can). False positive, accepted risk and duplicate are never set by filter, and a
closing status needs a note and is a [sensitive action](authentication.md#step-up-for-sensitive-actions). An organization may change 20,000 findings by
filter per hour, and a person may have one operation running. Every run writes a summary audit row
and every changed finding its own.

A running change reads its author's membership, permissions and data access again before
every 100 findings. Findings the author can no longer see are skipped and counted. If the author lost
access or a permission the change needs, the operation ends with status `stopped` and `stop_reason`
`person_inactive` or `permission_lost`; what was changed stays. Every operation has `remaining`, the
number of items not reached. Bulk dismiss does the same and skips what it did not reach with the
reason `access_lost`.

## Embedding related data: `include=`

Some resources embed related data on request, for example
`GET /api/v1/tools?include=settings,stats`. The rules:

- Each resource has a fixed list of includes (tools: `settings`, `availability`, `stats`;
  capabilities: `usage`). An unknown value, a nested one (`a.b`) or more than three is
  `400 INVALID_INCLUDE`.
- An include you lack the permission for is left out and listed in `meta.omitted_includes`; it is
  not an error.
- Expensive includes lower the page size to 50 and cost extra rate-limit tokens. A response that
  used `include=` is `Cache-Control: private, no-store`.

## Errors

Errors on the tenant and admin planes use one envelope:

```json
{
  "error": "NOT_FOUND",
  "code": "NOT_FOUND",
  "message": "finding not found"
}
```

`code` is the stable, machine-readable part; `message` is for people and may change. `error`
repeats the code. `details` (its shape depends on the error, for example the fields that failed
validation or the filter parameters that did not parse) and `request_id` are present when there
is something to add.

| Status | When | Common codes |
|---|---|---|
| `400` | malformed input, or a custom role named like a built-in one | `BAD_REQUEST`, `ROLE_NAME_RESERVED`, `INVALID_FILTER`, `INVALID_INCLUDE`, `TOO_MANY_IDS` |
| `401` | not authenticated, or the credential is invalid, expired or revoked | `UNAUTHORIZED` |
| `403` | authenticated but not allowed; module turned off for the organization; an API key on a route it may not use | `FORBIDDEN`, `MODULE_NOT_ENABLED`, `APPROVAL_REQUIRED`, `STEP_UP_REQUIRED`, `IP_NOT_ALLOWED` |
| `404` | does not exist, **or** outside your organization or data scope | `NOT_FOUND` |
| `409` | state conflict, a value that must be unique is taken, or a finding would become the duplicate of a less severe one (`POST /api/v1/findings/{id}/duplicates`) | `CONFLICT`, `ORGANIZATION_URL_NOT_AVAILABLE` |
| `422` | semantically invalid | `VALIDATION_FAILED`, `UNPROCESSABLE_ENTITY` |
| `429` | rate limited (see `Retry-After`), or a finding was re-checked in the last 10 minutes or 3 checks of its asset are running (`POST /api/v1/findings/{id}/validate`) | `RATE_LIMIT_EXCEEDED` |
| `500` | server error (details are logged, never returned) | `INTERNAL_ERROR` |
| `502`, `503` | an upstream service failed, or the API is not ready | `UPSTREAM_ERROR`, `SERVICE_UNAVAILABLE` |

An object you may not see is always `404`, never `403`, so a response does not reveal that it
exists. This holds for the organization in the URL too: on `/api/v1/tenants/{tenant}/...`, a
signed-in person who is not a member of the named organization (or who left it) gets the same
`404` "Tenant not found" as for an organization that does not exist. A suspended member
still gets `403`.

One mapping turns every service error into its status, so the same kind of error
gets the same status everywhere: not found `404`, a duplicate or conflicting change `409`, invalid
input `400`, a refusal `403`, a query that took too long `503`. A request that would repeat a
unique value (a second business unit of the same name, a custom tool named like a platform tool, a
taken group slug) answers `409` "Resource conflict", never naming the constraint or the value. Creating an organization,
changing its URL and creating the first organization at sign-up answer `409`
`ORGANIZATION_URL_NOT_AVAILABLE` when the URL is taken or reserved; the answer names no URL and no organization. Errors written by middleware (an unsupported
or unreadable compressed body, a recovered failure) use the JSON envelope too. Every other `5xx`
keeps a generic message; the error stays in the server log with the request id.

A query problem for an unknown value carries `field` and, when no allowed value is close, the
allowed values as suggestions.

### Lists of ids

Every list of ids in a request body (`asset_ids`, `finding_ids`, `ids`, `zone_ids`
and the others) has a ceiling. The list is trimmed and de-duplicated, and a longer one answers
`400 TOO_MANY_IDS`; `message` and `details.params.max` name the ceiling (for example 500 for
linking assets or findings to a compensating control, 100 for attacker profiles on a cycle). For
more findings, use the [by-filter routes](#bulk-change-by-filter). Bulk dismiss keeps its own code, `BULK_DISMISS_TOO_LARGE`.

The sensor plane (`/api/v2/sensor`) returns RFC 9457 problem documents
(`application/problem+json`) instead.

## Changes made by AI agents and API keys

The answer says who acted through an AI agent or an API key, in the field `via`: on a
finding's timeline, comments, approval, severity and retest requests, scan approval requests, scan
runs, remediation tasks and their history. Findings, a finding's timeline, approvals, scan
approvals, scan runs, remediation tasks and the audit log take the filter `via` (`any` for every AI
agent, or one label's id), as do the findings and audit exports.

## Idempotency

Most of the tenant API does not read an `Idempotency-Key` header. The exceptions are the file import
(`POST /api/v1/findings/imports`, see [Ingesting results](ingest.md#upload-a-report-another-tool-exported))
and the CI results upload. `POST /api/v1/scans/{id}/trigger` and `POST /api/v1/scans/quick` read it too. For the rest, make retries safe yourself: `GET`, `PUT`
and `DELETE` are idempotent; before retrying a `POST` that may have succeeded, check whether the
object exists.

The sensor results protocol is idempotent by design: the sensor chooses the report id, and
sending the same report again is answered as a replay. Outbound notifications carry an
`Idempotency-Key` header for receivers (see [Webhooks](webhooks.md)).

## Rate limits

Several limits apply; the first one a request hits answers `429`.

| Limit | Default | Keyed by |
|---|---|---|
| Global | 100 requests/s, burst 200 (`RATE_LIMIT_RPS`, `RATE_LIMIT_BURST`) | client address |
| Authenticated reads (`GET` on tenant routes) | 120 requests/min (`RATE_LIMIT_READ_PER_MIN`) | user |
| API key or MCP connection | the key's `rate_limit` per hour, if set; at most 60 requests at once (burst 60) | key |
| AI applications of one person | 3,600 requests an hour, shared by all of them | person |
| Sign-in, password reset, second factor | stricter fixed limits | client address, account |
| Finding import | 6 per minute, burst 3 | organization |
| Asset CSV import | 10 per minute, burst 3 | client address |
| AI analysis (`POST /api/v1/findings/{id}/ai/analyze`) | 10 per minute | organization |

Responses from the limiters carry:

```
X-RateLimit-Limit: 200
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1791450000
Retry-After: 1
```

Back off for `Retry-After` seconds before retrying. `RATE_LIMIT_ENABLED=false` turns most
of these limits off outside production; with `APP_ENV=production` the API refuses to start with it.

## CSRF

Cookie-authenticated requests that change state need the `X-CSRF-Token` header (double-submit of
the `csrf_token` cookie). Header-authenticated requests (`Authorization: Bearer`, `X-API-Key`)
need nothing. See [Authentication](authentication.md#csrf-protection).

## CORS

Browser clients on another origin are allowed only from `CORS_ALLOWED_ORIGINS` (by default the
console's own address). Server-side clients are not affected.
