# Demo data for the screenshots

`seed.ts` fills a **scratch** OpenCTEM installation with the fictional organization
**Example Corp**, so every screen of the web console has something meaningful to show.
`../capture-screenshots.ts` then takes the screenshots of the documentation site.

Never run either against a real installation: the seed creates users with a shared
demo password, approves its own scope entries and writes rows directly into the
database.

## What it creates

Everything is synthetic: the `example.com`, `example.org` and `example.net` domains,
the documentation address ranges `192.0.2.0/24`, `198.51.100.0/24` and
`203.0.113.0/24`, the AWS documentation account `123456789012` and the
`github.com/example-corp` repositories. Vulnerability identifiers are real public CVEs
so the threat-intelligence enrichment has something to show.

| Area | Data |
|---|---|
| Organizations | Example Corp, and Example Labs, which has no single sign-on yet (the console's SAML setup is shown on it) |
| People | Alex Example (owner), Jordan Sample (administrator), Sam Sample and Casey Placeholder (members), Riley Demo (viewer), a pending invitation, the platform administrator `admin@example.com` |
| Scope | Domains, address ranges, the repositories and the cloud account, one exclusion, domain proof requests |
| Inventory | Domains, subdomains, IP addresses, hosts, services, websites, an API, repositories, cloud resources, groups, relationships, owners, crown jewels |
| Findings | Imported from synthetic Nessus, nuclei, SARIF and Trivy exports (`fixtures.ts`): every severity, request/response evidence, components; triage, assignment, comments, approvals, resolved findings |
| Work | Fix and test campaigns of several types and stages, a pentest campaign with findings waiting for retest, two teams, a Jira connection with its issues, an SLA policy, priority rules |
| Scanning | A scan zone, two paired sensors, three scan workflows, three scans and their run history, CI pipelines and runs |
| Settings | CI trust and gate policy, a Slack channel (placeholder webhook), dashboards from the console's templates, report schedules, API keys, Entra ID and Google Workspace SSO (one approved, one waiting for the owner) |

Most of it goes through the API, as a user would create it. What has no API, or would
need a real sensor or CI provider, is in `sql/`:

| File | Why |
|---|---|
| `sql/10-sensors.sql` | The sensors are paired with the real sensor image's `pair` command, which exits once approved. This sets what a running sensor would report (tools, heartbeat). |
| `sql/20-scan-runs.sql` | The seed triggers each scan through the API, which plans the run. No sensor runs, so nothing is scanned; `demo.finish_run()` writes the results a sensor would have sent. |
| `sql/30-history.sql` | Spreads detection dates over the last weeks and writes 90 days of risk snapshots for the trend charts. |
| `sql/32-threat-intel.sql` | The public CISA KEV and EPSS entries of the demo CVEs, for a stack that has not downloaded the catalogs (no internet access, or before the first sync). |
| `sql/35-easm.sql` | Certificate Transparency and the DNS checks read real public sources and stay off on a scratch stack. This writes what they would have found: watched domains, certificate assets and their exposures. |
| `sql/36-ready-to-close.sql` | Closes a covered scan would propose (needs a sensor run). |
| `sql/40-ci.sql` | CI runs need an OIDC token from the CI provider. |
| `sql/45-docs-extra.sql` | A blocked pull request run, refused pipelines, a break-glass override and the pull request feedback connections (they need a CI or Git provider), more platform administrators and accounts in other states for the console's Users page. |
| `sql/50-run-log.sql` | The run log of every finished task (what it sent to each host), for **Run log** and **Was this us?**. A sensor reports it. |
| `sql/51-tickets.sql` | A Jira connection with the issues it would hold, older closed findings and team routing, for the ticket noise widgets. There is no Jira. |
| `sql/52-owner-confirmation.sql` | Owner confirmation questions the daily job would ask. |
| `sql/53-emerging-threats.sql` | The public events a feed would bring (the platform makes the open alerts from them), and closed alerts with each closing reason. |
| `sql/54-held-results.sql` | Reports a sensor sent without a job, waiting in **Held results**. |
| `sql/55-web-pages.sql` | Watched web pages and their changes; nothing is fetched. |
| `sql/56-coverage.sql` | Scan coverage, validation evidence and retests the demo runs would have left. |
| `sql/57-console.sql` | Platform sensors, sign-up events and a request waiting for a second platform owner. |
| `sql/90-refresh.sql` | Run before capturing: sensors back online, the notification channel back to connected. |

## Run it

1. Start a scratch stack from the `openctem` repository (any way you like: the
   Compose files in `server/deploy`, the all-in-one image, or the API and consoles from
   source), with an empty database, and run the migrations. The seed talks to three
   addresses: the API, the platform console's API listener (`ADMIN_LISTEN_ADDR`,
   which is not served on the main address) and, for the screenshots, the web
   console and the platform console's own site. With the all-in-one image and
   `GATEWAY=off`, set `OPENCTEM_CONSOLE_STANDALONE=true` and
   `ADMIN_API_URL=http://127.0.0.1:8081` to run the console, and publish it on a
   loopback address only.
