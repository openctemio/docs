---
title: Quickstart
nav_order: 2
---

# Quickstart
{: .no_toc }

From nothing to your first scan on one host: install the platform with one command, sign in to the
platform console, create the first organization, add scope, add a sensor from the console and run a
scan. Plan on about an hour the first time, most of it reading. Each step links to the full page when
you need more than the short path.

Every command on this page comes from release {{ site.data.snippets.version }} itself: the release
renders it with the same code the console uses, so what you copy here is what the console prints.

1. TOC
{:toc}

---

```mermaid
flowchart LR
    A["1. Install<br/>(one command)"] --> B["2. Platform console:<br/>first sign-in"]
    B --> C["3. First<br/>organization"]
    C --> D["4. Sign in<br/>as the owner"]
    D --> E["5. Scope"]
    E --> F["6. Add a sensor"]
    F --> G["7. First scan"]
    G --> H["8. Results"]
```

## What you need

- A Linux host with 2 vCPU, 4 GB of memory and 20 GB of disk, and Docker Engine with the Compose
  plugin 2.24 or later ([Requirements and sizing](install/index.md)). Nothing else: the installer
  offers to install Docker on Ubuntu, and the signature check runs in a container.
- A DNS name or IP address for the platform. This guide uses `ctem.example.com`.
- A second host (or the same one) in the network you want to scan, with Docker, for the sensor. It
  needs only outbound HTTPS to the platform.
- Something you may scan. This guide uses `example.com`.
- An authenticator app on your phone: every administrator and organization owner sets up two-step
  verification.

{: .warning }
Scan only systems you own or are authorized to test. OpenCTEM refuses targets
that no scope entry of your organization covers, but deciding what you may
test is your responsibility.

## 1. Install the platform

On the platform host, in an empty directory, run:

```bash
{% include generated/snippets/install/one-command.sh %}
```

It downloads the release's signed Compose bundle and checks it before anything runs: the keyless
signature of the release's checksums (cosign runs in the container the installer pins by digest)
and the bundle's checksum. Never pipe a downloaded script into a shell.

The installer then asks four questions, each with a default (Enter accepts it):

1. the host name or address browsers and sensors use (the detected address is offered);
2. the first platform administrator's e-mail;
3. a break-glass administrator's e-mail (a different address: the account you use when the first
   one is locked out);
