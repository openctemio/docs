---
title: Private tunnel (WireGuard)
parent: External scanning
grand_parent: Sensors
nav_order: 2
description: Bring edge sensor results in through a small outbox on the edge host, reachable only inside a WireGuard tunnel your network dials.
---

# Private tunnel with WireGuard (no bucket)
{: .no_toc }

{: .note }
> Edge mode needs sensor v0.43.0 or later and OpenCTEM v0.31.0 or later. See
> [External scanning](index.md).

Use this when you have no bucket. A second, separate container on the edge
host, the **outbox**, serves the edge's sealed results and accepts sealed
scope documents. It runs no scanning tool, holds no key of the link, and
listens only on the tunnel address (`10.77.0.1:8443` by default). The edge
host opens only the WireGuard UDP port (51820), which answers nothing to a
packet without a valid key. The relay host brings the tunnel up from inside
your network; **nothing opens in your network.**

1. TOC
{:toc}

---

## With the kit (three runs, one value copied each way)

Each side makes its own keys and prints only public values, like an SSH host
key you confirm once. `$INV` is your inventory.

1. **Relay host**: makes the relay's WireGuard key and outbox key, prints
   the WireGuard public key and the outbox key's pin (`sha256:...`):

   ```bash
   ansible-playbook -i $INV playbooks/72-edge-relay.yml -K -e apply_edge_relay=true -e edge_relay_mode=wireguard
   ```

2. **Edge host**, with those two values: installs the edge and the outbox
   from signed images, brings up the tunnel interface, sets the firewall
   (SSH from your administrators, UDP 51820, the outbox only from the relay's
   tunnel address), prints the edge's WireGuard public key and the outbox
   certificate:

   ```bash
   ansible-playbook -i $INV playbooks/70-edge-sensor.yml -K -e apply_edge_sensor=true -e edge_sensor_mode=wireguard \
     -e edge_sensor_wg_relay_public_key=<relay key> -e '{"edge_sensor_outbox_client_pins": ["sha256:<pin>"]}'
   ```

3. **Relay host** again, with the edge's values: brings the tunnel up (it
   dials out, with a keepalive) and writes the relay sensor's mailbox file:

   ```bash
   ansible-playbook -i $INV playbooks/72-edge-relay.yml -K -e apply_edge_relay=true -e edge_relay_mode=wireguard \
     -e edge_relay_wg_edge_public_key=<edge key> -e edge_relay_wg_endpoint=198.51.100.20:51820 \
     -e edge_relay_outbox_server_cert=<certificate>
   ```

   Restart the relay sensor with
   `-e SENSOR_EDGE_MAILBOXES=/etc/openctem/edge/mailboxes.json -v /etc/openctem/edge:/etc/openctem/edge:ro`
   (or set `edge_relay_sensor_container` and `edge_relay_restart_sensor: true`).

4. **Console**: Settings > Integrations > External scanning > **Add an edge
   sensor**, mailbox **Private tunnel**, mailbox name `edge`. Copy the code.
5. **Edge host** once more with `-e edge_pair_code=XXXX-XXXX-XXXX-XXXX`. It
   pairs, prints the 12-digit check, and starts the edge.
6. Compare the check with the console's and choose **The check matches.
   Approve**.

Keep the copied values in each host's inventory variables so later runs need
no `-e`.

## By hand

Bring up WireGuard yourself (the edge host listens on UDP 51820 with address
`10.77.0.1`; the relay host dials it with address `10.77.0.2`, `AllowedIPs`
of the other side's address only). Then, on the **edge host**:

<!-- docs-check: hand-written sensor command: one-shot outbox init on the edge host -->
```bash
install -d -o 999 -g 999 -m 0700 /srv/openctem-edge/outbox /srv/openctem-edge/inbox /srv/openctem-outbox
docker run --rm --read-only --cap-drop ALL --security-opt no-new-privileges -v /srv/openctem-outbox:/etc/openctem-outbox ghcr.io/openctemio/sensor:<version>-outbox init --tls-key-file /etc/openctem-outbox/tls.key
```

`init` prints the certificate the relay pins. On the **relay host**, make the
relay's outbox key (it prints the pin):

<!-- docs-check: hand-written sensor command: one-shot relay key command on the relay's volume -->
```bash
docker run --rm -v openctem-sensor-data:/var/lib/openctem ghcr.io/openctemio/sensor:<version> edge relay-key
```

Back on the **edge host**, start the outbox with that pin, then the edge
(the console's code in the edge command):

<!-- docs-check: hand-written sensor command: edge outbox daemon, not rendered by the console's Add sensor -->
```bash
docker run -d --name openctem-outbox --restart unless-stopped --network host --read-only --cap-drop ALL --security-opt no-new-privileges -v /srv/openctem-outbox:/etc/openctem-outbox:ro -v /srv/openctem-edge/outbox:/srv/outbox:ro -v /srv/openctem-edge/inbox:/srv/inbox ghcr.io/openctemio/sensor:<version>-outbox --outbox-dir /srv/outbox --inbox-dir /srv/inbox --tls-key-file /etc/openctem-outbox/tls.key --client-pin <relay pin>
docker run -d --name openctem-edge --restart unless-stopped --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges --security-opt seccomp=/etc/openctem-edge/sensor-seccomp.json -v openctem-edge:/var/lib/openctem -v /srv/openctem-edge/outbox:/srv/outbox -v /srv/openctem-edge/inbox:/srv/inbox:ro -e SENSOR_EDGE_MAILBOX=outbox:/srv/outbox -e SENSOR_EDGE_INBOX=/srv/inbox -e SENSOR_EDGE_PAIR_CODE=XXXX-XXXX-XXXX-XXXX ghcr.io/openctemio/sensor:<version> edge run
```

(`sensor-seccomp.json` comes from `docker run --rm ghcr.io/openctemio/sensor:<version> seccomp-profile`.)
The relay's mailbox file (0600) names the outbox by its tunnel address:

```json
{
  "mailboxes": {
    "edge": {
      "type": "outbox",
      "url": "https://10.77.0.1:8443",
      "key_file": "/var/lib/openctem/state/edge-outbox.key",
      "server_cert": "<certificate printed by init>"
    }
  }
}
```

Both sides are pinned: the outbox refuses any client whose key it was not
given during the TLS handshake, and the relay accepts only the certificate it
was given. No public certificate authority is involved, so the edge host's
name appears in no public certificate log.

## Troubleshooting

| What you see | What to do |
|---|---|
| The outbox exits with `reachable from outside a private network` | Its listen address is all interfaces or public. Keep the default tunnel address, or use [Public address](public-address.md). |
| The outbox exits with `holds a key file` | A `*.key` file is in the outbox or inbox folder. Keys belong only in the edge's state volume and the outbox's own key folder. |
| The relay cannot connect to `10.77.0.1:8443` | The tunnel is down: `wg show` on both hosts should show a recent handshake. Check the edge's public address and UDP 51820 in the relay's config, and that both public keys were copied the right way round. |
| The relay's TLS handshake fails | The certificate in the relay's mailbox file is not the one `init` printed, or the outbox was started without the relay's pin. |
| The kit says `Waiting for the relay` or `Waiting for the edge` | Run the other host's play with the values printed, as in the steps above. |

More: [External scanning troubleshooting](index.md#troubleshooting).
