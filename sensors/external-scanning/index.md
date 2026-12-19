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
> sensor) and OpenCTEM v0.31.0 or later. An older console has no **External
> scanning** card, and the kit's edge plays refuse to run with an older
> sensor. The sensor that OpenCTEM v0.31.0 to v0.31.2 install with themselves is
> v0.42.1, so on those releases set `SENSOR_VERSION` to v0.43.0 or later on the
> relay sensor
> ([Run a newer sensor than the platform pins](../operate.md#the-bundled-sensor-of-the-compose-install)).
> From v0.32.0 the bundled sensor is v0.43.0, and from v0.33.3 it is v0.43.1.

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
        P["Platform"]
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

## In the console

1. Go to **Settings > Integrations > External scanning** and choose
   **Add an edge sensor**.
2. Pick how the results travel (the mailbox), the relay sensor, and the
   mailbox name (the same name as in the relay sensor's mailbox file, `edge`
   by default).
3. Copy the command the console shows and run it on the edge host (the
   pages of each mailbox have the kit command and the one-line
   `docker run`). The code in it works once and expires after 30 minutes.
4. The edge host prints a **12-digit check**. The console shows a check for
   the edge that answered. Compare the two digit by digit.
5. Only when they match, choose **The check matches. Approve** and confirm
   your identity again. The first scope document goes out and the edge
   starts.

The card then shows the edge's status (Connected, Waiting for the edge,
Behind by some hours, or Stopped with the reason), when results last
arrived, what was left out of the scope sent to the edge, and names the edge
saw outside your scope for you to review. **Disconnect this edge** stops it
at once: the platform stops using the link and drops its keys, and the edge
deletes its keys and state when it reads that.

## Security

**What leaves your network.** Only the scope document: public root names,
public ranges, exclusions, the names you allow active checks on, and the
pace. No internal name, no private range, no finding, no identifier of yours.
The console lists what it left out. The edge refuses a scope document that
holds an internal entry.

**What the edge sends.** Sealed results to the mailbox, and the requests its
tools make inside the scope. No telemetry and no error reports.

**If the edge host is compromised,** an attacker learns what it already had:
your public scope and the results about it, which anyone on the internet
could gather. They cannot read anything from your network, reach the
platform or widen the scope, and the platform refuses results that the paired
edge key did not sign.

**Evidence, never authority.** Edge results enter like any other source,
labelled with the edge sensor. They never widen your scope (a new name
becomes a suggestion you review), never authorize a scan, never confirm that
an asset is yours on their own, never override a person's decision, and
never close another source's finding. "No longer seen" by the edge marks its
own record stale; it never means fixed.

**If the mailbox is compromised** (a stolen bucket key, the outbox host), it
holds ciphertext only. It can delay or drop objects; the platform notices a
gap and the card shows the delay.

**Pairing.** Each side makes its own keys. There is no shared secret and no
bearer token. The 12-digit check you compare protects against someone
answering the code in place of your edge.

## Troubleshooting

| What you see | What to do |
|---|---|
| The edge prints `no pairing offer for this code in the mailbox yet` | The relay sensor puts the offer in the mailbox within a few minutes of adding the edge. Check that the relay sensor runs with its mailbox file and the same mailbox name, bucket and prefix as the edge. If 30 minutes passed, add the edge again for a new code. |
| The edge waits with `waiting for the first scope document` | Approve it in the console after comparing the check. |
| The two checks differ | Do not approve. Disconnect the pending edge, and check who else could have run the code. |
| The card shows **Waiting for the edge** for long | The edge has not written its first answer: see its log (`docker logs openctem-edge`) and the relay sensor's log. |
| The card shows **Behind** | Results are late: the mailbox, the tunnel or the edge host is down, or the relay sensor is offline. |
| The card shows **Stopped: signature not valid** | Something in the mailbox was not signed by the paired edge. Disconnect the edge, check the edge host, and pair again. |
| The edge log says `a tool sandbox control is missing on this host` | Run the edge with the sensor's seccomp profile on Linux 5.13 or later; until then only passive discovery runs. |
| The edge log says `an edge checks public addresses only` | Unset `SENSOR_ALLOW_PRIVATE_TARGETS` on the edge host. |
| `this edge is already paired` | Disconnect it in the console first; the edge then deletes its state, and a new code pairs it again. |

Mailbox-specific problems are on each mailbox's page.
