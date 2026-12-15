---
title: Rule source credentials
parent: Secrets flows
grand_parent: How it works
nav_order: 2
description: How the access token of a private rule repository is stored and used by the platform, and why it never reaches a sensor.
---

# Rule source credentials
{: .no_toc }

A rule source is a Git repository of your own rules, templates or wordlists.
When the repository is private, an administrator gives the platform a read
token for it through the API. The platform alone uses the token to fetch the
repository. What it fetches is stored as a signed snapshot. The token never
leaves the platform.

{: .note }
> Secret delivery to sensors is being redesigned. This page describes what the
> current release does.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor A as Administrator
    box Platform
    participant P as Platform API
    participant DB as Database
    participant J as Sync job
    end
    box Internet
    participant G as Git host
    end
    A->>P: set the source's token, step-up confirmed
    P->>P: seal the token with the source, organization and host
    P->>DB: store the encrypted token, return only its last 4 characters
    J->>DB: read the source and open its token
    J->>J: check source, organization and host match
    J->>J: dial check, private addresses only where allowed
    J->>G: fetch over HTTPS
    G-->>J: repository content
    J->>J: lint, build and sign a snapshot, store it
```

1. Setting a token needs the right to change rule sources, and a fresh
   step-up when the organization asks for re-verification on sensitive
   actions. The answer shows only whether a token is set and its last four
   characters.
2. The token is sealed with the source, the organization and the Git host,
   and encrypted with the installation's key.
3. A sync opens the token only for that same source, organization and host.
   Changing the host of a source clears its token.
4. The platform fetches over HTTPS only. It refuses loopback, metadata and
   private addresses, unless the installation opened a private range and your
   organization may use private Git hosts. It never sends the token to
   another host on a redirect.
5. The snapshot is signed and stored as a content pack. Sensors only ever
   receive content packs by digest, so the token is never sent to a sensor.
   Scans do not run rule source snapshots yet.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The token is wrong or expired | The sync of the source fails with "credentials refused" | Set a new token. |
| The source cannot be reached | From v0.32.1 a failed test or sync says what went wrong in one fixed sentence (could not connect, timed out, certificate not trusted, credentials refused, not found, rate limited or server error), never the network error or the Git host's answer; the detail is in the server log. A host that does not resolve and one that resolves to an address the platform does not connect to get the same answer | Check the URL; for a private Git host, ask the platform operator to open its range |
| The host of the source changed | The stored token is cleared | Set the token again for the new host. |
| The organization asks for re-verification and you have not confirmed | Setting the token is refused | Confirm your identity and retry. |

## Security

- **At rest.** AES-256-GCM with the installation's encryption key, bound to
  the source, organization and host.
- **In transit.** Only between the platform and the Git host, over HTTPS.
  The token never travels to a sensor.
- **Audit.** Setting and clearing a token are audited.

## Related

- [Scanner content and content packs](../../sensors/content-delivery.md)
- [Proxy credentials](proxy-credentials.md)
