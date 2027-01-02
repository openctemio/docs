---
title: External scanning
parent: Sensors
nav_order: 7.8
has_children: true
description: Run attack-surface scanning on a host outside your network and bring the results in, with nothing internal leaving.
---

# Run attack-surface scanning outside your network and bring the results in
{: .no_toc }

{: .note }
> Edge mode needs sensor v0.43.0 or later (on the edge host and on the relay
> sensor) and OpenCTEM v0.31.0 or later. The kit's edge plays refuse to run
> with an older sensor. The sensor bundled with OpenCTEM v0.32.0 and later is
> new enough.
> The relay sensor needs v0.47.1 or later: an older one does not report the
> `edge_sync` tool, so the platform does not accept it as the relay.
> The web console has no page for external scanning yet: you create and
> approve the link through the API ([Create the link](#create-the-link)).

An **edge sensor** runs on a host outside your network, for example a small
cloud server. It checks your internet-facing names and addresses the way
anyone on the internet can see them, and its results come back into the
platform inside your network. Nothing internal goes to that host, and the
platform still never connects out.

1. TOC
{:toc}

---

## How it works

```mermaid
flowchart LR
    subgraph inet["Internet"]
        E["Edge sensor<br/>(keys stay here)"]
        M[("Mailbox:<br/>bucket, outbox<br/>or folder")]
        T["Your public<br/>names and addresses"]
    end
    subgraph net["Your network"]
        R["Relay sensor<br/>(no key of the link)"]
        P["Platform<br/>(through its gateway)"]
    end
    E -->|"checks inside the scope"| T
    E -->|"sealed results"| M
    M -->|"sealed scope"| E
    R -->|"dials out, fetches results,<br/>puts the scope"| M
    R -->|"sealed bytes, in jobs<br/>the platform signed"| P
```

- The **platform** decides the scope it sends: your public names and ranges,
  the names you allow active checks on, and the pace. Internal names and
  private ranges are left out before anything is sealed.
- The **edge sensor** works only inside that scope. It signs each batch of
  results with its own key and encrypts it to the platform.
- The **mailbox** carries the sealed objects. It sees only ciphertext: it can
  delay or lose objects, but it cannot read, change, replay or reorder them
  without the platform noticing.
- The **relay sensor** is an ordinary sensor of your organization inside your
  network. It moves the sealed objects between the mailbox and the platform,
  and holds no key that opens them. It dials out; nothing dials in.

## Pick a mailbox

| Mailbox | Use when | Open on the edge host | Page |
|---|---|---|---|
| Storage bucket (recommended) | you have object storage with the S3 API | nothing | [Storage bucket](bucket.md) |
| Private tunnel with WireGuard | there is no bucket | the WireGuard UDP port only | [Private tunnel](wireguard.md) |
| Public address | no bucket and no WireGuard | **TCP 443, to the addresses you list** | [Public address](public-address.md) |
| Folder | an air-gapped site | nothing | [Folder](folder.md) |

Nothing is opened on any host inside your network in any mode.

## What you need

- A host on the internet for the edge sensor: Linux 5.13 or later with
  Docker, a public address, and SSH from your administrators only.
- A sensor of your organization inside your network to act as the relay
  ([Run the sensor](../run-the-sensor.md)). It needs outbound access to the
  mailbox (the bucket, or the edge host over the tunnel or port 443).
- For the kit commands, the
  [openctem-ansible](https://github.com/openctemio/openctem-ansible) kit
  (`playbooks/70-edge-sensor.yml` on the edge host,
  `playbooks/72-edge-relay.yml` on the relay host; its
  `docs/EDGE-SENSOR.md` has every variable).

## Create the link

The web console has no page for this yet. A member with the
`integrations:manage` permission creates and approves the link through the
API, from a signed-in session: API keys are refused, and the platform asks you
to confirm your identity again when your organization requires it.

1. Create the link:

   ```http
   POST /api/v1/integrations/edge-links
   {"name": "public-edge", "mailbox": "edge", "relay_sensor_id": "<relay sensor id>", "transport": "bucket"}
   ```

   - `mailbox` is the mailbox name in the relay sensor's mailbox file (`edge`
     by default).
   - `relay_sensor_id` is a sensor of your organization that can carry the
     results. `GET /api/v1/integrations/edge-links/relays` lists your sensors:
     `usable` says whether each can, and `missing` what it lacks (`not_active`,
     `no_grant`: its access does not allow `collector:edge_sync`, `no_tool`: it
     does not report the `edge_sync` tool).
   - `transport` is `bucket` (the default), `tunnel`, `public` or `folder`.
     `public` also needs `allowed_addresses`: the 1 to 16 addresses or ranges
     the relay connects from.

   The answer holds `pairing_code`, `install_command` (it starts the edge) and
   `commands`: every step for this mailbox, each with its `host` (the relay's or
   the edge's), a `title` and the `text` to run or add to a file. They are shown
   once; the code works once and expires at `expires_at` (30 minutes).
2. Run the commands on the two hosts, or use the kit (see the page of your
   mailbox). The edge host prints a **12-digit check**
   (`docker logs openctem-edge`).
3. Wait until `GET /api/v1/integrations/edge-links/{id}` shows the `status`
   `awaiting_approval`. The API does not return the check: read it on the edge
   host itself.
4. Within 24 hours, approve with the digits the edge host printed:

   ```http
   POST /api/v1/integrations/edge-links/{id}/approve
   {"check": "<the 12 digits>"}
   ```

   When they match, the first scope document goes out and the edge starts.
   A wrong check is refused (`400 EDGE_CHECK_MISMATCH`), counted and audited.
   The fifth wrong one ends the pairing and deletes its keys
   (`409 EDGE_PAIRING_ENDED`): create the link again.

{: .note }
> **Changed in v0.38.7:** the link no longer has a `check` field. A script that
> read it and sent it back to `approve` stops working: take the digits from the
> edge host's log.

`GET /api/v1/integrations/edge-links` lists your links with their `status`
(`pairing`, `awaiting_approval`, `active`, `revoking`, `revoked` or
`failed`), when results last arrived (`last_pull_at`), how far behind the edge
is (`behind`) and the last error. A pairing nobody approves ends as `failed`
and its keys are wiped.

`POST /api/v1/integrations/edge-links/{id}/revoke` stops the edge at once:
the platform stops using the link and drops its keys, and the edge deletes its
keys and state when it reads that.

## Security

**What leaves your network.** Only the scope document: public root names,
public ranges, exclusions, the names you allow active checks on, and the
pace. No internal name, no private range, no finding, no identifier of yours.
The link's `scope.left_out` lists what was left out. The edge refuses a scope document that
holds an internal entry.

**What the edge sends.** Sealed results to the mailbox, and the requests its
tools make inside the scope. No telemetry and no error reports.

**If the edge host is compromised,** an attacker learns what it already had:
your public scope and the results about it, which anyone on the internet
could gather. They cannot read anything from your network, reach the
platform or widen the scope, and the platform refuses results that the paired
edge key did not sign.

**Evidence, never authority.** Edge results enter like any other source,
labelled with the edge sensor. They never widen your scope (a new name the
edge sees does not join it), never authorize a scan, never confirm that
an asset is yours on their own, never override a person's decision, and
never close another source's finding. "No longer seen" by the edge marks its
own record stale; it never means fixed.

**If the mailbox is compromised** (a stolen bucket key, the outbox host), it
holds ciphertext only. It can delay or drop objects; the platform notices a
gap and the link's `behind` shows the delay.

**Pairing.** Each side makes its own keys. There is no shared secret and no
bearer token. The 12-digit check you type from the edge host protects against
someone answering the code in place of your edge.

## Troubleshooting

| What you see | What to do |
|---|---|
| The edge prints `no pairing offer for this code in the mailbox yet` | The relay sensor puts the offer in the mailbox within a few minutes of creating the link. Check that the relay sensor runs with its mailbox file and the same mailbox name, bucket and prefix as the edge. If 30 minutes passed, create the link again for a new code. |
| The edge waits with `waiting for the first scope document` | Approve the link with the check the edge printed ([Create the link](#create-the-link)). |
| `EDGE_CHECK_MISMATCH` although you typed the digits of the edge host | Another host may have answered the code. Revoke the pending link, and check who else could have run the code. |
| `EDGE_RELAY_UNUSABLE` | The sensor cannot be the relay: `GET /api/v1/integrations/edge-links/relays` says what it lacks. |
| The link stays `pairing` for long | The edge has not written its first answer: see its log (`docker logs openctem-edge`) and the relay sensor's log. |
| The link's `behind` grows | Results are late: the mailbox, the tunnel or the edge host is down, or the relay sensor is offline. |
| The link's `last_error` says the signature is not valid | Something in the mailbox was not signed by the paired edge. Revoke the link, check the edge host, and pair again. |
| The edge log says `a tool sandbox control is missing on this host` | Run the edge with the sensor's seccomp profile on Linux 5.13 or later; until then only passive discovery runs. |
| The edge log says `an edge checks public addresses only` | Unset `SENSOR_ALLOW_PRIVATE_TARGETS` on the edge host. |
| `this edge is already paired` | Revoke its link first; the edge then deletes its state, and a new code pairs it again. |

Mailbox-specific problems are on each mailbox's page.
