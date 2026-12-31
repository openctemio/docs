---
title: Feed relay, step by step
parent: Operations
nav_order: 4.45
description: Find your situation and follow one recipe - a relay sensor on another machine or on the platform server, behind a proxy, with a private certificate, on Kubernetes, two relays, a used token, and going back to direct.
---

# Feed relay, step by step
{: .no_toc }

A **relay sensor** downloads the signed vulnerability feed and hands it to a platform that has no
internet access. Find your situation, follow that one recipe, and stop when it says the data has
arrived.

{: .warning }
**A relay needs v0.38.6 or later.** In v0.38.3 and v0.38.4 the platform does not recognise that a sensor can
relay: [upgrade](upgrade.md#from-v0384-to-v0386) first. A relay sensor that is already enrolled then works from its next
heartbeat. If its token expired more than 24 hours before that, tick it under **Feed delivery** and save.

{: .note }
**Docker Compose, v0.38.6 only:** `./openctem relay-command` ends with "Address already in use" while OpenCTEM is running.
Use [this command](#compose-relay-command) in its place in every recipe below.

| Your situation | Recipe |
|---|---|
| The server has no internet. Another machine has it and reaches the server. Installed with the **installer kit** | [1. Another machine, installer kit](#another-machine-kit) |
| The same, installed with **Docker Compose** | [2. Another machine, Docker Compose](#another-machine-compose) |
| The server's machine has internet, but the platform itself must make no feed request | [3. On the platform server](#same-server) |
| Installed with **Helm** on Kubernetes | [4. Kubernetes](#kubernetes) |
| The other machine reaches the internet only **through a proxy** | [5. Relay behind a proxy](#proxy) |
| OpenCTEM uses a **private or self-signed certificate** | [6. Private certificate](#private-certificate) |
| A platform sensor **already runs** | [7. Use a sensor you have](#existing-sensor) |
| You want a **second relay** in case one stops | [8. Two relays](#two-relays) |
| The **token** expired or was already used | [9. New token](#new-token) |
| You want to **replace or remove** a relay, or go back to **Direct** | [10. Replace, remove, go back](#replace-remove) |
| **No machine** reaches both the internet and the server | A relay does not fit. [Copy the feed into a folder](vulnerability-feed-setup.md#offline-no-network-path) |

You need a **Platform owner** with an authenticator code for the console steps. In the commands,
replace `openctem.example.com` with your own address.

**Relay or Direct: what changes by itself**

| Your installation | When a relay enrolls |
|---|---|
| New, and nobody has saved **Feed delivery** yet | It switches to **Relay** and uses the relay. Nothing to choose. |
| **Direct** is already set | It stays on **Direct**. The relay is ticked for you; you choose **Relay** and **Save**. |
| **Relay** is already set | The relay is used as well, up to three. |

A new Docker Compose install with the bundled sensor starts on Relay with that sensor.
The platform never goes from Relay to Direct by itself.

## 1. Another machine, installer kit
{: #another-machine-kit }

**When it fits:** the server was installed with the installer kit, and another Linux machine with
Docker and compose v2 (the relay host) reaches both the internet and the server.

```mermaid
flowchart LR
  R["Relay host<br/>(your other machine)"]
  R -- "1. downloads<br/>HTTPS 443" --> G["github.com"]
  R -- "2. uploads<br/>HTTPS 443" --> S["OpenCTEM server<br/>(no internet)"]
```

Every connection starts at the relay host. The server opens nothing, and the relay host needs no
open port.

| Connection | Opened by | To |
|---|---|---|
| Upload to the platform | the relay host | your OpenCTEM address, TCP 443 |
| Feed download | the relay host | `github.com`, `release-assets.githubusercontent.com`, `objects.githubusercontent.com`, TCP 443 |
| Relay image, once | Docker on the relay host | `ghcr.io` and `pkg-containers.githubusercontent.com`, TCP 443 |

1. **On the relay host,** test both sides:

   ```bash
   curl -sSI -m 15 https://openctem.example.com | head -1
   curl -sSIL -m 15 https://github.com/openctemio/vulnfeed-bundles/releases | grep HTTP
   ```

   Each prints an `HTTP` line. If one prints an error, open that connection first. A certificate
   error on the first line: use [the private certificate recipe](#private-certificate).

2. **On the OpenCTEM server,** run:

   ```bash
   sudo openctem-relay-command
   ```

   It prints one block. The block holds a token that works once, for 30 minutes: do not send it in a
   chat. `-name relay-1` names the relay; `-ttl 15m` changes the 30 minutes (5 minutes to 1 hour).

3. **On the relay host,** paste the whole block and press Enter. It writes the folder
   `~/openctem-relay`, downloads the relay image and starts it. You see `Started. Check: ...`.

4. **On the relay host,** check the log. You see these two lines, usually within a minute:

   ```bash
   docker compose -p openctem-relay logs relay-sensor
   # Enrolled: shared sensor "..." of the instance. ...
   #   Feed relay: on, origins https://github.com/...
   ```

5. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

6. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

**Undo.** In **Feed delivery** select **Switch to direct now**. On the relay host run
`cd ~/openctem-relay && docker compose -p openctem-relay down -v`, then delete that folder. In
**Sensors and scanning > Platform sensors** choose **Retire** for the relay.

## 2. Another machine, Docker Compose
{: #another-machine-compose }

**When it fits:** the server runs the Docker Compose install, and another Linux machine with Docker
and compose v2 (the relay host) reaches both the internet and the server.

```mermaid
flowchart LR
  R["Relay host<br/>(your other machine)"]
  R -- "1. downloads<br/>HTTPS 443" --> G["github.com"]
  R -- "2. uploads<br/>HTTPS 443" --> S["OpenCTEM server<br/>(no internet)"]
```

Every connection starts at the relay host. The server opens nothing, and the relay host needs no
open port.

| Connection | Opened by | To |
|---|---|---|
| Upload to the platform | the relay host | your OpenCTEM address, TCP 443 |
| Feed download | the relay host | `github.com`, `release-assets.githubusercontent.com`, `objects.githubusercontent.com`, TCP 443 |
| Relay image, once | Docker on the relay host | `ghcr.io` and `pkg-containers.githubusercontent.com`, TCP 443 |

1. **On the relay host,** test both sides:

   ```bash
   curl -sSI -m 15 https://openctem.example.com | head -1
   curl -sSIL -m 15 https://github.com/openctemio/vulnfeed-bundles/releases | grep HTTP
   ```

   Each prints an `HTTP` line. If one prints an error, open that connection first. With the
   built-in certificate (`OPENCTEM_TLS_MODE=internal`) add `-k` to the first line; the relay checks
   that certificate itself.

2. **On the OpenCTEM server,** in the folder you installed from, run:

   ```bash
   cd {{ site.data.versions.backend_dir }}/deploy && ./openctem relay-command
   ```

   **In v0.38.6** that command ends with "Address already in use" while OpenCTEM is running. Run this in the same folder
   instead. It takes the same options and leaves OpenCTEM running:
   {: #compose-relay-command }

   ```bash
   sed 's|dc run --rm --no-deps -T --entrypoint /app/bootstrap-admin api|dc exec -T api /app/bootstrap-admin|' openctem > openctem.relay && bash openctem.relay relay-command; rm -f openctem.relay
   ```

   It prints one block. The block holds a token that works once, for 30 minutes: do not send it in a
   chat. `--name relay-1` names the relay; `--ttl 15m` changes the 30 minutes (5 minutes to 1 hour).

3. **On the relay host,** paste the whole block and press Enter. It writes the folder
   `~/openctem-relay`, downloads the relay image and starts it. You see `Started. Check: ...`.

   If the server is published on another port than 443, the block still names 443. Add the port to
   `SENSOR_API_URL` in the block before you paste it, for example `https://openctem.example.com:4443`.

4. **On the relay host,** check the log. You see these two lines, usually within a minute:

   ```bash
   docker compose -p openctem-relay logs relay-sensor
   # Enrolled: shared sensor "..." of the instance. ...
   #   Feed relay: on, origins https://github.com/...
   ```

5. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

6. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

**Undo.** In **Feed delivery** select **Switch to direct now**. On the relay host run
`cd ~/openctem-relay && docker compose -p openctem-relay down -v`, then delete that folder. In
**Sensors and scanning > Platform sensors** choose **Retire** for the relay.

## 3. On the platform server
{: #same-server }

**When it fits:** the server's machine reaches GitHub, and you want the feed to come through a small
separate container so that the platform itself makes no feed request.

```mermaid
flowchart LR
  subgraph H["OpenCTEM server"]
    R["Relay container"] -- "2. uploads" --> P["Platform"]
  end
  R -- "1. downloads<br/>HTTPS 443" --> G["github.com"]
```

The relay container opens HTTPS 443 to `github.com`, `release-assets.githubusercontent.com` and
`objects.githubusercontent.com`, and to the platform's own address.

**Installer kit**

1. In the inventory, set:

   ```yaml
   openctem_feed_relay_sensor: true
   ```

2. Run the OpenCTEM stage, then the firewall stage, which lets the relay out on port 443:

   ```bash
   ansible-playbook -i $INV playbooks/50-openctem.yml -K -e apply_openctem=true
   ansible-playbook -i $INV playbooks/35-firewall.yml -K -e apply_firewall=true
   ```

3. On the server, check:

   ```bash
   sudo openctem-verify
   ```

   You see `feed relay sensor relay-sensor enrolled, designated and online`. In the first 15 minutes
   it may still say "not designated and online yet". When the server uses the `loopback` ingress and
   its name resolves to a private address, add that address to `openctem_egress_allow` first.

**Docker Compose**

1. In `{{ site.data.versions.backend_dir }}/deploy/.env`, add the relay file at the end of `COMPOSE_FILE`. Keep what is there:

   ```bash
   COMPOSE_FILE=docker-compose.yml:docker-compose.relay-sensor.yml
   ```

2. Check that `.env` has a value for `SENSOR_RELAY_ENROLLMENT_TOKEN`. If the line is missing or
   empty, delete the empty line and add one:

   ```bash
   echo "SENSOR_RELAY_ENROLLMENT_TOKEN=octe_$(LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 49)" >> .env
   ```

3. Start it and check the log:

   ```bash
   ./install.sh
   docker compose logs relay-sensor
   # Enrolled: shared sensor "relay-sensor" of the instance. ...
   #   Feed relay: on, origins https://github.com/...
   ```

**Then, for both:**

1. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

2. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

**Undo.** In **Feed delivery** select **Switch to direct now**. Installer kit: set the switch back to
`false` and run the two stages again. Docker Compose: run
`docker compose rm -sf relay-sensor relay-sensor-enrollment`, then take the file out of
`COMPOSE_FILE`. The relay's identity stays in its volume, so it can come back without a new token.

## 4. Kubernetes
{: #kubernetes }

**When it fits:** OpenCTEM was installed with the Helm chart, and pods in the cluster may reach
GitHub. The chart runs the relay as its bundled sensor.

If no pod may reach the internet, use [a mirror](vulnerability-feed-setup.md#option-2-set-a-mirror) or
[a folder](vulnerability-feed-setup.md#option-3-provide-a-bundle-directory). The chart has no command
that prints a block for another machine.

The relay pod opens HTTPS 443 to `github.com`, `release-assets.githubusercontent.com` and
`objects.githubusercontent.com`, and to `sensor.apiUrl`. The nodes pull the image from `ghcr.io`.

1. Production only: the chart does not render a sensor without the installation's job-signing root.
   Set `api.signer.keyset.existingSecret` and `sensor.jobSigning.root` as the chart README describes
   under "The bundled sensor pins the signer key".
2. Write `relay.yaml`:

   ```yaml
   sensor:
     enabled: true
     enrollment: instance
     profile: relay
     apiUrl: https://openctem.example.com
     sandbox:
       network: required
     localPolicy:
       enabled: true
       policy: |
         apiVersion: openctem.io/sensor-policy/v1
         targets:
           allow_private: false
         checks:
           allow: [refresh_content]
         allow_custom_templates: false
         allow_interactsh: false
     resources:
       requests: {cpu: 250m, memory: 256Mi}
       limits: {cpu: 500m, memory: 256Mi}
   feedRelay:
     newInstallRelay: true
   ```

   This is the chart's one bundled sensor. If you already run it for scans, do not change it to a
   relay: see [Use a sensor you have](#existing-sensor).
3. If `sensor.apiUrl` resolves to a private address, allow it in
   `sensor.networkPolicy.egress.extra`. The sensor's network policy blocks private ranges otherwise.
4. Apply it with your own values, then check the log:

   ```bash
   helm upgrade openctem openctem/openctem -n openctem -f values.yaml -f relay.yaml
   kubectl -n openctem logs deploy/openctem-openctem-sensor
   # Enrolled: shared sensor "..." of the instance. ...
   #   Feed relay: on, origins https://github.com/...
   ```

5. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

6. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

**Undo.** In **Feed delivery** select **Switch to direct now**, set `sensor.enabled: false`, run the
upgrade again, and choose **Retire** for the relay in **Sensors and scanning > Platform sensors**.
The chart keeps the sensor's volume; delete it when you no longer need that identity.

## 5. Relay behind a proxy
{: #proxy }

**When it fits:** the relay host reaches the internet only through an HTTP proxy. If the OpenCTEM
server itself may use that proxy, you need no relay: see
[Only a proxy leads out](vulnerability-feed-setup.md#only-a-proxy-leads-out).

```mermaid
flowchart TD
  R["Relay host"] -- "1. downloads" --> X["Your proxy"] -- "HTTPS 443" --> G["github.com"]
  R -- "2. uploads<br/>HTTPS 443" --> S["OpenCTEM server<br/>(no internet)"]
```

| Connection | Opened by | To |
|---|---|---|
| Feed download | the relay host | your proxy, on its port |
| | your proxy | `github.com`, `release-assets.githubusercontent.com`, `objects.githubusercontent.com`, TCP 443 |
| Upload to the platform | the relay host | your OpenCTEM address, TCP 443, without the proxy |
| Relay image, once | Docker on the relay host | `ghcr.io` and `pkg-containers.githubusercontent.com`, through the proxy |

1. **On the relay host,** test both sides:

   ```bash
   curl -sSI -m 15 --noproxy '*' https://openctem.example.com | head -1
   curl -sSIL -m 15 -x http://proxy.example.com:3128 https://github.com/openctemio/vulnfeed-bundles/releases | grep HTTP
   ```

   Each prints an `HTTP` line.
2. Docker pulls the image with its own proxy setting. If the host has none yet, set it as Docker
   describes in [Daemon proxy configuration](https://docs.docker.com/engine/daemon/proxy/).
3. **Before you paste the block,** write the proxy for the relay on the relay host:

   ```bash
   mkdir -p ~/openctem-relay
   cat > ~/openctem-relay/compose.override.yml <<'EOF'
   services:
     relay-sensor:
       environment:
         SENSOR_CONTROL_PROXY: direct
         SENSOR_CONTENT_PROXY: http://proxy.example.com:3128
   EOF
   chmod 600 ~/openctem-relay/compose.override.yml
   ```

   `SENSOR_CONTENT_PROXY` is the way to GitHub. `SENSOR_CONTROL_PROXY` is the way to OpenCTEM:
   `direct` means no proxy. If OpenCTEM is also behind the proxy, put the proxy's address there too.
   A proxy with a sign-in is written `http://user:password@proxy.example.com:3128`.
4. **On the OpenCTEM server,** print the block. Its token works once, for 30 minutes:

   ```bash
   sudo openctem-relay-command                              # installer kit
   cd {{ site.data.versions.backend_dir }}/deploy && ./openctem relay-command    # Docker Compose
   ```

5. **On the relay host,** paste the whole block and press Enter. Docker reads your proxy file by itself. It writes the folder
   `~/openctem-relay`, downloads the relay image and starts it. You see `Started. Check: ...`.

6. **On the relay host,** check the log. You see these two lines, usually within a minute:

   ```bash
   docker compose -p openctem-relay logs relay-sensor
   # Enrolled: shared sensor "..." of the instance. ...
   #   Feed relay: on, origins https://github.com/...
   ```

7. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

8. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

   "The relay delivered no file" on the card means that the proxy refuses one of the three hosts.

**Undo.** In **Feed delivery** select **Switch to direct now**. On the relay host run
`cd ~/openctem-relay && docker compose -p openctem-relay down -v`, then delete that folder. In
**Sensors and scanning > Platform sensors** choose **Retire** for the relay.

## 6. Private certificate
{: #private-certificate }

**When it fits:** the relay host reaches OpenCTEM, but the certificate comes from your own authority,
or is self-signed.

**Docker Compose with the built-in certificate** (`OPENCTEM_TLS_MODE=internal`): nothing to add.
`./openctem relay-command` puts the authority's fingerprint in the block, and the relay trusts only
that one. Follow [recipe 2](#another-machine-compose). The relay's log also says
`Trusting the platform's CA ...`.

**The installer kit, or your own certificate files:** give the relay the authority's root certificate.

| Connection | Opened by | To |
|---|---|---|
| Upload to the platform | the relay host | your OpenCTEM address, TCP 443 |
| Feed download | the relay host | `github.com`, `release-assets.githubusercontent.com`, `objects.githubusercontent.com`, TCP 443 |
| Relay image, once | Docker on the relay host | `ghcr.io` and `pkg-containers.githubusercontent.com`, TCP 443 |

1. Copy the **root** certificate (PEM, never a key) to the relay host as `root.crt`. For one
   self-signed certificate, that is the certificate itself. Test it:

   ```bash
   curl -sSI -m 15 --cacert root.crt https://openctem.example.com | head -1
   ```

   It prints an `HTTP` line. A certificate error means that this is not the root.
2. **Before you paste the block,** put it where the relay reads it:

   ```bash
   mkdir -p ~/openctem-relay
   install -m 0644 root.crt ~/openctem-relay/platform-ca.crt
   cat > ~/openctem-relay/compose.override.yml <<'EOF'
   services:
     relay-sensor:
       environment:
         SENSOR_CA_CERT_FILE: /etc/openctem/platform-ca.crt
       volumes:
         - ./platform-ca.crt:/etc/openctem/platform-ca.crt:ro
   EOF
   ```

   Behind a proxy as well: put the two proxy lines of [recipe 5](#proxy) under `environment` too.
3. **On the OpenCTEM server,** print the block. Its token works once, for 30 minutes:

   ```bash
   sudo openctem-relay-command                              # installer kit
   cd {{ site.data.versions.backend_dir }}/deploy && ./openctem relay-command    # Docker Compose
   ```

4. **On the relay host,** paste the whole block and press Enter. Docker reads your file by itself. It writes the folder
   `~/openctem-relay`, downloads the relay image and starts it. You see `Started. Check: ...`.

5. **On the relay host,** check the log. You see these two lines, usually within a minute:

   ```bash
   docker compose -p openctem-relay logs relay-sensor
   # Enrolled: shared sensor "..." of the instance. ...
   #   Feed relay: on, origins https://github.com/...
   ```

   "The platform's TLS certificate is signed by an authority this host does not trust" means that
   the file is missing or is not the root. Correct it, then run
   `cd ~/openctem-relay && docker compose -p openctem-relay up -d --force-recreate`. The token is
   not used up by this error.

6. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

7. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

**Undo.** In **Feed delivery** select **Switch to direct now**. On the relay host run
`cd ~/openctem-relay && docker compose -p openctem-relay down -v`, then delete that folder. In
**Sensors and scanning > Platform sensors** choose **Retire** for the relay.

## 7. Use a sensor you have
{: #existing-sensor }

**When it fits:** a **platform sensor** (also called a shared sensor) already runs on a machine that
reaches GitHub, for example the bundled sensor of the Docker Compose install.

- **A platform sensor can relay** next to its other work. There is nothing to install.
- **An organization's sensor never relays,** whatever you set. Add a relay with
  [recipe 1](#another-machine-kit) or [recipe 2](#another-machine-compose); it can run on the same machine.

1. Allow the sensor's machine to open HTTPS 443 to `github.com`,
   `release-assets.githubusercontent.com` and `objects.githubusercontent.com`.
2. In the platform console, open **Sensors and scanning > Threat intelligence > Feed delivery** and choose **Relay: platform sensors bring the feeds**.
3. Look for the sensor in the list:

   | What you see | What to do |
   |---|---|
   | It is under **Relay sensors (one to three)** | Tick it. |
   | "not active. Enable it on the Sensors page." | **Resume** it in **Sensors and scanning > Platform sensors**. A retired sensor cannot come back. |
   | "its release is too old. Upgrade it to ... or later." | Update the sensor. |
   | "it has no pinned job-signing key. ..." | Set `SENSOR_JOB_SIGNING_ROOT` or `SENSOR_JOB_SIGNING_KEYS` on its host, or add a relay with recipe 1 or 2: the printed block carries the key. |
   | "the feed relay is turned off on its host (SENSOR_FEED_RELAY=0). ..." | Remove that setting and restart the sensor. |
   | It is not in the list at all | It is an organization's sensor. |

4. Select **Save**, confirm **Receive feeds through the relay?** and enter your authenticator code.
   You see "Feeds now come through the relay sensors."
5. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

**Undo.** Select **Switch to direct now**. The sensor keeps its other work. To stop it from relaying
for good, set `SENSOR_FEED_RELAY=0` on its host.

## 8. Two relays
{: #two-relays }

**When it fits:** the feed must keep arriving when one relay host is down. Two are enough; the
platform uses up to three.

```mermaid
flowchart LR
  G["github.com"]
  A["Relay host 1"] --> G
  B["Relay host 2"] --> G
  A --> S["OpenCTEM server"]
  B --> S
```

Each relay host needs the same connections as in [recipe 1](#another-machine-kit).

1. Set up the first relay with the recipe that fits, up to "the data has arrived".
2. **On the OpenCTEM server,** print a second block with another name. Each block works for one relay:

   ```bash
   sudo openctem-relay-command -name relay-2                             # installer kit
   cd {{ site.data.versions.backend_dir }}/deploy && ./openctem relay-command --name relay-2  # Docker Compose
   ```

3. **On the second machine,** paste the block, then check that the log says
   `Enrolled: shared sensor "relay-2"` and `Feed relay: on`:

   ```bash
   docker compose -p openctem-relay logs relay-sensor
   ```

4. In the platform console, open **Sensors and scanning > Threat intelligence > Feed delivery**. Within a few minutes both relays are listed as
   **Online**. The second one is ticked by itself.

There is no order to set. Either relay takes the next round. If one stops in the middle of a round,
the other takes it over after 10 minutes. The administrators are alerted when no relay has been
online for an hour.

A fourth relay enrolls but is not used; the card names it under "Enrolled but not used". Untick
another one and **Save**.

**Undo.** Remove one relay as in [recipe 10](#replace-remove).

## 9. New token
{: #new-token }

**When it fits:** the relay's log says:

```text
Pairing stopped: pairing: the platform refused the enrollment token (unknown, expired, used up or revoked)
```

or `Pairing is on hold until ...`. A token works once and, by default, for 30 minutes. Running the old
block again does not help.

1. **On the OpenCTEM server,** print a new block:

   ```bash
   sudo openctem-relay-command                              # installer kit
   cd {{ site.data.versions.backend_dir }}/deploy && ./openctem relay-command    # Docker Compose
   ```

2. **On the relay host,** paste it. It replaces the old token, and the relay tries the new one at
   once. Files you added yourself, such as `compose.override.yml`, stay.
3. Check the log. You see `Enrolled: shared sensor ...`, then `Feed relay: on`:

   ```bash
   docker compose -p openctem-relay logs --since 5m relay-sensor
   ```

4. **In the platform console,** open **Sensors and scanning > Threat intelligence > Feed delivery**.
   - It shows **Relay** and your relay as **Online**: go to the next step.
   - It shows **Direct** and "A relay sensor is ready": choose **Relay: platform sensors bring the
     feeds**. Your relay is already ticked. Select **Save**, confirm **Receive feeds through the
     relay?** and enter your authenticator code. You see "Feeds now come through the relay sensors."

5. **Wait for the data.** The relay asks for work within 10 minutes. **Current round** then shows
   the files arriving. The first load takes up to about 45 minutes. It is done when **Last good
   import** shows a time and the **Vulnerability bundles** card says **Up to date**.

A relay that has enrolled keeps its identity: restarting it or updating it needs no new token. The
log then says that the token "is ignored". That is not an error.

**The relay container on the platform server** ([recipe 3](#same-server)). Installer kit: run the
OpenCTEM stage again; it makes a new token by itself. Docker Compose: its token is valid for one hour
after the first start. Replace the value of `SENSOR_RELAY_ENROLLMENT_TOKEN` in `.env` with a new one,
as in step 2 of that recipe, and run `./install.sh` again.

## 10. Replace, remove, go back
{: #replace-remove }

### Replace a relay

1. Add the new relay first, as in [recipe 8](#two-relays), and wait until **Feed delivery** shows it as
   **Online**.
2. Untick the old relay and select **Save**.
3. **On the old relay host,** stop it and delete its files:

   ```bash
   cd ~/openctem-relay && docker compose -p openctem-relay down -v
   cd ~ && rm -r ~/openctem-relay
   ```

4. In **Sensors and scanning > Platform sensors** choose **Retire** for the old relay. This cannot be
   undone.

Keep this order. A retired relay is no longer in the list, so you cannot untick it. If that has
already happened, select **Switch to direct now**, then choose **Relay** again, tick the relays that
work and **Save**.

### Remove a relay

With two or three relays, do steps 2 to 4 above. **Relay** needs at least one ticked relay, so with a
single one go back to Direct first.

### Go back to Direct

Choose this only when the server can reach GitHub, directly or through a proxy. Otherwise no feed
arrives.

1. In **Feed delivery** select **Switch to direct now**, confirm and enter your authenticator code.
   You see "The platform now fetches its feeds directly."
2. On the **Vulnerability bundles** card select **Sync now**. It says **Running**, then **Up to date**.
   "Cannot reach ..." means that the server has no way out:
   [the four options](vulnerability-feed-setup.md#all-four-options).
3. Remove the relays with steps 3 and 4 above, or leave them running for later. Direct clears the
   ticks: to use them again, choose **Relay**, tick them and **Save**.

## Check it at any time

**In the platform console,** **Sensors and scanning > Threat intelligence > Feed delivery**:

| Field | Healthy |
|---|---|
| Relay sensors | **Online**, with **Last round** a short time ago |
| **Last good import** | A time, not "Never" |
| **Current round** | "None (between cycles)", or files arriving |

The platform looks for a new release every 20 minutes. Every message and its fix:
[Relay mode](vulnerability-feed-setup.md#relay-mode).

**In the logs:**

| Where | Command | Look for |
|---|---|---|
| Relay host | `docker compose -p openctem-relay logs relay-sensor` | `Feed relay: on`. After that the relay writes only errors, starting with `feed relay:` |
| Server, Docker Compose | `docker compose logs --since 1h api` | `feed relay: relay sensor designated on enrollment`, then `vulnerability bundle chunks applied` |
| Server, installer kit | `sudo docker compose -p openctem -f /opt/openctem/compose.yml logs --since 1h api` | The same lines |

## Related

[Set up the vulnerability feed](vulnerability-feed-setup.md) (all ways to receive the feed),
[Vulnerability and program feeds](feeds.md#feed-relay-no-outbound-access-from-the-platform) (every setting and alert),
[Feed relay sensors](../how-it-works/sensors/feed-relay.md) (how it works).
