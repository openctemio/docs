---
title: Ingesting results (CTIS)
parent: API
nav_order: 5
---

# Ingesting results (CTIS)

See how it works: [Finding import](../how-it-works/integrations/finding-import.md).

Assets, findings and dependencies enter OpenCTEM in one format, **CTIS** (the CTEM Interchange
Schema, version 2.0). There are five ways to get results in:

| Way | Who sends | Credential | Use it when |
|---|---|---|---|
| A sensor runs the scan | the sensor | sensor key | you scan with OpenCTEM (built-in or [custom tools](../developers/tool-authoring.md)) |
| A CI job | `openctem-ci` | the CI system's OIDC identity | you scan in pipelines; see [CI integration](../scanning/ci-integration.md) |
| Upload a report another tool exported | a person in the console, or a session | session | you already have Nessus, Qualys, SARIF, trivy, ... output |
| A scheduled job or scanner uploads its report | `openctem import`, or `curl` | an [import-only API key](../scanning/ci-import-key.md) | your job has no CI identity and no sensor |
| Send CTIS directly over the sensor protocol | your own program | sensor key | you write a custom collector or connector |

All of them end in the same ingest pipeline: CTIS validation, asset identity resolution,
fingerprinting and deduplication, then priority classification.

```mermaid
flowchart LR
    S1["Sensor<br/>(sensor key)"] --> V
    S2["CI job<br/>(OIDC identity)"] --> V
    S3["Report upload<br/>(session or import-only key)"] --> V
    S4["Your program<br/>(sensor key)"] --> V
    V["CTIS validation"] --> I["Asset identity<br/>resolution"]
    I --> D["Fingerprinting and<br/>deduplication"]
    D --> P["Priority<br/>classification"]
    P --> O["Assets, findings,<br/>dependencies"]
```

The organization always comes from the credential, never from the report.

## The CTIS format

