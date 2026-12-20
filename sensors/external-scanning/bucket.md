---
title: Storage bucket
parent: External scanning
grand_parent: Sensors
nav_order: 1
description: Bring edge sensor results in through an S3-compatible bucket you own. No port opens anywhere.
---

# Storage bucket (recommended)
{: .no_toc }

{: .note }
> Edge mode needs sensor v0.43.0 or later and OpenCTEM v0.31.0 or later. See
> [External scanning](index.md).

The edge sensor writes sealed results into a bucket you own and reads the
sealed scope from it. The relay sensor inside your network reads the results
and writes the scope. Both only make outbound HTTPS requests: **no port opens
on the edge host or in your network.** Any storage with the S3 API works.

1. TOC
{:toc}

---

## 1. Make the bucket and two sets of keys

Give each side its own keys and only what it needs; nobody may delete. Replace
`openctem-edge` and `site1` with your bucket and prefix, and the two
principals with yours:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "EdgeWritesItsOwnObjects",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:user/openctem-edge" },
      "Action": "s3:PutObject",
      "Resource": [
        "arn:aws:s3:::openctem-edge/site1/l/*/r/*",
        "arn:aws:s3:::openctem-edge/site1/l/*/h/*",
        "arn:aws:s3:::openctem-edge/site1/l/*/i/*"
      ]
    },
    {
      "Sid": "EdgeReadsScopeOffersAndItsPages",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:user/openctem-edge" },
      "Action": "s3:GetObject",
      "Resource": [
        "arn:aws:s3:::openctem-edge/site1/l/*/s/*",
        "arn:aws:s3:::openctem-edge/site1/p/*",
        "arn:aws:s3:::openctem-edge/site1/l/*/r/*"
      ]
    },
    {
      "Sid": "RelayReadsEdgeObjects",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:user/openctem-relay" },
      "Action": "s3:GetObject",
      "Resource": [
        "arn:aws:s3:::openctem-edge/site1/l/*/r/*",
        "arn:aws:s3:::openctem-edge/site1/l/*/h/*",
        "arn:aws:s3:::openctem-edge/site1/l/*/i/*"
      ]
    },
    {
      "Sid": "RelayWritesScopeAndOffers",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:user/openctem-relay" },
      "Action": "s3:PutObject",
      "Resource": [
        "arn:aws:s3:::openctem-edge/site1/l/*/s/*",
        "arn:aws:s3:::openctem-edge/site1/p/*"
      ]
    },
    {
      "Sid": "RelayListsThePrefix",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:user/openctem-relay" },
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::openctem-edge",
      "Condition": { "StringLike": { "s3:prefix": ["site1/*"] } }
    }
  ]
}
```

A lifecycle rule clears old objects (the platform applies results within
minutes, so 30 days only clears what nobody needs):

```json
{ "Rules": [ { "ID": "openctem-edge-30d", "Status": "Enabled", "Filter": { "Prefix": "site1/" }, "Expiration": { "Days": 30 } } ] }
```

Turn on versioning or object lock where your storage has it, so even a
stolen key cannot overwrite an object unnoticed.

## 2. The relay host

With the kit (keys from your vault: `edge_relay_s3_access_key`,
`edge_relay_s3_secret_key`; bucket settings `edge_relay_s3_endpoint`,
`edge_relay_s3_region`, `edge_relay_s3_bucket`, `edge_relay_s3_prefix`):

```bash
ansible-playbook -i $INV playbooks/72-edge-relay.yml -K --ask-vault-pass -e apply_edge_relay=true
```

By hand: a folder only the sensor's user (999) can read, with the relay's two
key files (one line each, mode 0600) and `mailboxes.json` (0600):

```json
{
  "mailboxes": {
    "edge": {
      "type": "s3",
      "endpoint": "https://s3.example.com",
      "region": "region-1",
      "bucket": "openctem-edge",
      "prefix": "site1",
      "access_key_file": "/etc/openctem/edge/access_key",
      "secret_key_file": "/etc/openctem/edge/secret_key"
    }
  }
}
```

Start (or restart) the relay sensor with these added:

```bash
-e SENSOR_EDGE_MAILBOXES=/etc/openctem/edge/mailboxes.json -v /etc/openctem/edge:/etc/openctem/edge:ro
```

The relay refuses to start when the file or a key file can be read by others.

## 3. Create the link

Create the link with mailbox name `edge` ([Create the link](index.md#create-the-link)) and copy
the `install_command` and `pairing_code` it returns.

## 4. The edge host

With the kit (the edge's own keys in your vault: `edge_sensor_s3_access_key`,
`edge_sensor_s3_secret_key`; the same bucket settings as `edge_sensor_s3_*`):

```bash
ansible-playbook -i $INV playbooks/70-edge-sensor.yml -K --ask-vault-pass -e apply_edge_sensor=true -e edge_pair_code=XXXX-XXXX-XXXX-XXXX
```

The play verifies the signed images, sets the host firewall to SSH from your
administrators only, pairs, prints the check, and starts the edge.

By hand: write the sensor's seccomp profile, and the edge's bucket settings
in `/etc/openctem-edge` (folder 0700 and files 0600, owner 999; the same JSON
as the relay's, with the edge's key files):

<!-- docs-check: hand-written sensor command: edge sensor daemon, not rendered by the console's Add sensor -->
```bash
docker run --rm ghcr.io/openctemio/sensor:<version> seccomp-profile > /etc/openctem-edge/sensor-seccomp.json
docker run -d --name openctem-edge --restart unless-stopped --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges --security-opt seccomp=/etc/openctem-edge/sensor-seccomp.json -v openctem-edge:/var/lib/openctem -v /etc/openctem-edge:/etc/openctem-edge:ro -e SENSOR_EDGE_MAILBOX=/etc/openctem-edge/mailbox.json -e SENSOR_EDGE_PAIR_CODE=XXXX-XXXX-XXXX-XXXX ghcr.io/openctemio/sensor:<version> edge run
```

`docker logs openctem-edge` shows the check. Pin `<version>`; never run
`latest` in production. Block every inbound port on the edge host except SSH
from your administrators.

## 5. Compare and approve

Compare the 12-digit check printed on the edge host with the link's `check`.
Only when they match, approve the link ([Create the link](index.md#create-the-link)).

## Troubleshooting

| What you see | What to do |
|---|---|
| The relay logs `HTTP 403` from the bucket | The relay's keys lack an action of the policy above. A missing object also answers 403 without the list permission, which is fine. |
| `no pairing offer for this code in the mailbox yet` | The edge and the relay use different buckets or prefixes, or the relay sensor was not restarted with its mailbox file. |
| `must not be readable by others (chmod 600)` | A key file or the mailbox file is too open: `chmod 600` it and keep its folder 0700. |

More: [External scanning troubleshooting](index.md#troubleshooting).