4. whether to run the bundled sensor (default no for an IP address, yes for a DNS name). It fetches
   the vulnerability feed and does not scan yet: [step 6](#6-add-a-sensor) adds the sensor that scans.

A DNS name adds one question: the e-mail for a Let's Encrypt certificate (leave it empty to use
the gateway's own certificate authority).

Then come three questions about recovery: a passphrase (twice, at least 12 characters, nothing
shown), where to write the recovery kit, and whether to encrypt backups with the same passphrase
(default no). The kit is one encrypted file with the keys a restore needs besides the database.

The installer prints its plan and asks **Install now?**,
then checks the host, writes `.env` with generated secrets, verifies the signature of every image,
pulls, starts the stack and waits until it is healthy. On a fast network this takes 2 to 6 minutes.
It then writes the kit, shows a 6-character check code and asks you
to type it back. Copy the kit off the server and keep the passphrase apart from it
([Recovery kit](operations/backup-restore.md#recovery-kit)).

It ends with a summary: the app address (`App:`, here `https://ctem.example.com`), the platform
console address (`Console:`, here `https://ctem.example.com:8443`), the path of the platform's CA certificate (`ca/openctem-root-ca.crt`) when it uses its own,
and a temporary password for each of the two administrators. Copy the passwords now: they are shown once. The
recovery kit holds `.env` (`APP_ENCRYPTION_KEY` cannot be recovered, and `FINGERPRINT_KEY` must be kept with it);
without a kit, back up `.env` yourself.

The installer creates the administrators, not an organization: you create it in the console in
step 3. The full installer reference (unattended installs, options, reruns) is in
[Docker Compose](install/docker-compose.md); the by-hand install is there too.

## 2. Sign in to the platform console

The platform console is a separate site for the people who run the installation. A platform
administrator cannot see organization data.

The console listens on the platform host itself only (`127.0.0.1`). From your computer, open
an SSH tunnel first and keep it open. Open the console in a private browser window: a browser sends the
cookies of `localhost` to every other service you open there.

```bash
ssh -L 8443:127.0.0.1:8443 you@ctem.example.com
```

To open the console without a tunnel, publish it on a private or VPN address of the host
([Reach the console after an install](console/index.md#reach-the-console-after-an-install)).

1. Open `https://localhost:8443/` and sign in with the first administrator's e-mail and temporary password.
   The browser warns about the certificate, because the name is `localhost`.
2. **Set up two-step verification. It is required for every administrator.** Add the setup key to
   your authenticator app and type the code. This comes before the password change, so a stolen
   temporary password alone never sets the account's secrets.
3. **Change your temporary password**: the temporary one, then your new password twice. This ends
   every session.
4. Sign in again with your e-mail, the new password and a code.

The console opens on **Overview**. On a new install it lists a few things under **Needs attention**;
a backup reminder there is expected on the first day.

Full guide: [First administrator](install/first-admin.md) and
[Platform administration](user-guide/11-platform-administration.md).

## 3. Create the first organization

The console is read-only until you elevate, so **Organizations** says **No organizations yet** and
shows no button at first.

1. Choose **Elevate** (top right). Pick the role (**Platform owner** or **Platform admin**), how long
   (15, 30 or 60 minutes), a reason of at least 10 characters, and your authenticator code. Every
   elevation is in the administrator audit log, and the session goes back to read-only when the time
   is up.
2. Open **Organizations** and choose **New organization**. Give the name (the short name is derived
   from it) and the owner's e-mail, for example `owner@example.com`; the owner's name and a
   description are optional. Choose **Create organization**.
3. The console shows a one-time set-password link for the owner, once. A new install sends no
   e-mail until e-mail is set up, so copy the link: give it to the owner over a trusted channel, or
   open it yourself if you are the owner. The owner is a separate account from the platform
   administrator on purpose.

## 4. Sign in as the owner

Open the set-password link, choose a password, and sign in at `https://ctem.example.com/login`. A new
organization requires two-step verification for its owner and administrators: scan the QR code with
your authenticator app (a second entry, for this account), type the code and save the backup codes.
You land on the dashboard of your organization; its lists stay empty until the first scan.

![The CTEM dashboard: the key figures, the five stages of the CTEM loop with their state, what to fix next, and new against fixed findings]({{ site.baseurl }}/assets/images/overview/dashboard.png)

*Figure: the dashboard, here for an organization that already has scan results.*

## 5. Authorize a target: scope

A full scan needs an **active scope entry** of your organization that covers the target.

1. Open **Scoping > Scope**, choose **Add**, then **Add to scope**, and type `example.com` (or an
   address range of yours). The kind is detected. Under **Covers**, keep the domain and every name
   below it, keep the duration **Permanent**, and give a **Reason**.
2. Adding scope widens what may be probed, so the console may ask you to confirm your identity.
   Under the default scan approval the entry is active at once.
3. Optional: prove that you control a domain with a TXT record under
   **Settings > Scanning > Scope policy**, section **Proved domains**. It is needed only
   when the platform administrator requires proof (off by default).

Details: [Scope and authorization to scan](scanning/scope.md).

## 6. Add a sensor

The sensor runs in the network you want to scan and connects out to the platform. The console gives
you one command for it; nothing is copied between hosts by hand.

1. Open **Discovery > Sensors > Add sensor**. The dialog shows one command under **Run this on the
   host**. Copy it.
2. Paste it on the sensor host (it needs Docker). It first checks that the host reaches the
   platform, then starts one container. The command holds no secret.
3. The sensor prints a link, its pairing code and a fingerprint (three digits and three words):

   ```
   Pair this sensor: open https://ctem.example.com/activate?code=ABCD-2345
     Code:        ABCD-2345
     Fingerprint: 821 · melon · basil · bagel    (expires 10:42)
   ```

4. In the dialog, type the code under **Enter the code the host shows** (or open the link). Check
   the organization the sensor joins and the address the request came from. Under **Which
   fingerprint does the host show?** pick the one your terminal shows among the three offered: a
   wrong pick closes the request and alerts every administrator.
5. Re-authenticate and approve. The sensor is online within seconds.
6. The new sensor gets passive work only. Open it, choose **Promote to Trusted**, then **Promote**;
   the readiness list (**Ready to scan?**) turns green.

For a sensor that scans internal networks, or for Docker Compose, Kubernetes, a Linux service or
several sensors on one host, choose **Show every step** in the dialog. There you answer **What will
this sensor scan?** and the command is built for your answer. Every variant is on
[Run the sensor](sensors/run-the-sensor.md).

A new sensor may show **Degraded** for a minute while it refreshes the scanner content baked into its
image; it clears by itself.

Details: [Pairing and enrollment](sensors/pairing.md).

## 7. Run your first scan

1. Open **Discovery > Scans > New scan**. Under **What**, name it, keep the intensity, and choose
   what to run, for example **Subdomains** for a domain, or **Web** for a web address.
2. **Targets**: `example.com`. The step shows whether each target is in scope.
3. **Options**: keep the defaults.
4. **Schedule**: keep **Run immediately**.
5. **Review** shows, for every step of the scan, the tool and whether a sensor can run it. Choose
   **Start scan**.

![The first step of the New scan wizard: name and what to run]({{ site.baseurl }}/assets/images/scanning/new-scan.png)
*Figure: the New scan wizard.*

Follow the run under **Discovery > Scans > Runs**: each step, its tasks, the sensor that claimed them
and their logs. A run ends **Completed**, or **Partial** when part of the work could not be done. A
first scan is often **Partial**: a step with no installed tool is skipped with a reason, a target
refused a connection, or the sensor was busy. The results that came back are kept; open the run to
see which steps did not finish and why. Details: [Scans and scan runs](scanning/scans-and-runs.md).

## 8. Read the results and fix what you found

- **Assets**: the subdomains, addresses, services and certificates the scan found, merged into one
  inventory.
- **Findings**: each weakness on an asset, with its severity, priority and evidence. Open one to
  triage it, assign it or ask for a [retest](user-guide/07-validation.md). A finding closes when a retest or a later scan confirms
  the fix, or when a person who may verify fixes closes it with a note.
- **Discovery > Exposures**: attack-surface changes such as new subdomains, open ports or expiring
  certificates.

![The findings list, from an earlier version with the quick views in the sidebar: the Basic and Query switch, the Practice and State filters, and each finding with its priority, title and location, severity, status, due date and the reason for its priority]({{ site.baseurl }}/assets/images/user-guide/findings-list.png)

*Figure: the findings list after the first scans.*

Details: [Exposures and findings](user-guide/05-exposures-and-findings.md),
[Closing findings](user-guide/closing-findings.md) and [Mobilization](user-guide/08-mobilization.md).

## Next

- Invite your team: [Sign-up and invitations](identity/sign-up-and-invitations.md)
  and [Roles, groups and permissions](identity/roles-and-permissions.md), or
  connect your identity provider ([Identity and access](identity/index.md)).
- Load the vulnerability data, if the console still says it has not been loaded:
  [Set up the vulnerability feed](operations/vulnerability-feed-setup.md).
- Schedule the scan, and scan code in CI with
  [CI integration](scanning/ci-integration.md).
- Add business context and run the loop as CTEM cycles: [User guide](user-guide/index.md).
- Before production: [accounts and rights to request](install/accounts-and-rights.md),
  [going live](install/production-go-live.md), [email](configuration/email.md),
  [backups](operations/backup-restore.md),
  [monitoring](operations/monitoring.md) and [hardening](security/hardening.md).
