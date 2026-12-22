---
title: Import with an API key
parent: CI/CD integration
grand_parent: Scanning
nav_order: 6.5
description: Send scan reports from a scheduled job or a CI system without OIDC, with an import-only service account key.
---

# Import with an import-only key
{: .no_toc }

A job that cannot use the CI runner identity (a scheduled task, a CI system
without OIDC, a scanner on a server) sends its reports with an **import-only
key**: a service account key that can only send reports and read their
result. Needs OpenCTEM v0.35.0 or later.

Prefer [Upload existing reports](ci-upload.md) when your CI system issues OIDC
tokens: it stores no secret at all.

1. TOC
{:toc}

## Create the key

Owners and administrators only.

1. **Organization settings > People and access > Service accounts**: create a service account for the job (for
   example `Nightly scan import`).
2. Give it a role with **Update findings**, **Manage assets**, **Import
   assets** and **View findings** (**Organization settings > People and access > Roles**).
3. Open the service account, **Generate key**, and set **Key can** to
   **Import only**.
4. Optional: **Asset group** (findings land only on that group's assets) and
   **Format** (the only format the key accepts, for example `ctis`, `sarif`
   or `mapping:<name>`).
5. Pick an expiry and copy the key. It is shown once.

## Use it

```sh
export OPENCTEM_URL=https://ctem.example.com
export OPENCTEM_API_KEY=oct_...        # from your CI system's secret store

openctem import --format sarif results.sarif
nmap -sV -oX - 192.0.2.0/24 | openctem import --format nmap
```

`openctem import` converts the file on the runner and sends a CTIS report
(format `ctis`). Without the CLI, send the file itself:

```sh
curl -sS -H "Authorization: Bearer $OPENCTEM_API_KEY" \
  -F file=@results.sarif \
  "$OPENCTEM_URL/api/v1/findings/imports"
```

The answer is a receipt; `GET /api/v1/findings/imports/{id}/result` returns
what the upload did once it is imported.

## What the key can and cannot do

| | |
|---|---|
| Can | send reports to your organization, read the result of its own uploads |
| Cannot | read assets, findings or anything else; change settings, users or keys; close findings (`coverage=full` is refused) |
| Organization | always the key's, never taken from the file |
| Scope | every host in a report is checked against your scope; hosts outside it are recorded for review and never scanned |
| Expiry | required: your organization's maximum (90 days by default), at most a year |
| Rate | 300 requests an hour by default, plus 6 uploads a minute per organization |
| Audit | every import is recorded with the key's name and id |

`openctem targets export` reads your assets, so it needs a read key; an
import-only key is refused there.

## If the key leaks

Delete it: the service account's key list, **Delete key**. Uploads still
waiting in the queue are refused too. A leaked key cannot read your data or
change your configuration; check the audit log (filter on the key's name) for
what it imported.

## Errors

| Answer | Meaning |
|---|---|
| 403 "API keys are read-only" | the key is a read key: create one with **Key can: Import only** |
| 403 "This key can only send imports" | an import-only key was used on another route |
| 403 "This key only sends ... uploads" | the key is limited to one format |
| 403 "This key's asset group no longer exists" | the group the key is limited to was deleted: create a new key |
| 429 | the rate limit; wait for `Retry-After` |
