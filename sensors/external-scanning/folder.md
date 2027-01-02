---
title: Folder (air-gapped)
parent: External scanning
grand_parent: Sensors
nav_order: 4
description: Carry edge sensor results into an air-gapped site on a disk.
---

# Folder for air-gapped sites
{: .no_toc }

{: .note }
> Edge mode needs sensor v0.43.0 or later and OpenCTEM v0.31.0 or later. See
> [External scanning](index.md).

For a site with no network path at all: the edge sensor writes its sealed
results into a folder, a person carries the folder to the relay host inside
the site, and carries it back with the scope. The objects are signed and
encrypted, so the disk holds ciphertext only. No port opens anywhere.

1. TOC
{:toc}

---

## With the kit

On the **edge host** set `edge_sensor_mode: dir`; the folder is
`/srv/openctem-edge/dir`. On the **relay host** set `edge_relay_mode: dir`
and `edge_relay_dir_path` to the folder as the relay sensor sees it, and
mount that folder into the relay sensor.

```bash
ansible-playbook -i $INV playbooks/72-edge-relay.yml -K -e apply_edge_relay=true -e edge_relay_mode=dir -e edge_relay_dir_path=/srv/openctem-edge-carry
ansible-playbook -i $INV playbooks/70-edge-sensor.yml -K -e apply_edge_sensor=true -e edge_sensor_mode=dir -e edge_pair_code=XXXX-XXXX-XXXX-XXXX
```

## By hand

Edge host:

<!-- docs-check: hand-written sensor command: edge sensor daemon, not rendered by the console's Add sensor -->
```bash
docker run -d --name openctem-edge --restart unless-stopped --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges --security-opt seccomp=/etc/openctem-edge/sensor-seccomp.json -v openctem-edge:/var/lib/openctem -v /srv/openctem-edge/dir:/srv/mailbox -e SENSOR_EDGE_MAILBOX=dir:/srv/mailbox -e SENSOR_EDGE_PAIR_CODE=XXXX-XXXX-XXXX-XXXX ghcr.io/openctemio/sensor:<version> edge run
```

Relay host: a mailbox file (0600) with `"type": "dir"` and the folder's path,
and the relay sensor started with
`-e SENSOR_EDGE_MAILBOXES=/etc/openctem/edge/mailboxes.json -v /etc/openctem/edge:/etc/openctem/edge:ro`
and the folder mounted:

```json
{ "mailboxes": { "edge": { "type": "dir", "path": "/srv/openctem-edge-carry" } } }
```

## Pairing across the gap

Pairing needs one round trip: create the link
with transport `folder` ([Create the link](index.md#create-the-link)), carry the folder with the relay's offer to the edge host, run
the command and note the 12-digit check it prints, then carry the folder back.
When the link shows `awaiting_approval`, approve it with that check. The code expires 30 minutes after you
create the link, so the edge must read the offer within that time: plan the
first crossing for it. If it takes longer, create the link again for a new
code and carry the folder with the new offer.

The edge deletes the results the platform confirmed it applied, so the
folder does not grow without end.

More: [External scanning troubleshooting](index.md#troubleshooting).
