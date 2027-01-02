---
title: Pause, remove and delete a sensor
parent: Sensor flows
grand_parent: How it works
nav_order: 7
description: What happens to a sensor's work and keys when an administrator pauses, removes or deletes it, and what the sensor does next.
---

# Pause, remove and delete a sensor
{: .no_toc }

An administrator stops a sensor from the menu of its sheet under
**Discovery > Sensors**. **Pause** keeps its running work and can be undone.
**Remove** is final: its key is cancelled at once, its findings and history stay.
**Delete for good** removes the record of a removed sensor. Use **Remove** when a
host or key may be compromised. In the API, remove is called revoke.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor A as Administrator
    box Platform
    participant P as Platform API
    participant Q as Job queue
    end
    box Your network
    participant S as Sensor
    end
    A->>P: Remove (sensor write or revoke permission)
    P->>P: status revoked, every signing key revoked
    P->>Q: jobs the sensor held: routed work back to the queue, the rest failed
    P-->>S: an open gRPC control stream is closed
    S->>P: next heartbeat or request
    P-->>S: refused, the same answer as an unknown key
    S->>S: stop claiming, log "pair again", retry slower up to every 10 minutes
```

1. Remove marks the sensor revoked and revokes all its signing keys. Revoked
   is final: the sensor cannot be resumed. It leaves the list, every total and
   every limit; the status filter **Removed** shows it, with when and by whom.
2. Jobs the sensor held are taken back. Work that may run on another sensor
   returns to the queue; the rest fails with the reason.
3. The sensor's next request is refused with the same answer an unknown key
   gets. The sensor stops taking work and keeps retrying with growing waits.
   It keeps its identity files; remove them on the host.

### The three actions

```mermaid
stateDiagram-v2
    Active --> Paused: Pause
    Paused --> Active: Resume, or the end time
    Active --> Removed: Remove
    Paused --> Removed: Remove
    Removed --> Deleted: Delete for good, re-authenticate
    Deleted --> [*]
```

| Action | Its jobs | Its keys | The sensor |
|---|---|---|---|
| Pause | Running jobs finish and their results are accepted; no new job | Kept | Heartbeat goes on, no new work |
| Remove | Released: routed work re-queued, the rest failed | All revoked | Refused on every request, final |
| Delete for good | Released the same way | Removed with the record | Refused on every request |
| Disable (API only) | Released the same way | Kept | Heartbeat answered with pause, no work |
| Revoke one key | Not released at once | That key only | Refused when it signs with that key |

A pause may have an end time, when the sensor resumes by itself, and a reason.
While the only sensor of a scan is paused, the scan says so.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| You need the sensor back after you removed it | It cannot be resumed | Pair it again as a new sensor. |
| The sensor still runs on the host | Its log repeats that the key was revoked | Stop it and remove its data volume. |

## Security

- Revocation takes effect on the sensor's next request. A gRPC stream is
  checked again when the sensor's status changes.
- A revoked sensor's results that were queued before the revoke are dropped
  and audited when the platform processes them.
- Every action is audited. Delete needs a fresh re-authentication when the organization asks for re-verification on sensitive actions.
- Only administrators of the sensor's organization can act on it. Shared
  sensors are managed by platform administrators.

## Related

- [Pairing and enrollment: revoke a sensor or a key](../../sensors/pairing.md#revoke-a-sensor-or-a-key)
- [Upgrade, back up and remove](../../sensors/operate.md)
- [Security notes: respond to a compromise](../../sensors/security.md#respond-to-a-compromise)
- [Sensor identity and heartbeat](identity-heartbeat.md)
