---
title: API key flow
parent: Identity and access flows
grand_parent: How it works
nav_order: 11
description: How a read-only API key or an import-only key is created, checked on every request, and revoked.
---

# API key flow
{: .no_toc }

A member creates an API key in **Organization settings > People and access > API keys** to read data from a
script. The key is shown once, belongs to that person in one organization,
and can only read. Every request is checked against what the person may
still do. To send scan reports from a script, use an
[import-only key](#import-only-keys) instead.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Member
    participant S as Script
    box Platform
    participant P as Platform API
    end
    U->>P: create key, read scopes, expiry, step-up and two-factor
    P->>P: each scope is a read permission the member holds
    P->>P: expiry 1 to 365 days, within the organization's maximum
    P->>P: store prefix and keyed hash, audit first, else no key
    P-->>U: key shown once
    S->>P: request with Authorization Bearer or X-API-Key
    P->>P: find by prefix and hash, active, not expired
    P->>P: owner still an active member, organization open
    alt not allowed
        P-->>S: 401, 403 read-only or endpoint not allowed, 429 over the rate
    else
        P->>P: permissions are the scopes the member still holds
        P-->>S: data within the member's data scope
    end
```

1. Scopes are read permissions only, and the creator must hold each one.
2. The organization sets the longest allowed expiry (365 days, the ceiling, unless
   the organization chose a shorter one). The person is told a week before a key expires.
3. If the creation cannot be audited, the key is revoked and the request
   fails.
4. Keys are never accepted in the URL. They cannot be used for account,
   sign-in, administration, key or SCIM endpoints, and cannot change data.
5. When the member loses a permission or leaves the organization, the key
   loses it too at the next request.

### Import-only keys

From v0.35.0 an owner or administrator can create a key that only sends scan
reports, for a CI job or a scheduled task:

1. It belongs to a service account whose role may update findings, manage and
   import assets and view findings. Create it from the service account's
   **Generate key** with the choice **Import only**.
2. It can call `POST /api/v1/findings/imports` and read that upload's result.
   Every other request, reads and the MCP server included, answers 403.
3. It can be limited to one asset group and to one format or import mapping.
4. It expires like any key and may send 300 requests an hour by default. It
   never closes findings.

Steps and commands: [Import with an API key](../../scanning/ci-import-key.md).

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The key is wrong, revoked or expired | 401 Invalid credentials | Create a new key. |
| The request changes data | 403 API keys are read-only | Use the console, or an import-only key for scan reports. |
| An import-only key calls another endpoint | 403 This key can only send imports | Use a read key for reads. |
| The endpoint is not for keys | 403 | Use the console. |
| Too many requests | 429 with Retry-After | Slow down or raise the key's rate. |
| No two-factor on your account | Key creation refused | Turn on two-factor first. |

## Security

- **At rest.** Only a prefix and an HMAC hash are stored.
- **Least privilege.** Read only (or import only), never more than the owner of
  the key holds now, never administrator.
- **Organization isolation.** The organization comes from the key, never the
  request.
- **Audit.** Requests made with a key are audited with the key's id.

## Related

- [API authentication](../../api/authentication.md)
- [MCP server and OAuth](mcp-oauth.md)
