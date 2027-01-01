---
title: Deploy on Kubernetes
parent: Sensors
nav_order: 2
---

# Deploy a sensor on Kubernetes

There are two ways to run a sensor in a cluster:

- **Option A**: the bundled sensor of the `openctem` Helm chart, next to the
  platform in the same cluster. It pairs by default; an API key is optional.
- **Option B**: plain manifests for a sensor anywhere else (another cluster,
  another network). It pairs, like a Docker sensor.

There is no separate Helm chart for a standalone sensor.

## Option A: the bundled sensor of the openctem chart

The [`openctem` chart](https://github.com/openctemio/helm-charts/tree/main/charts/openctem)
(chart repository `https://openctemio.github.io/helm-charts`) can run one
co-located sensor. It talks to the in-cluster API service and is meant for
work the cluster itself can reach (public targets, recon, validation). An
internal network still needs a sensor inside it (option B or
[Docker](deploy-docker.md)).

By default the bundled sensor **pairs**: it makes its own key in its data
volume and logs a code and a fingerprint, which you approve under
**Discovery > Sensors > Add sensor** as for any sensor ([Pairing](pairing.md)).
Nothing secret goes through Helm values.

```bash
helm upgrade openctem openctem/openctem -n openctem --reuse-values \
  --set sensor.enabled=true \
  --set sensor.apiUrl=https://openctem.example.com \
  --set sensor.image.tag={{ site.data.versions.sensor }} \
  --set sensor.sandbox.seccompProfile=openctem \
  --set sensor.localPolicy.enabled=true \
  --set-file sensor.localPolicy.policy=sensor-policy.yaml
kubectl -n openctem logs deploy/openctem-openctem-sensor   # the code and fingerprint
```

- `sensor.apiUrl` must be an `https` URL the sensor reaches. The chart's
  default is the in-cluster API service over plain http, which the sensor
  refuses and the chart fails to render; `sensor.allowInsecureHTTP=true`
  accepts it for evaluation only.
- `sensor.sandbox.seccompProfile=openctem` installs the sensor's seccomp
  profile on the nodes (a small DaemonSet) and runs the sensor with it, so
  each scan's network is confined ([Tool confinement](#tool-confinement)).
  It is the chart's default. With `runtime-default` (the runtime's own
  profile) scans cannot be confined.
