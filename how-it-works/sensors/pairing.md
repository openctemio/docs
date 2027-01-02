---
title: Sensor pairing
parent: Sensor flows
grand_parent: How it works
nav_order: 1
description: How a new sensor joins your organization with one command and one approval, without a secret being copied.
---

# Sensor pairing
{: .no_toc }

An administrator adds a sensor from **Discovery > Sensors > Add sensor** and
runs the command the console shows on the sensor's host. The sensor makes its
own key, the administrator picks the fingerprint the host shows and approves,
and the sensor confirms. The outcome is a sensor registered in the
organization, with a key that never left its host.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor A as Administrator
    box Your network
    participant S as Sensor
    end
    box Platform
    participant C as Console
    participant P as Platform API
    end
    A->>C: Add sensor
    P-->>C: install command with the join value (organization, platform fingerprints)
    A->>S: run the command on the host
    S->>S: create its own key, kept on the host
    S->>P: start pairing, signed with the new key, naming the organization
    P-->>S: single-use code, valid 10 minutes, signed with the platform's pairing key
    S->>P: reveal its random value
    P->>P: compute the fingerprint from both keys and random values
    S-->>A: the host prints the code, the link and the fingerprint
    A->>C: type the code the host shows
    C->>P: look the code up
    P-->>C: three fingerprints, host facts, source address
    A->>C: pick the fingerprint the host shows, approve, re-authenticate
    P->>P: check organization, re-authentication, fingerprint
    P->>P: register the sensor, key pending, trust level New, default grant
    S->>P: poll, then confirm with a signed statement
    P->>P: key active, request completed, administrators notified
```

1. **Add sensor** shows one command to run on a Docker host, and the other
   ways to install. The command holds no secret: its join value names the
   organization and the platform's public fingerprints.
2. You run the command on the host. The sensor creates an Ed25519 key. The
   private key stays in the sensor's data volume.
3. The sensor starts a pairing request. The request is signed with the new
   key and carries the organization from the join value (or a code made
   first) and a commitment to a random value. The platform
   answers with its own random value and signs the answer with its pairing
   key, so the sensor knows which platform it talks to.
4. The sensor reveals its random value. Both sides now compute the same
   fingerprint from the two keys and the two random values. The host prints
   it.
5. You type the code the host shows into the dialog (or open the link it
   printed), which opens the review. You
   pick, out of three, the fingerprint the host shows, check the host facts
   and the address the request came from, and approve with your
   authenticator code or password.
6. The platform registers the sensor at trust level **New** with the grant for
   an internal scanner. The key stays pending. A collector, a connector and a
   code made first ask for more at approval
   ([Pairing](../../sensors/pairing.md#add-a-sensor-one-command-one-approval)).
7. The sensor reads its identity, signs a confirmation, and its key becomes
   active. From then on every request it sends is signed with that key.

### Other ways to start

```mermaid
flowchart TD
    START["Sensor starts with no identity"] --> Q{"What did it get?"}
    Q -- "a code made first" --> CODE["Attach to that code's request"]
    Q -- "no code" --> OWN["Open a request with its own code, print it"]
    Q -- "an enrollment token" --> TOK{"Token valid, one use left?"}
    Q -- "a re-pair code" --> REP["Request that replaces the key of one named sensor"]
    TOK -- "no" --> R401["Refused, the same answer for every reason"]
    TOK -- "yes, auto-approve" --> AUTO["Approved in the token creator's name"]
    TOK -- "yes, needs approval" --> WAIT["Administrators notified to approve"]
    CODE --> REVIEW["Administrator picks the fingerprint and approves"]
    OWN --> REVIEW
    WAIT --> REVIEW
    REP --> REVIEW
    REVIEW --> CONF["Sensor confirms, key active"]
    AUTO --> CONF
```

- **The link.** The sensor prints a code and a link to **/activate**. An
  administrator opens it, or enters the code there, and approves as above.
- **A code made first** (through the API, or by **Pair again…**). The code
  lasts 10 minutes and the console finds the sensor by itself.
- **Enrollment token** (**Sensors > Enrollment tokens**). Creating a token
  needs the approve permission, and a fresh re-authentication when the
  organization asks for re-verification on sensitive actions. Each new sensor
  key spends one use; the same key asking again spends none. A token can approve by itself, with its profile and labels,
  or leave the request for an administrator.
- **Re-pair.** Only a code made by **Pair again…** on a sensor replaces that
  sensor's key. The sensor keeps its name, zones, grant and history, returns
  to trust level **New**, and its earlier keys are revoked.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| The host clock is more than 2 minutes off | The sensor's log, or the console for a code made first, says the clock is ahead or behind | Sync the host with NTP. The sensor retries by itself. |
| You pick the wrong fingerprint | The request closes, every administrator is notified, the host shows a new code | Check the host again and approve the new request. |
| You switched organization after the review | The approval is refused as another organization | Enter the code again in the right organization. |
| The sensor's key is already registered | The sensor's log, or the console for a code made first, says the key is already registered | Use **Pair again…** on that sensor, or remove the old identity and run the command again. |
| Nobody approves within 10 minutes | The request expires, the code is never used again | The sensor shows a new code. Approve that one. |
| The sensor stops after approval and does not confirm within 10 minutes | The pending key is revoked and the unconfirmed sensor removed, with an audit entry | Run the command again. |
| Too many open requests on the platform | The sensor waits and retries | Nothing. It retries with growing waits up to 5 minutes. |
| The platform's answer is not signed, or was changed on the way | The sensor stops with `pairing_answer_unsigned` and names the step (`approval answer` or `confirm answer`); nothing is saved | A platform older than the sensor: upgrade the platform, then pair again. Otherwise something between the sensor and the platform changes its answers (a TLS-inspecting proxy): remove it, or pin the CA with `SENSOR_CA_FINGERPRINT`. |

## Security

- **Trust boundary.** The sensor runs in your network, the platform does
  not. Each side proves itself: the sensor signs with its own key, the
  platform signs its answers with its pairing key, and the fingerprint you
  compare ties the two keys together. A machine in the middle would produce
  a different fingerprint.
- **What the sensor keeps is signed.** The identity, the content keys, the
  job signer's keys and, when the platform uses a private CA, its TLS roots
  reach the sensor in one statement the platform signs with the same pairing
  key, made for this sensor's key and this request only. A machine in the
  middle that passes the first answer through untouched still cannot change
  what the sensor keeps: the sensor refuses the changed answer and saves
  nothing.
- **No secret is copied.** A code or token only says which organization and
  which approval a key belongs to. It never authenticates anything alone.
  Codes are stored as keyed hashes, never in clear.
- **Organization isolation.** A code made in one organization attaches its
  request to that organization only. Another organization cannot read,
  approve or reject it. The approval must name the organization of your
  session.
- **Audit.** Approval, rejection, a wrong fingerprint, confirmation and
  removal of an unconfirmed sensor are audited.

## Related

- [Pairing and enrollment](../../sensors/pairing.md)
- [Run the sensor](../../sensors/run-the-sensor.md)
- [Shared sensors](../../sensors/shared-sensors.md)
- [Sensor identity and heartbeat](identity-heartbeat.md)
