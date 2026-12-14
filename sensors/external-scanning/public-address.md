---
title: Public address
parent: External scanning
grand_parent: Sensors
nav_order: 3
description: Bring edge sensor results in through the outbox on TCP 443 of the edge host, open only to the addresses you list.
---

# Public address (opens a port)
{: .no_toc }

{: .note }
> Edge mode needs sensor v0.43.0 or later and OpenCTEM v0.31.0 or later. See
> [External scanning](index.md).

{: .warning }
> **This opens port 443 on the edge host.** Use it only when there is no
> bucket and WireGuard is not possible. Only the relay's pinned key can
> connect, every request is signed, and only the addresses you list get past
> the firewall and the outbox; still, the port is visible to those addresses.

The outbox (a separate container with no scanning tool and no key of the
link) answers on TCP 443 of the edge host. Unknown clients are refused
during the TLS handshake. The certificate is self-signed and pinned by the
relay, so the edge host's name appears in no public certificate log. Nothing
opens in your network: the relay sensor connects out.

1. TOC
{:toc}

---

## With the kit

Set `edge_outbox_allow_from` to the public address range your relay host
connects from (the play refuses to open the port without it, and refuses
`0.0.0.0/0`). `$INV` is your inventory.

1. **Relay host**: makes the relay's outbox key and prints its pin:

   ```bash
   ansible-playbook -i $INV playbooks/72-edge-relay.yml -K -e apply_edge_relay=true -e edge_relay_mode=public
   ```

2. **Edge host**: installs the edge and the outbox from signed images, sets
   the firewall (SSH from your administrators; TCP 443 from the listed
   addresses only, to the outbox), prints the warning and the outbox
   certificate:

   ```bash
   ansible-playbook -i $INV playbooks/70-edge-sensor.yml -K -e apply_edge_sensor=true -e edge_sensor_mode=public \
     -e '{"edge_outbox_allow_from": ["203.0.113.0/28"], "edge_sensor_outbox_client_pins": ["sha256:<pin>"]}'
   ```

3. **Relay host** again with the edge's address and certificate; then restart
   the relay sensor with its mailbox file (as on [Storage bucket](bucket.md#2-the-relay-host)):

   ```bash
   ansible-playbook -i $INV playbooks/72-edge-relay.yml -K -e apply_edge_relay=true -e edge_relay_mode=public \
     -e edge_relay_outbox_host=198.51.100.20 -e edge_relay_outbox_server_cert=<certificate>
   ```

4. **Console**: Settings > Integrations > External scanning > **Add an edge
   sensor**, mailbox **Public address**, mailbox name `edge`. The console
   shows the same warning. Copy the code.
5. **Edge host** once more with `-e edge_pair_code=XXXX-XXXX-XXXX-XXXX`;
   compare the 12-digit check; choose **The check matches. Approve**.

## By hand

The steps are those of [the private tunnel](wireguard.md#by-hand) without
WireGuard. Start the outbox on all interfaces with `--public` and your relay's
range (it prints the warning again when it starts):

<!-- docs-check: hand-written sensor command: edge outbox daemon, not rendered by the console's Add sensor -->
```bash
docker run -d --name openctem-outbox --restart unless-stopped -p 443:8443 --read-only --cap-drop ALL --security-opt no-new-privileges -v /srv/openctem-outbox:/etc/openctem-outbox:ro -v /srv/openctem-edge/outbox:/srv/outbox:ro -v /srv/openctem-edge/inbox:/srv/inbox ghcr.io/openctemio/sensor:<version>-outbox --listen 0.0.0.0:8443 --public --allow-from 203.0.113.0/28 --outbox-dir /srv/outbox --inbox-dir /srv/inbox --tls-key-file /etc/openctem-outbox/tls.key --client-pin <relay pin>
```

Allow the same range in the edge host's firewall and nothing else but SSH
from your administrators. The relay's mailbox file names
`https://<edge host address>` as the `url`.

## Troubleshooting

| What you see | What to do |
|---|---|
| The relay cannot connect | Its public address is not inside the allowed range (both the firewall and the outbox check it), or the edge host's provider blocks TCP 443. |
| The outbox exits with `reachable from outside a private network` | `--public` and at least one `--allow-from` are needed for an all-interfaces address. |
| The kit refuses with `needs edge_outbox_allow_from` | List your relay's public range; the whole internet is refused. |

More: [External scanning troubleshooting](index.md#troubleshooting).