CTIS is specified in the [openctemio/ctis](https://github.com/openctemio/ctis) repository:

- the normative specification, [docs/spec.md](https://github.com/openctemio/ctis/blob/main/docs/spec.md);
- the JSON Schemas, [schemas/v2](https://github.com/openctemio/ctis/tree/main/schemas/v2) (JSON Schema 2020-12);
- worked examples, [examples/](https://github.com/openctemio/ctis/tree/main/examples);
- how OpenCTEM applies the specification, the [receiver profile](https://github.com/openctemio/ctis/blob/main/docs/profiles/openctem.md);
- Go types (`github.com/openctemio/ctis/v2`), with `Report.Validate()`.

The media type is `application/vnd.ctis+json; version=2.0` and a CTIS file is named `*.ctis.json`.
OpenCTEM accepts CTIS 2.x only, on every path. A 1.x document is rejected (`422 version-mismatch` on the
sensor protocol, a validation error elsewhere) with a message that names the upgrade, so producers and the platform are
upgraded together ([Migrating to CTIS 2.0](../operations/ctis-2-migration.md)).

A minimal report:

```json
{
  "version": "2.0",
  "metadata": {
    "id": "019a2b3c-4d5e-753f-ba0c-a5997982b6ae",
    "generated_at": "2026-10-08T09:30:00Z",
    "channel": "scanner"
  },
  "tool": { "name": "acme-scanner", "version": "0.4.0", "techniques": ["dast"] },
  "assets": [
    { "id": "a1", "type": "web_origin", "value": "http://app.example.com" }
  ],
  "findings": [
    {
      "type": "misconfiguration",
      "title": "Service is served over plaintext HTTP",
      "severity": "medium",
      "asset_ref": "a1",
      "rule_id": "http-plaintext"
    }
  ]
}
```

Check a file before you send it with the `ctis` command line tool (it reads only the files you name
and never fetches a URL):

```bash
go install github.com/openctemio/ctis/v2/cmd/ctis@v0.1.0
ctis validate report.ctis.json     # exit 0 valid, 1 invalid, 2 usage or I/O error
```

Rules that matter in practice:

- `version` is `MAJOR.MINOR`. The receiver decodes **strictly**: an unknown member, or an enum
  value it does not know, is refused, not dropped. Do not send members newer than the CTIS
  version your OpenCTEM release understands.
- `metadata.id` is required: a UUIDv7 you generate. A retry sends the same id; the platform
  deduplicates on your credential and that id. A document carries no ids of the receiver; put your
  own ids in `source_refs` (`system`, `id`).
- `assets[].id` and every `*_ref` are references local to the document. They are at most 255
  characters and are never UUID-shaped.
- `finding.asset_ref` is required and must name an `assets[].id` of the same report.
- Asset types are `domain_name`, `web_origin` (`scheme://host[:port]`), `host`, `service`
  (`host:port/transport`, linked from its host by an `exposes` relationship), `identity`,
  `ip_range`, `kubernetes_cluster` and the others of the specification. Send each value in its
  canonical form (`ctis validate` refuses a value that is not).
- `properties` is an opaque bag that receivers give no meaning to. Namespaced data goes in
  `extensions`.
- `severity` is `critical`, `high`, `medium`, `low` or `info`. A `status` you send is treated as a
  hint; OpenCTEM manages the finding lifecycle itself.
- Do not set `criticality` from a scanner: it is business context owned by the asset owner.

## Upload a report another tool exported

`POST /api/v1/findings/imports` takes a file exported by another security tool, converts it to
CTIS with the `importer` package of the CTIS module and its format adapters, and ingests it with the uploader's rights. In the console
this is **Findings > Import results**.

Formats (detected from the content, not from the file name):

| Family | Formats |
|---|---|
| Vulnerability scanners | Nessus v2 XML (`.nessus`), Qualys host detection XML (with an optional KnowledgeBase file), vuls, nuclei JSON, ZAP (JSON and XML) |
| Discovery and web tools | nmap, testssl, ffuf, arjun, s3scanner, reconFTW |
| Code and dependencies | SARIF 2.1.0, semgrep, opengrep, trivy, grype, osv-scanner |
| Secrets | gitleaks, betterleaks |
| SBOM and advisories | CycloneDX (SBOM, VDR, VEX), SPDX, CSAF 2.0, OpenVEX |
| Other platforms | CTIS 2.x, DefectDojo Generic Findings JSON, bug-bounty reports (`bounty_report`, JSON or CSV; they become `bug_bounty` findings) |

An import or scan of SARIF keeps the rule's long description, its advice on the fix and
the scanner's message about the place. Findings already stored get the text with the next import or
scan of the same tool. Fix advice is updated by a later report; text that a person wrote stays.

The mapping of each format is documented in
[ctis docs/importers](https://github.com/openctemio/ctis/tree/main/docs/importers) and
[docs/interop.md](https://github.com/openctemio/ctis/blob/main/docs/interop.md). The standard formats
(SARIF 2.1.0, CycloneDX 1.5 and 1.6, SPDX 2.3, CSAF 2.0, OpenVEX 0.2.0, and OCSF 1.3.0 for export)
are separate adapter modules, `github.com/openctemio/ctis/v2/interop/<format>`. The response
lists the formats your server supports as `supported_formats`.

Request (`multipart/form-data`):

| Part or query | Meaning |
|---|---|
| `file` (up to 10) | an exported file, or a ZIP of them |
| `knowledge_base` | the Qualys KnowledgeBase XML; send it **before** `file` |
| `?dry_run=true` | parse and count only; nothing is written |
| `?format=` | force the format of a single file, or `mapping:<name>[@<version>]` (or `mapping:<id>`) to read the file through a saved import mapping; always partial coverage, unknown mapping answers `400 unknown_mapping` (see [Import with a mapping](../user-guide/import-mappings.md)) |
| `?min_severity=` | drop findings below `info`, `low`, `medium`, `high` or `critical` |
| `?coverage=full&asset_id=…` | the file is a complete scan of these assets (1 to 100) by its tool: their open findings of that tool that the file does not report are closed (needs `findings:status`, a [sensitive action](authentication.md#step-up-for-sensitive-actions), see below) |
| `Idempotency-Key` header | 1 to 128 printable ASCII characters: a retry of the same upload returns the first answer instead of importing again |

```bash
# A preview first: parse and count, write nothing.
curl -X POST "https://openctem.example.com/api/v1/findings/imports?dry_run=true" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -F "file=@scan-results.nessus"
```

The call needs `findings:write`, `assets:write` and `assets:import`. Use the console, a session access
token as above, or, for unattended jobs, an [import-only key](../scanning/ci-import-key.md). Ordinary
API keys are read-only and are refused.

What to expect:

- An import is **applied in the background**. It answers `202` with the receipt's id (receipt
  `status: queued`) and `Location: /api/v1/findings/imports/{id}`; the ingest worker then applies
  the files and finishes the receipt. Read the outcome with
  `GET /api/v1/findings/imports/{id}/result?wait=10` (`findings:read`, visible to the same people as
  the receipt): it waits up to 10 seconds, then answers `queued`, `processing`, `applied` or
  `failed`. `applied` carries the receipt counts (`created`, `updated` = still detected,
  `reactivated`, `closed`, `untouched`, `skipped`, `failed`) and one entry per file; `failed` carries
  a fixed `error_code`, never text from your file. A preview (`dry_run=true`) still answers `200`
  in the request and has no receipt.
- The per-file entry holds the detected format, counts (assets, findings by severity, components,
  VEX statements, skipped records) and parse problems with line and column.
- The files are stored encrypted for your organization until they are applied, then deleted
  (kept 30 days after a failure so it can be investigated); they are never served back.
- Back-pressure: an organization with too many unfinished ingest jobs
  (`INGEST_MAX_PENDING_PER_TENANT`) gets `429` with code `INGEST_QUEUE_FULL` and a `Retry-After`
  computed from how fast its jobs drain; send the same upload again after that many seconds. If
  the server cannot read the queue depth it answers `503` with `Retry-After` and stores nothing.
  A refused import leaves no receipt.
- Limits: 110 MiB request, 10 minutes, 6 imports per minute per organization. ZIP archives: at
  most 50 files, 100 MiB per file, 400 MiB in total, no nested archives or links.
- By default an import never closes findings that are absent from the file. Only an upload that
  declares `coverage=full` for explicit `asset_id` values closes the open findings of its tool on
  those assets that it did not report. That needs `findings:status`, every asset must be in your
  data scope, and nothing closes if a file failed. Findings from pentests and other human sources
  and leaked secrets are never closed this way, and a close of too large a share of the open
  findings is held.
- Without an `Idempotency-Key`, the same files sent again by the same caller within 10 minutes
  are the same import: you get the first receipt, not a second import.
- With `Idempotency-Key`, a retry of the same files returns the first answer and receipt
  (`Idempotent-Replayed: true`); the same key with other files is refused (422), a key still in
  use answers 409, and if the server cannot check the key it refuses the upload (503) without
  importing anything. Keys are kept 24 hours, per user or API key.
- Files are applied with the rights the uploader had when the file was sent, read again when the
  worker runs: a narrowed data scope applies, and an uploader who lost access meanwhile has the
  import refused (`failed`).
- A member with a restricted data scope only adds findings to assets in their scope and creates
  no new assets.
- VEX `not_affected` statements never set a status on their own. `INGEST_VEX` (default `enforce`)
  decides: `off` stores them, `dry_run` also counts what would happen, and `enforce` files a pending
  false-positive request (actor `vex`, with the statement's justification) that a person with
  `findings:approve` decides, like any other false positive. Findings from pentests and other human
  sources are not affected.
- Every import is audit-logged (file names and counts, never content).

### Receipts

Every upload and every sensor run (a scan run, a CI run, a connector sync) gets a receipt:

| Endpoint | Returns |
|---|---|
| `GET /api/v1/findings/imports` | receipts, newest first; filters `source_kind` (`upload`, `scan_run`, `command`, `ci_run`, `connector`, `sensor`) and `source_ref`; `per_page` at most 100; an unknown parameter is refused with 400 |
| `GET /api/v1/findings/imports/{id}` | one receipt, with its actions counted by severity |
| `GET /api/v1/findings/imports/{id}/result` | the outcome of an upload: `?wait=` (up to 10 seconds) holds the request until it is `applied` or `failed` |
| `GET /api/v1/findings/imports/{id}/actions` | the findings it created, saw again, reopened, closed or suppressed (filter `disposition=`) |
| `GET /api/v1/findings/imports/{id}/items` | the reported items that did not become findings (filter `disposition=`) |
| `GET /api/v1/findings/{id}/imports` | the uploads and runs that acted on one finding |

#### Dispositions

Every reported item ends in one disposition on the receipt:

| Disposition | Meaning | Listed by |
|---|---|---|
| `created` | a new finding | `/actions` |
| `still_detected` | an open finding seen again | `/actions` |
| `reopened` | a closed finding that came back | `/actions` |
| `closed` | a finding the upload closed (full coverage only) | `/actions` |
| `suppressed` | a new finding a suppression rule suppressed; the entry names the rule and the **policy version** that decided it (`policy`, `policy_id`, `policy_version`) | `/actions` |
| `out_of_scope` | an item dropped by a scope exclusion, or because it is outside the uploader's data scope | `/items` |
| `rejected` | an item with no target asset | `/items` |
| `quarantined` | an item a sensor report held for review | `/items` |
| `filtered`, `held` | reserved (ingest filters, review gate); not produced yet | |

A suppressed new finding counts as suppressed only, no longer also as created. An item that did
not become a finding has a fixed reason code, the deciding policy and its version, an identity
hash, the asset, tool, title (up to 200 characters) and severity. No evidence is kept for it.
The receipt detail counts items per disposition. Suppression rules and scope exclusions are
applied from a snapshot that is versioned by every change to them; if the snapshot cannot be
loaded the ingest fails and is retried, it never runs with suppression switched off.

They need `findings:read`. Receipt counts cover the whole organization, so only members who see
the whole organization (or hold `dashboards:org:view`) read other people's receipts; everyone
else sees the uploads they made. The per-finding lists only show findings you can see. In
`/items`, items on assets outside your data scope are hidden, and items without an asset are
shown only to members who see the whole organization.

Other upload endpoints:

| Endpoint | Takes |
|---|---|
| `POST /api/v1/components/import` | an SBOM for the components inventory (`assets:components:write`) |
| `POST /api/v1/assets/import/csv` | assets from CSV (`assets:write` and `assets:import`); see [Import assets from CSV](#import-assets-from-csv) |
| `POST /api/v1/pentest/campaigns/{id}/findings/import` | findings into a pentest campaign |
| `POST /api/v1/ci/runs/{id}/results` | a CI run's results: the CTIS document itself (the `{"report": ...}` envelope of 1.x is refused with `400`), or a tool's output file in any importer format (or a ZIP), filed on the run's repository; used by `openctem-ci` with the run token. Answers `202` (see below) |

### Import assets from CSV

`POST /api/v1/assets/import/csv` takes the CSV file itself as the body (`Content-Type: text/csv`). It
needs a signed-in session with `assets:write` and `assets:import`; API keys cannot call it. One file
holds at most 25,000 rows and 50 MB. Split a longer one.

```csv
name,type,tags,criticality,owner,properties
app.example.com,domain,web;prod,high,owner@example.com,"{""team"": ""payments""}"
192.0.2.10,ip_address,prod,medium,,
```

| Column | Value |
|---|---|
| `name`, `type` | required |
| `sub_type`, `description` | text |
| `tags` | separated by `;`, or by `,` in a cell without `;` |
| `properties` | a JSON object |
| `criticality` | `critical`, `high`, `medium`, `low` or `none` |
| `owner` | the owner reference; the email address of a member also makes that member an owner, which gives no access |

Any other column is ignored and named in `columns_ignored`.

- **A new name** creates the asset, with the discovery source `import`. An asset that an exclusion covers
  is not created.
- **A name you already have** completes the asset: an empty description, missing properties and an empty
  owner are filled, and missing tags are added. A value that differs is never written over; it is listed
  in `conflicts` with its row and field. Only assets in your data scope are changed.

Every row is reported. `rows_read` is the sum of `assets_created`, `assets_updated`, `assets_skipped`
(nothing to add) and `rows_failed`. `errors` and `conflicts` list the first 100 each, and
`conflicts_total` counts them all. An unreadable `properties` cell, criticality or owner is listed in
`errors`, and the asset is imported without it.

| Answer | Meaning |
|---|---|
| `400` | The file has too many rows, or cannot be read. Nothing was imported. |
| `413` | The body is over 50 MB. Nothing was imported. |
| `503` `IMPORT_UNFINISHED` | The request ran out of time. `details` holds the counts so far. Send the same file again to continue. |

The whole file is read before the first row is written, so an upload that breaks off imports nothing.

### CI results are applied in the background

`POST /api/v1/ci/runs/{id}/results` stores the report and answers `202` with an `upload_id` and
`Location: /api/v1/ci/runs/{id}/results/{report_id}`. Before it stores anything it decodes the
report and checks that it names only the run's repository. The ingest worker applies it, and
the result is read with the run token:

```
GET /api/v1/ci/runs/{id}/results/{report_id}?wait=10
```

`wait` holds the request up to 10 seconds. The answer is `queued`, `processing`, `applied`
(the counts and the `known` list of results already decided) or `failed` with a fixed
`error_code`. A `dry_run` is not a CI upload. The same body sent twice to one run is one upload,
and an `Idempotency-Key` is kept 24 hours (`503` when the key store cannot be read).

Accepting is refused with `429 INGEST_QUEUE_FULL` and `Retry-After` when the organization's queue
is full, as for imports. The gate (`POST /api/v1/ci/runs/{id}/evaluate`) waits up to 10 seconds
for the run's uploads, then answers `503 INGEST_PENDING` with `Retry-After`; a verdict is never
saved while an upload of the run is pending. An upload that could not be applied fails the run
with `upload_not_applied`. See [CI reference](../scanning/ci-reference.md#platform-api).

### Sensor reports

A sensor report is applied by the same worker, from the same queue, as the lowest-priority lane.

- **Admitted per report.** The first segment of a new report is checked against the
  organization's queue limits (`INGEST_MAX_PENDING_PER_TENANT` jobs and
  `INGEST_MAX_QUEUED_BYTES_PER_TENANT` decoded bytes, default 1 GiB). Further segments of a
  report that was already admitted may go up to twice those limits, so a busy queue does not
  leave half-received reports behind. A refusal is `429` (`queue-full`) with a `Retry-After`
  computed from how fast the organization's jobs drain (5 seconds to 5 minutes, jittered so
  sensors refused at the same moment do not retry together).
- **Sealed at rest.** Segments waiting in the queue are encrypted with the organization's key
  (AES-256-GCM, derived from `APP_ENCRYPTION_KEY`), bound to the organization, job, report,
  segment number and content hash, opened only by the ingest worker, and emptied as soon as the
  segment is applied. Secret-scanner findings and other evidence never sit in clear text in the
  database or its backups while they wait.

Reports held in the sensor results **quarantine** are marked accepted only after they have been
applied: while an accept is applying, a second accept or a discard of the same item answers `409`;
if applying fails the item stays pending and can be accepted again.

### How the queue is shared

Jobs have a lane: urgent (a CI report that has a critical finding or a CVE in the known-exploited
catalog, decided by the server from the report), interactive (imports and other CI uploads) and
bulk (sensor reports). Urgent work goes first, and within a lane the organization with fewer jobs
running goes first. An organization's urgent lane goes ahead of others for one job at a time; its
further urgent jobs wait as interactive, so a report full of critical findings cannot take every
worker.
Only one job per repository (CI), per organization (imports) or per sensor report runs at a time.
Finished jobs and stored files are deleted by an hourly retention job (finished jobs after 30
days). Operators tune it with `INGEST_WORKERS`, `INGEST_MAX_RUNNING_PER_TENANT`,
`INGEST_MAX_PENDING_PER_TENANT`, `INGEST_MAX_QUEUED_BYTES_PER_TENANT` and `DB_INGEST_MAX_CONNS`
and watch the import lag per lane with `openctem_ingest_queue_oldest_seconds{lane}`
([Environment variables](../configuration/environment-variables.md)).

## Send CTIS over the sensor protocol

A custom collector or connector sends CTIS the way sensors do, on the sensor plane
(`/api/v2/sensor`), authenticated with a **sensor key**. The same sensor key is used on the
platform's sensor transport v3 (`/api/v3/sensor`, gRPC with mutual TLS on the API's sensor
listener), see [Transport](../sensors/transport.md). Create the sensor in the console and pair
it or enroll it (see [Pairing and enrollment](../sensors/pairing.md)). The easiest client is the
Go SDK (`github.com/openctemio/sdk-go`, `pkg/sensorkit` and `pkg/client`), which handles
compression, digests, segmentation, retries and request signing. The wire rules, for any
language:

```
PUT /api/v2/sensor/results/{report_id}
Authorization: Bearer octs_...
Content-Type: application/vnd.ctis+json; version=2.0
Content-Encoding: gzip                 (optional: gzip or zstd)
Content-Digest: sha-256=:<base64 SHA-256 of the body as sent>:
Content-Length: <bytes>
```

- `report_id` is a lowercase UUID **you** choose. It is the idempotency key: sending the same
  report again is answered as a replay, not ingested twice. The document's own `metadata.id` (a
  UUIDv7) is the producer id of the report; send the same one on a retry.
- `Content-Digest` (RFC 9530) covers the bytes on the wire, compressed if you compress.
- The answer is `202` with a status document. Poll `GET /api/v2/sensor/results/{report_id}`
  (honour `Retry-After`) until `state` is `completed` or `failed`; the status counts accepted,
  rejected and quarantined records and lists item errors.
- A report too large for one request is sent in segments
  (`PUT .../results/{report_id}/segments/{seq}`, each a complete CTIS document) and closed with
  `POST .../results/{report_id}/commit` (`segment_count`, `segment_digests`).
- The commit may carry a **manifest**: `segments` (per segment `seq`, `sha256` of the decoded
  content in lower-case hex, `bytes`, `assets`, `findings`), `totals` (`assets`, `findings` of
  the whole report) and `report_sha256` (SHA-256 over the 32-byte decoded SHA-256 of every
  segment, concatenated in segment order). The server compares every value with what it stored
  and refuses a mismatch with `409 segment-set-mismatch`, naming `hash_mismatch`,
  `size_mismatch`, `count_mismatch` or `report_hash_mismatch`; the report then stays
  uncommitted. `hello` lists the feature `results_manifest` when the server verifies manifests.
- The status of a committed report has `integrity`: `single` (one segment), `manifest` (verified
  manifest) or `digest_only` (segmented, committed without a manifest). A segmented report
  committed without a manifest does not prove absence, so it never closes findings through
  coverage auto-resolve. The status of an uncommitted report lists the segments the server holds
  (`segments.held`), so a client resuming an upload sends only the missing ones.
- `429 queue-full` carries `Retry-After`: wait that long and send the same segment again (see
  [Sensor reports](#sensor-reports)).
- `GET /api/v2/sensor/hello` returns the protocol level, features and size limits of the server.
- Errors are RFC 9457 problem documents. Session tokens and `oct_` keys are refused (`401`).
- If the organization requires key-bound sensor identity, bearer sensor keys are disabled and
  requests must be signed (RFC 9421); use the SDK.

```bash
REPORT_ID=$(python3 -c 'import uuid; print(uuid.uuid4())')
DIGEST="sha-256=:$(openssl dgst -sha256 -binary report.ctis.json | base64):"
curl -X PUT "https://openctem.example.com/api/v2/sensor/results/$REPORT_ID" \
  -H "Authorization: Bearer $OPENCTEM_SENSOR_KEY" \
  -H "Content-Type: application/vnd.ctis+json; version=2.0" \
  -H "Content-Digest: $DIGEST" \
  --data-binary @report.ctis.json

curl -H "Authorization: Bearer $OPENCTEM_SENSOR_KEY" \
  "https://openctem.example.com/api/v2/sensor/results/$REPORT_ID"
```

The protocol, including the limits, is specified in
[sensor-protocol-v2.yaml](https://github.com/openctemio/openctem/blob/develop/server/api/openapi/sensor-protocol-v2.yaml)
and [RFC-026](https://github.com/openctemio/openctem/blob/develop/server/docs/rfcs/RFC-026-sensor-results-ingest.md).

## What happens to the data

- **Tenant from the credential.** The organization is taken from the sensor key or session, never
  from the report.
- **Identity and deduplication.** Asset values are held in the canonical form of their type (lower-case
  DNS names, canonical IP form, `scheme://host[:port]` for web origins, repository URLs without
  scheme and `.git`); the platform computes its own finding fingerprints (recipe v2), so the same
  finding reported again updates the existing one.
- **Untrusted input.** Report text is treated as hostile: sizes are capped, control characters are
  removed, and secrets in evidence are masked.