2. Create the platform administrator and the organization:

   ```bash
   bootstrap-admin -email=admin@example.com -name="Platform Admin" \
     -backup-email=breakglass@example.com -org-name="Example Corp" \
     -org-slug=example-corp -org-owner-email=alex@example.com -org-owner-name="Alex Example"
   ```

3. Seed, passing the owner's set-password token and the administrator's temporary
   password from that output:

   ```bash
   cd scripts
   npm install            # playwright, sharp, tsx
   OPENCTEM_API_URL=http://127.0.0.1:8080 \
   OPENCTEM_ADMIN_API_URL=http://127.0.0.1:8081 \
   DEMO_PSQL="docker exec -i <postgres container> psql -U <user> -d <database>" \
   OWNER_SETUP_TOKEN=<token> ADMIN_TEMP_PASSWORD=<password> \
     npx tsx demo-seed/seed.ts
   ```

The seed takes about ten minutes, mostly waiting for rate limits and for a fresh
authenticator code (every account has TOTP enrolled; the secrets are kept in
`demo-seed/.state.json`, which is not committed). Run it on an empty database;
a second run on the same database skips what exists (a repeated run reports
`skip` lines and creates nothing twice, sensors included). The organization runs
**Strict** scan approval, so the scope has entries and an exclusion waiting for a
second administrator, the platform administrator's console actions use a fresh
authenticator code (step-up), and the findings approvals use their closure reasons.

| Variable | Default | Meaning |
|---|---|---|
| `OPENCTEM_API_URL` | `http://127.0.0.1:18980` | API base URL |
| `OPENCTEM_ADMIN_API_URL` | `http://127.0.0.1:18981` | The platform console's API listener (`ADMIN_LISTEN_ADDR`) |
| `OPENCTEM_WEB_URL` | `http://localhost:13980` | Web console URL (capture) |
| `OPENCTEM_CONSOLE_URL` | `http://localhost:13981` | The platform console's own site (capture) |
| `DEMO_PSQL` | `docker exec -i openctem-demo-pg psql -U openctem -d openctem` | psql command line of the scratch database |
| `DEMO_PASSWORD` | `DemoPassw0rd!2026` | Password of every demo account |
| `SENSOR_IMAGE` | `ghcr.io/openctemio/sensor:v0.44.0` | Image whose `pair` command pairs the demo sensors |
| `SENSOR_API_URL` | `http://127.0.0.1:18980` | API URL as the sensor container (host network) reaches it |
| `PAIR_SENSORS` | | `0` skips pairing (no Docker) |
| `SKIP_IMPORTS` | | `1` skips the tool imports |

## Take the screenshots

With the stack seeded, wait about five minutes (the posture grade, the inventory
health and the emerging threat alerts are computed in the background), then:

```bash
cd scripts
export OPENCTEM_API_URL=... OPENCTEM_ADMIN_API_URL=... OPENCTEM_WEB_URL=... OPENCTEM_CONSOLE_URL=... DEMO_PSQL="..."
TEXT_DIR=/tmp/shots-text npx tsx capture-screenshots.ts            # every image; add a part of "section/name" to retake some
npx tsx capture-report-templates.ts                                # the Word template images (needs Docker)
```

- Every image under `assets/images` has an entry in one of the two scripts. A new
  image gets an entry, and an image no page uses is deleted with its entry.
- The website's images go to `assets/images/website/` (or `$SHOTS_DIR/website`):
  copy them to `src/assets/shots` of the website repository and do not commit
  them here.
- Look at every new image beside the old one, and read the text files of
  `TEXT_DIR` for anything that is not demo data. Do not commit them.
- For the pictures of a release, build the stack from that release's code with its
  version set, turn the version check off (`VERSION_CHECK_ENABLED=false`) and give
  it a GitHub App (`GITHUB_APP_ID` and the other `GITHUB_APP_*` variables, any
  values with a generated key) for the Pull request feedback tab.