- The local policy is optional: the network owner's list of what the sensor may
  scan. Without it (leave out the last two lines) the sensor follows your
  organization's signed scope
  ([Sensor-local policy](network.md#sensor-local-policy)). An enrollment as a
  shared sensor needs one.

To use an API key instead (an organization that turned off **Require key-bound
sensor identity** in **Settings > Scanning > Sensor job safety**; new organizations
have it on), create the sensor with **Discovery > Sensors > Add sensor > Install with an API key (old way)**,
copy its key (shown once) and:

```bash
kubectl -n openctem create secret generic openctem-sensor --from-literal=api-key='<key>'
helm upgrade openctem openctem/openctem -n openctem --reuse-values \
  --set sensor.enabled=true --set sensor.apiUrl=https://openctem.example.com \
  --set sensor.existingSecret=openctem-sensor
```

| Value | Default | Meaning |
|---|---|---|
| `sensor.enabled` | `false` | Run the bundled sensor |
| `sensor.image.repository` / `.tag` | `ghcr.io/openctemio/sensor` / a pinned release | The sensor is versioned separately from the platform, and the release a chart pins can trail the newest one: set `sensor.image.tag` to the release you want (the pin of chart {{ site.data.versions.chart }} is in its `values.yaml`). See [Upgrade, back up and remove](operate.md#before-you-upgrade) |
| `sensor.sandbox.seccompProfile` | `openctem` | The sensor's own seccomp profile, installed on the nodes by a DaemonSet (`sensor.sandbox.installProfile`), so scans are network-confined. `runtime-default` where a DaemonSet with a host path cannot run; scans then run only with `sensor.sandbox.network` and `sensor.sandbox.mode` set to `auto`, unconfined |
| `sensor.sandbox.mode` | `required` | `SENSOR_SANDBOX`: `required` never runs a tool that contacts its targets without every control of the tool sandbox (the sensor stays online, refuses those tools and reports why; `SENSOR_SANDBOX_REQUIRED_EXIT=1` makes it refuse to start instead); `auto` enforces what the node supports and logs the rest; `off` runs plain child processes |
| `sensor.sandbox.network` | `required` | `SENSOR_SANDBOX_NETWORK`: `required` refuses every tool that contacts its targets while the node cannot confine it, and says so in the log and the setup checklist. Set `sensor.sandbox.mode` and `sensor.sandbox.network` to `auto` only for nodes where the profile cannot be installed, and accept that tasks there may run unconfined |
| `sensor.caFingerprint` / `sensor.platformKey` | empty | `SENSOR_CA_FINGERPRINT` and `SENSOR_PLATFORM_KEY` pins (see [Security notes](security.md#tls-and-pinning)) |
| `sensor.existingSecret` / `.existingSecretKey` | none / `api-key` | Secret holding an API key (preferred over `sensor.apiKey`). Empty: the sensor pairs |
| `sensor.enrollment` | `pairing` | How a sensor without an API key gets its identity: `pairing` (an organization administrator approves it), `token` (an organization enrollment token from **Sensors > Enrollment tokens**, in a Secret named by `sensor.enrollmentToken.existingSecret`) or `instance` (a shared sensor of the installation; the render needs `sensor.sandbox.network=required`, the sensor's seccomp profile and `sensor.localPolicy.enabled=true`) |
| `sensor.pairingCode` / `sensor.pairingCodeExistingSecret` | empty | A single-use pairing code made through `POST /api/v1/sensor-pairings/expectations` (valid 10 minutes), used as `SENSOR_PAIRING_CODE`. Empty: the sensor prints its own code in `kubectl logs`. Remove it after pairing |
| `sensor.feedRelay.enabled` / `.origins` | `true` / empty | Whether this sensor may relay the platform's signed feeds (`false` renders `SENSOR_FEED_RELAY=0`), and extra https origins for a mirror (`SENSOR_FEED_RELAY_ORIGINS`). See [Feeds](../operations/feeds.md) |
| `sensor.allowInsecureHTTP` | `false` | The default `sensor.apiUrl` is the in-cluster service over http, which the sensor refuses unless this is `true` (the traffic is signed but not encrypted: evaluation only) or you set an https `sensor.apiUrl` |
| `sensor.persistence.keepOnUninstall` | `true` | Keep the identity volume when the release is uninstalled, so the sensor does not pair again after a reinstall |
| `sensor.apiUrl` | the in-cluster API service | Override `SENSOR_API_URL` |
| `sensor.tools` | empty | Deprecated (`-tools`): the sensor detects its tools and this only narrows them. Leave it empty and narrow with `tools.allow` in `sensor.localPolicy` |
| `sensor.allowPrivateTargets` | empty | `"1"` sets `SENSOR_ALLOW_PRIVATE_TARGETS=1`; any other value fails the render |
| `sensor.data.persistence.enabled` | `true` | One PVC (8Gi) at `/var/lib/openctem`: the sensor's identity (`state/`), undelivered results (`outbox/`) and the scanner content cache (`content/`). Required while the sensor pairs; needs `replicaCount: 1` |
| `sensor.storageLayout` | empty | `data` (one volume) or `split` (a volume per directory: `sensor.state`, `sensor.outbox`, `sensor.content`, the layout before chart 0.19.0). Empty keeps `split` for a release that already has those PVCs. Under GitOps set it explicitly: see the chart README, "Upgrading to 0.19.0" |
| `sensor.localPolicy.enabled` | `false` | Mount a sensor-local policy from a ConfigMap at `/etc/openctem/sensor-policy.yaml`. Turn it on and replace the example range |
| `sensor.netRaw` | `false` | Add `NET_RAW` (naabu SYN scans) |
| `sensor.terminationGracePeriodSeconds` | `45` | Time to drain on shutdown |

The chart's README lists every value. A sensor started with an API key binds
its own signing key at start and the platform retires its API key (see
[Bearer keys](pairing.md#bearer-keys-legacy)); keep
`sensor.data.persistence.enabled` on, or set `SENSOR_KEY_BIND=off` through
`sensor.extraEnv`.

## Option B: plain manifests (pairing)

These manifests run one paired, hardened sensor. They use only the sensor's
documented settings; change the namespace, the URL and the storage sizes to
suit.

For network confinement, put the sensor's seccomp profile on every node that
may run the pod, under the kubelet's seccomp directory (by default
`/var/lib/kubelet/seccomp/`), with the name the manifest uses:

```bash
# on each node, as root
mkdir -p /var/lib/kubelet/seccomp/openctem
curl -fsSLo /var/lib/kubelet/seccomp/openctem/sensor-{{ site.data.versions.sensor }}.json \
  https://raw.githubusercontent.com/openctemio/sensor/{{ site.data.versions.sensor }}/docker/seccomp/sensor.json
```

A pod whose `Localhost` profile is missing on its node does not start
(`CreateContainerError`). Without node access, use `RuntimeDefault` instead:
the sensor then runs unconfined ([Tool confinement](#tool-confinement)).

```yaml
# One volume for the sensor's data: state/ (its identity), outbox/
# (undelivered results) and content/ (scanner cache, re-downloadable).
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: openctem-sensor-data
  namespace: openctem-sensor
spec:
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 8Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: openctem-sensor
  namespace: openctem-sensor
spec:
  # One identity and one outbox: a single replica, the old pod stops first.
  replicas: 1
  strategy:
    type: Recreate
  selector:
    matchLabels:
      app.kubernetes.io/name: openctem-sensor
  template:
    metadata:
      labels:
        app.kubernetes.io/name: openctem-sensor
    spec:
      terminationGracePeriodSeconds: 45
      securityContext:
        runAsNonRoot: true
        runAsUser: 999          # the default image's user
        runAsGroup: 999
        fsGroup: 999
        fsGroupChangePolicy: OnRootMismatch
        seccompProfile:
          # The sensor's profile, installed on the node (see above).
          # RuntimeDefault works too, but the sensor then runs unconfined.
          type: Localhost
          localhostProfile: openctem/sensor-{{ site.data.versions.sensor }}.json
      containers:
        - name: sensor
          image: ghcr.io/openctemio/sensor:{{ site.data.versions.sensor }}
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities:
              # Add NET_RAW only for naabu SYN scans.
              drop: ["ALL"]
          env:
            - name: SENSOR_API_URL
              value: https://openctem.example.com
            # The tools keep their settings under /tmp (read-only root).
            - name: XDG_CONFIG_HOME
              value: /tmp/.config
            - name: XDG_CACHE_HOME
              value: /tmp/.cache
            # Optional: refuse every target outside these. Without it the
            # sensor follows your organization's signed scope.
            # - name: SENSOR_ALLOWED_RANGES
            #   value: "203.0.113.0/24,*.example.com"
            # - name: SENSOR_CA_FINGERPRINT
            #   value: "<SHA-256 of the platform CA>"
            # - name: SENSOR_ALLOW_PRIVATE_TARGETS
            #   value: "1"
          volumeMounts:
            - name: data
              mountPath: /var/lib/openctem
            - name: tmp
              mountPath: /tmp
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: openctem-sensor-data
        - name: tmp
          emptyDir: {}
```

Apply it, then read the pairing code and approve it as described in
[Pairing](pairing.md):

```bash
kubectl create namespace openctem-sensor
kubectl apply -f openctem-sensor.yaml
kubectl -n openctem-sensor logs deploy/openctem-sensor -f
```

After approval, check the start-up lines:

```bash
kubectl -n openctem-sensor logs deploy/openctem-sensor | grep -E 'Tool network:|Transport:|Preflight:'
```

`Tool network: confined` and `Preflight: ... 0 failed` mean the sensor is
ready; [Check that it works](index.md#4-check-that-it-works) explains each
line.

The per-tool images (`-opengrep`, `-semgrep`, `-trivy`, `-betterleaks`, `-nuclei`) run as
uid and gid 1001: set `runAsUser`, `runAsGroup` and `fsGroup` to `1001` for
them.

### Liveness probe

Use only `health --live`. It fails for a sensor that stopped reporting and for
nothing else, so an outage of the platform or a revoked key does not restart the
pod and its running jobs:

```yaml
# in the sensor container
livenessProbe:
  exec: {command: [/usr/local/bin/openctemio-sensor, health, --live]}
  initialDelaySeconds: 60
  periodSeconds: 60
  timeoutSeconds: 10
  failureThreshold: 3
```

### Identity files and fsGroup

The sensor refuses to start when its identity files are readable by their
group. With `fsGroup`, Kubernetes by default adds group read and write to
every file of a volume each time it mounts it, which would turn the
identity's `0600` files into `0660` after the first restart. Keep
`fsGroupChangePolicy: OnRootMismatch` (as above) so ownership is fixed only
when the volume is new, or prepare the volume so that it is owned by the
sensor's user and leave `fsGroup` unset.

### Add a local policy

Keep the sensor-local policy in a ConfigMap that only the owner of the
scanned network can change, and mount it read-only:

```yaml
# in the pod spec
volumes:
  - name: policy
    configMap:
      name: openctem-sensor-policy
      defaultMode: 0444
containers:
  - name: sensor
    env:
      - name: SENSOR_LOCAL_POLICY
        value: /etc/openctem/policy/sensor-policy.yaml
    volumeMounts:
      - name: policy
        mountPath: /etc/openctem/policy
        readOnly: true
```

To stop all jobs, set `kill_switch: true` in the policy and restart the pod.
The policy format is described in [Network](network.md#sensor-local-policy).

### Pin the platform host

A sensor that scans internal networks should reach the platform without DNS.
An intrusive scan can block or knock over the cluster's upstream resolver.
Add the platform host to the pod spec, and keep the host name in
`SENSOR_API_URL` (TLS checks the certificate against it):

```yaml
spec:
  template:
    spec:
      hostAliases:
        - ip: "192.0.2.10"
          hostnames: ["openctem.example.com"]
```

A sensor that reaches the platform through an in-cluster service name does
not need this. See
[Platform name resolution](host-requirements.md#platform-name-resolution).

## Transport on Kubernetes

A sensor in or outside the cluster uses the **HTTPS** transport through any
ingress or load balancer in front of the platform, with nothing to configure.
Keep response buffering off and the idle timeout above 30 seconds on the
ingress for `/api/v3/sensor/*`: the platform pushes jobs over a long-lived
response.

gRPC on port 443 needs a layer-4 path to the API's mTLS listener (port 9443 in
the cluster; `api.sensorTransport.mtls.port`). An ingress controller that
routes by SNI only (ssl-passthrough) cannot use the routing id of the
[Compose setup](transport.md#grpc-on-port-443-docker-compose). With the chart's
bundled gateway (image `ghcr.io/openctemio/openctem-gateway`, which carries the
layer-4 module) the chart enables the routing by itself
(`gateway.caddy.sensorGateway`, default `alpn` when the image has the module;
`passthrough` adds a dedicated sensor host name, `off` keeps HTTPS), and
expects the gateway in a TLS mode other than `http`. Without the bundled
gateway use a dedicated sensor host name passed through by SNI
(`api.sensorTransport.publicHost`), or the API terminating TLS itself
([The API terminates TLS itself](transport.md#the-api-terminates-tls-itself)).
The `openctem` chart README describes the options ("Sensor protocol v3" and
"Single-port gateway"). Every other setup uses HTTPS, which runs every scan.


## One job per pod

`openctemio-sensor -job <command id>` (or `SENSOR_JOB_ID`) runs exactly one
platform command and exits, for launchers that start one pod per job. It
sets up like a daemon, claims that command, runs it with every check a polled
command gets, waits up to 5 minutes for its results to be delivered and
exits `0` (non-zero when the claim was refused, the job was not run, or its
results were not delivered in time). Mount the outbox on a persistent
volume: results not delivered before the pod ends are otherwise lost.

## Tool confinement

The sensor confines each scan's network only when its seccomp profile allows
new namespaces. With the runtime's default profile (`RuntimeDefault`) it logs
`Warning: tool network not confined` and runs unconfined: most scans run, but
a nuclei job on a host with an excluded path fails, and a job limited to some
ports or paths goes only to a confined sensor. Use the `Localhost` profile
above (Option B) or `sensor.sandbox.seccompProfile=openctem` (Option A).

The node must also allow unprivileged user namespaces. On Ubuntu 23.10 and
later (`kernel.apparmor_restrict_unprivileged_userns=1`), the container
runtime's default AppArmor profile allows them; do not set the pod's AppArmor
profile to `Unconfined`. More in [Security notes](security.md#tool-confinement).

## Upgrade and remove

Change the image tag (Option A: `helm upgrade ... --reuse-values --set
sensor.image.tag={{ site.data.versions.sensor }}`; Option B: install the seccomp profile of the
new release on the nodes, change `image:` and `localhostProfile`), then apply. The
`Recreate` strategy stops the old pod before the new one starts, so the
identity and the outbox move over. Commands, the check after the upgrade,
rollback, backups and removal:
[Upgrade, back up and remove](operate.md#kubernetes).
