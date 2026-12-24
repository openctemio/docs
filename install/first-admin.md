---
title: First administrator
parent: Install
nav_order: 6
---

# First administrator and organization
{: .no_toc }

See how it works: [Install paths](../how-it-works/operations/install.md), [Platform console and break-glass](../how-it-works/identity/platform-console.md).

A new installation has no accounts and no sign-up page. The first **platform administrators** are
created on the host with `bootstrap-admin`. The [one-command install](docker-compose.md#one-command-install)
runs it for you and prints each administrator's temporary password once; you then create the first
**organization** in the platform console ([Create an organization](#create-an-organization)). Run the
tool yourself for a by-hand install, to add an organization from the host, or for automation.

1. TOC
{:toc}

---

## Who is who

| Account | What it does | Created by |
|---|---|---|
| Platform administrator | Runs the installation from the platform console, its own site (see [Sign in](#sign-in)): organizations, shared sensors, platform settings. Belongs to no organization and cannot see organization data. | `bootstrap-admin`, or another platform administrator. |
| Break-glass administrator | A second, local platform administrator for emergencies, never bound to an identity provider. Every sign-in with it is audited and alerted. | `bootstrap-admin -backup-email`. |
| Organization owner | Owns one organization: invites users, configures SSO, manages roles and data. | `bootstrap-admin -org-*`, or the admin console. |

By default only a platform administrator creates organizations
(`SIGNUP_MODE=disabled`). See
[Sign-up and more organizations](#sign-up-and-more-organizations) for the
alternatives.

## Run `bootstrap-admin`

The tool connects to the database with the same settings as the API, creates
both administrators with a temporary password printed once, and creates the
organization through the normal, audited organization service.

**Docker Compose** (in `{{ site.data.versions.backend_dir }}/deploy`):

```bash
docker compose run --rm bootstrap-admin \
  -email=admin@example.com \
  -backup-email=breakglass@example.com \
  -org-name="Example Corp" \
  -org-owner-email=owner@example.com
```

{: .note }
`bootstrap-admin` is a one-off service of the stack (profile `tools`; `up`
does not start it). It runs the migrations first, connects as the schema owner
(`DB_MIGRATE_USER` from `.env`, or `DB_USER` in the single-role layout), and
keeps no container log, so the one-time credentials appear only on your
terminal. The running API never holds the schema owner's password.

**All-in-one image** (the container's environment already holds
`DB_MIGRATE_USER`):

```bash
docker exec -it openctem /opt/openctem/api/bootstrap-admin \
  -email=admin@example.com \
  -backup-email=breakglass@example.com \
  -org-name="Example Corp" \
  -org-owner-email=owner@example.com
```

**Kubernetes:** enable `api.bootstrapAdmin` in the chart values, which runs the
same tool as a post-install Job. See
[Kubernetes](kubernetes.md#first-administrator).

The output contains, for each administrator, a block like this:

```text
=== Administrator created ===
  ID:       ...
  Name:     admin
  Email:    admin@example.com
  Role:     super_admin
  Password: ...   (temporary, shown once; must be changed at first sign-in)
```

and an `=== Organization created ===` block. Copy the passwords now; they are not
stored anywhere you can read them again. Keep the break-glass credentials offline.

Run the tool attached to a terminal (`docker compose run` and `docker exec -it` do).
When its output is not a terminal it refuses to run and changes nothing, unless you
pass `-print-secrets` (the Helm chart's Job does).

The organization owner gets a one-time set-password link, valid for 24 hours:
emailed when the platform e-mail is configured, otherwise printed in the output.
On a fresh install nothing is configured yet, so the link is printed; for a
headless install set `BOOTSTRAP_SMTP_HOST` (with `BOOTSTRAP_SMTP_PORT`,
`_USER`, `_PASSWORD`, `_FROM`, `_FROM_NAME` and `_STARTTLS`) in the command's
environment to store the relay first (see
[Email](../configuration/email.md#headless-installs)). If you run the command
a second time, the output is the same and existing accounts are left alone.

The last lines of the tool's output name the platform console address. Platform
administrators sign in there (see [Sign in](#sign-in)), not on the organization
sign-in page.

## Sign in

![The sign-in page with email and password fields]({{ site.baseurl }}/assets/images/install/sign-in.png)
*Figure: The sign-in page at `/login`.*

![The set-password page a new account owner reaches from the one-time link]({{ site.baseurl }}/assets/images/install/set-password.png)
*Figure: The page the one-time set-password link opens.*

1. Each administrator signs in to the platform console, not to the
   organization sign-in page: it is its own site, with its own sign-in page.
   Where it is depends on how you installed (`install.sh` and `setup.sh` print the address):

   | Install | Platform console address |
   |---|---|
   | Compose or all-in-one, port mode (default) | The port is open on the server itself only. From your computer, open an SSH tunnel, `ssh -L 8443:127.0.0.1:8443 you@<host>`, then `https://localhost:8443/`. `https://<host>:8443/` works only after you publish the port on a private or VPN address of the server (`OPENCTEM_ADMIN_BIND`, see [Docker Compose](docker-compose.md#platform-console)). |
   | Host mode (`OPENCTEM_ADMIN_SITE=host`) | `https://<OPENCTEM_ADMIN_HOST>/`, its own DNS name. Recommended for production: the browser then isolates it from the main site. |
   | Kubernetes | `admin.site.host` (host mode), or `kubectl port-forward` in port mode; see [Kubernetes](kubernetes.md). |
   | Ansible kit | The console host or port you chose (`openctem_admin_host`); behind Cloudflare it first asks for the Cloudflare Access login. The kit's wrapper is `sudo openctem-bootstrap-admin`, see [Install with Ansible](ansible.md#first-administrator). |

   Sign in with the email and the temporary password. The console then asks, in this order:
   1. **Set up two-step verification. It is required for every administrator.** Add the setup key
      to an authenticator app (TOTP) and type the code. It comes before the password change, so a
      temporary password seen by someone else never gets to set the account's secrets.
   2. **Change your temporary password**: the temporary one, then the new one twice. This ends every
      session.
   3. Sign in again with the e-mail, the new password and a code. The console asks for a code at
      every sign-in.
2. The owner opens the set-password link, chooses a password, signs in at
   `https://<host>/login` (the organization sign-in page, on the main address), and then invites users or configures SSO for the
   organization (see [Identity and access](../identity/index.md)).

## Create an organization

The platform console is read-only until you elevate: **Organizations** shows
**No organizations yet** and no button until then.

1. Choose **Elevate** (top right): the role (**Platform owner** or **Platform admin**), how long
   (15, 30 or 60 minutes), a reason of at least 10 characters and your authenticator code. The
   session acts with that role until the time is up, then is read-only again; every elevation is in
   the administrator audit log.
2. In **Organizations** choose **New organization**: the name (the short name is derived from it),
   the owner's e-mail, and optionally the owner's name and a description. Choose
   **Create organization**.
3. A new owner account gets a one-time set-password link. Without platform e-mail (a fresh install)
   the console shows the link once: copy it and give it to the owner over a trusted channel, or open
   it yourself if you are the owner. With e-mail configured it is e-mailed instead.

## Options

| Flag | Environment variable | Meaning |
|---|---|---|
| `-email` | `ADMIN_EMAIL` | The platform administrator. Required. |
| `-name` | `ADMIN_NAME` | Display name (default: the part of the email before `@`). |
| `-role` | | `super_admin` (default), `ops_admin` or `readonly`. |
| `-backup-email` | `ADMIN_BACKUP_EMAIL` | The break-glass administrator. Required unless `-no-backup`. |
| `-backup-name` | `ADMIN_BACKUP_NAME` | Its display name. |
| `-no-backup` | | Create only the primary administrator. Not recommended: the tool prints a warning. |
| `-org-name` | `ORG_NAME` | Create the first organization. Needs `-org-owner-email`. |
| `-org-slug` | `ORG_SLUG` | URL slug of the organization (default: derived from the name). |
| `-org-owner-email` | `ORG_OWNER_EMAIL` | Owner of the organization. An existing account keeps its credentials; a new one gets the set-password link. |
| `-org-owner-name` | `ORG_OWNER_NAME` | Owner's display name for a new account. |
| `-force` | | Replace an existing administrator with the same email. Asks you to type the email back. See [Replace an administrator](#replace-an-administrator). |
| `-force-backup` | | The same for the break-glass administrator. |
| `-yes` | | Confirms `-force` and `-force-backup` without typing the email, for runs without a terminal. |
| `-print-secrets` | | Print the temporary passwords and the set-password link even when stdout is not a terminal (they then reach a file, a pipe or a log). |
| `-link` | | Link an administrator created by v0.8.0 or earlier to a sign-in account, keeping its role and authenticator. |
| `-db` | `DATABASE_URL` | Database URL. Default: built from `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `DB_SSLMODE`. |

### Replace an administrator

From v0.36.0 `-force` replaces the administrator entry and keeps the account. The command says
what it replaces and keeps before it asks you to confirm.

| The administrator's account | Replaced | Kept |
|---|---|---|
| A person's own: belongs or belonged to an organization, or was promoted | The administrator entry and its console second factor | Password, two-step sign-in, sessions, memberships and records |
| Used only for the console | The entry, the password (a temporary one is shown), second factors, linked identities, sessions and a waiting reset link | The account and every record that names it |

{: .warning }
> **Up to v0.35.2, do not use `-force` for an administrator who is also a member of an
> organization** (somebody who accepted the role with their own account). It deletes that account
> with its memberships and the comments it wrote. If they lost their console second factor,
> another super admin resets it in the console. If they lost their password, they use
> **Forgot password**.

Six subcommands share the binary: `bootstrap-admin sensor-token -from-env
SENSOR_INSTANCE_ENROLLMENT_TOKEN` (the bundled sensor's enrollment job),
`bootstrap-admin connector-token` (the enrollment token of the installation's
own Tenable.sc connector), `bootstrap-admin invite` (invite another platform
administrator) and `bootstrap-admin promote` (offer the role to an existing account; for
both see [More platform administrators](#more-platform-administrators)),
`bootstrap-admin storage migrate` (copy file storage between local disk and S3)
and `bootstrap-admin verify-audit` (check the administrators' audit chain).

The tool is idempotent: an administrator that already exists is reported and left
unchanged, and an organization whose slug exists is skipped. Re-run it to add a
break-glass administrator or an organization to an existing installation. It refuses an
email that already has an ordinary account: use another address of the same person, such
as `name+admin@example.com`, or `bootstrap-admin promote`.

## More platform administrators

Only the first install prints a temporary password. Every later platform
administrator is invited: in the platform console the new administrator gets a
single-use set-password link by e-mail and the account has no password until
they use it. Without platform e-mail the console shows the link once, except
for a super admin while second-approver approvals are on (refused with
`INVITATION_NEEDS_EMAIL`). For that case, invite from the host:

```bash
docker compose run --rm bootstrap-admin invite -email=second-admin@example.com -role=super_admin
```

It prints the link once and writes a critical audit entry. Without `-role` the new
administrator is an `ops_admin`. Every administrator
is told by e-mail when a new administrator signs in for the first time.

From v0.35.0 an account that already exists can become a platform administrator
([Promote an existing account](../console/security.md)). The console sends the link by
e-mail; without platform e-mail, run it from the host:

```bash
docker compose run --rm bootstrap-admin promote -email=person@example.com -role=ops_admin -reason="On-call operator"
```

It prints a link once, valid for 72 hours. The person opens it on the main site and accepts
with their own sign-in and a code from their authenticator app; the account must have a
confirmed e-mail and two-step sign-in on. A break-glass administrator is always a separate
account.

## Sign-up and more organizations

`SIGNUP_MODE` is the installation's sign-up ceiling. The default,
`disabled`, suits a self-hosted install where the operator decides which
organizations exist: nobody signs up on their own, and only a platform
administrator creates further organizations in the platform console
([Create an organization](#create-an-organization)). `domain` lets people with an address on an
organization's verified domain sign up and join it; `open` lets anyone sign up
and create an organization (a hosted service). `domain` and `open` need the
platform e-mail. The old `TENANT_CREATION_MODE` variable is gone and stops the
API from starting while it is set. See
[Sign-up and invitations](../identity/sign-up-and-invitations.md#creating-organizations)
for both layers, the limits and the CAPTCHA rules.

![The Organizations list of the platform console]({{ site.baseurl }}/assets/images/user-guide/admin-organizations.png)
*Figure: Platform console, Organizations: every organization of the installation.*

Users never sign up on their own by default: accounts come from an organization
owner or administrator (direct creation or invitation) or from the
organization's SSO. See
[Sign-up and invitations](../identity/sign-up-and-invitations.md).
