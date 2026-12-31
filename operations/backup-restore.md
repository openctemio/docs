---
title: Backup and restore
parent: Operations
nav_order: 4
---

# Backup and restore
{: .no_toc }

See how it works: [Backup and restore flow](../how-it-works/operations/backup-restore.md).

1. TOC
{:toc}

---

## What to back up

{: .warning }
If your installation uses a database outside the Compose file (`DB_HOST`): from v0.38.4 `backup.sh` saves and restores that
database. In v0.38.3 and older it saved the unused bundled database and reported success, so **those backups hold no data**.
Upgrade, then take a new backup.

| What | Where | Why |
|---|---|---|
| The database | PostgreSQL database `openctem` (`DB_NAME`) | Everything: organizations, users, assets, findings, scans, audit logs, integrations. |
| The secrets | `.env` (Compose), the env file (all-in-one), or the Kubernetes Secrets | `APP_ENCRYPTION_KEY` decrypts the credentials stored in the database (integration tokens, SMTP passwords, identity-provider secrets). A database backup without it restores everything except those credentials. `AUTH_JWT_SECRET` keeps sessions valid. `FINGERPRINT_KEY` keys the identity of every secret finding: after a restore with a different value, a secret seen again opens a second finding. |
| Attachments and the sensor CA | `api-data` volume (Compose), `/data` (all-in-one), the attachments volume or bucket (Helm) | Uploaded files, finding evidence, report templates and stored reports, and the sensor CA (`SENSOR_MTLS_CA_DIR`, `data/sensor-ca`) that signs sensor certificates. Not in the database. Without the sensor CA a new one is created and every sensor must be enrolled again. |
| Gateway data | `gateway-data` volume (Compose), `/data` (all-in-one) | The internal CA's private key (TLS mode `internal`) and ACME account. Without it a new CA is created and sensors stop trusting the gateway. |
| Job signer volumes | `signer-keys` and `signer-state` (Compose; the job signer is part of the base Compose file) | The key that signs sensor jobs and its sequence state. Losing `signer-state` lets sequence numbers repeat. |
| Bundled sensor identity | `sensor-data` volume (Compose, with `docker-compose.sensor.yml`) | The enrolled identity of the bundled sensor. `backup.sh` does not copy it: back it up like a credential, or enrol the sensor again after a loss. |
| Tenable.sc connector | `tenable-connector-data` volume (Compose, with `docker-compose.tenable-connector.yml`) | The connector's identity and queued results. `backup.sh` does not copy it: back it up like a credential. |
| Audit archives | The file storage provider, namespace `audit-archive` | Archived audit-log entries, which are deleted from the database after archiving. They are the only copy: back up the file storage like the database. |
| Administrators' audit copy | A `file:///` copy of the platform administrators' audit log that a release before v0.22.0 wrote, if you configured one | Releases from v0.22.0 write no such copy and delete none. Keep the existing file with your backups for as long as you need it as evidence. See [Audit logs](../security/audit-log.md#the-administrators-audit-log). |

The platform console keeps no state of its own: its sessions, administrators and
settings are in the database, so the database backup covers it.

Feed files that sensors relayed to the platform (feed delivery mode relay, see
[Feeds](feeds.md)) are in the database table `feed_relay_files`. They are
downloaded again on the next round, so a backup may skip that table's data.

Redis holds caches, rate-limit counters and queued background jobs. It does not
need a backup; restarting with an empty Redis loses only queued work.

Store backups off the host and encrypted, and test a restore regularly. Where
you can, keep the secrets separate from the database dumps: a dump together with
`APP_ENCRYPTION_KEY` gives back every stored credential.

## Recovery kit

A database backup is only half of a restore: without `APP_ENCRYPTION_KEY`, the
job signer's key and the certificate authorities, the restored platform cannot
read its stored credentials and every sensor must be paired again. The recovery
kit keeps those in **one file**, encrypted with [age](https://age-encryption.org)
(a passphrase, scrypt), so it can be stored off the server next to nothing else.
This section is about the Docker Compose install, from v0.35.2. The Ansible kit writes
one too ([Install with Ansible](../install/ansible.md#recovery-kit)). Kubernetes (Helm) and the
all-in-one image do not write a kit yet: back up their secret and volumes as
their guides say.

| In the kit | Why |
|---|---|
| `.env` | `APP_ENCRYPTION_KEY`, `FINGERPRINT_KEY`, the database and Redis passwords and every other setting |
| The job signer's key | Paired sensors accept jobs signed by this key only |
| The internal CA root (TLS mode `internal`) and the sensor CA | Sensors pin them |
| `backup-secrets/cipher_pass` | The key of the encrypted off-host backups |
| A manifest | When and for which host and release it was made, a SHA-256 of every file, a check value of each key, and a 6-character check code |

The kit is never written in clear (mode 0600, under a temporary name until it
is complete, never over an existing file), the passphrase (at least 12
characters) is read at the terminal or from a file and never appears on a
command line or in a log, and nothing is sent anywhere. The kit is a standard
age file: `age -d kit.age | tar -x` opens it without OpenCTEM. Keep the kit off
the server and the passphrase apart from it: whoever has both can read every
stored credential.

**Make one.** The [one-command install](../install/docker-compose.md#one-command-install)
writes it. An installation made before v0.35.2 makes its first kit after the
upgrade (the published images of v0.32.0 to v0.35.1 did not have the command), and every installation makes a new one after any key change (encryption
key rotation, a new signer key, a changed password, a new `cipher_pass`), in the
deployment directory:

```bash
./openctem recovery-kit create [--out FILE] [--passphrase-file FILE]
```

**Restore drill.** Run it after every new kit and with the monthly backup drill:

```bash
./openctem recovery-kit verify /path/to/openctem-recovery-kit.age
```

It opens the kit, checks every file against the manifest, and compares each
piece with this installation: the encryption and fingerprint keys with `.env`
and with the running API (by check values; no key is printed), the other
secrets of `.env`, the signer key and the certificate authorities. It prints
PASS or the piece that is missing or differs. Exit status 0 is a pass; 1 names
the piece that is missing or differs (make a new kit); 2 means the kit does not
open (a wrong passphrase) or was changed or cut short.

**Open it on a new host.** `./openctem recovery-kit extract <kit> <new directory>`
verifies the API image's signature and unpacks the kit in a container with no
network (see [Restoring to a new host](#restoring-to-a-new-host)).

## Back up (Docker Compose)

`backup.sh` backs up a running Compose stack. Run it in the directory you installed from (the
bundle's directory, or `{{ site.data.versions.backend_dir }}/deploy` of your checkout):

```bash
./backup.sh            # back up now
./backup.sh verify     # prove the newest backup restores
```

Each run writes one directory, `backups/<UTC time>/` (directory mode `0700`,
files `0600`):

| File | Holds |
|---|---|
| `openctem.dump` | `pg_dump -Fc` of the database, taken while the platform runs and checked with `pg_restore --list`. |
| `api-data.tar.gz` | The `api-data` volume: uploaded attachments, finding evidence and the sensor CA. |
| `gateway-data.tar.gz` | The `gateway-data` volume: certificates, the ACME account and the internal CA. |
| `signer-keys.tar.gz`, `signer-state.tar.gz` | The job-signer volumes (skipped when they do not exist). |
| `env.tar.gz` | A copy of `.env`, with every secret. |
| `VERSION` | The `OPENCTEM_VERSION` of the stack that was backed up. |

Because a backup holds `.env`, and with it `APP_ENCRYPTION_KEY`, it is as
sensitive as the database plus every stored credential. Backups land on the same
host, so they protect against a bad upgrade or deleted data, not against losing
the host: copy the backup directory elsewhere.

### Encrypt the backups

**With a passphrase (from v0.36.4).** Encryption is an option and off at first. The
installer asks once ("Encrypt backups with this passphrase?"); unattended, pass
`--encrypt-backups` with `--recovery-passphrase-file`. Or turn it on later, in the
deployment directory:

```bash
./openctem backup-encryption on      # asks for a passphrase of at least 12 characters
./openctem backup-encryption status
./openctem backup-encryption off
```

- The host needs no extra tool. A restore needs the backup and the passphrase,
  nothing else.
- **Without the passphrase an encrypted backup cannot be restored**, and nobody can
  reset it. The recovery kit does not hold it. Using the kit's passphrase is
  simplest.
- It applies to new backups. Backups made before a change stay as they are and
  restore as before: after a new passphrase, an older backup opens with the old one.
- `verify` and `restore` recognise both kinds and ask for the passphrase, or read
  the first line of a file with `--passphrase-file FILE`. A wrong passphrase or a
  damaged volume archive is refused before any service stops.
- Each run says in one line whether the backups are encrypted. While encryption is
  on, a backup that cannot be encrypted fails; it is never written plain.

**With a key of your own.** This wins over the option above. Set
`BACKUP_AGE_RECIPIENT` to an [age](https://age-encryption.org) public key
(`age1...`) or to the path of a recipients file, and every file except `VERSION`
is written as `<name>.age`, encrypted as it is produced, so no plain copy reaches
the disk, even when a run fails. Keep the private key off the host. The `age`
command must be installed on the host. `verify` and `restore` need the identity
file: set `BACKUP_AGE_IDENTITY` to its path.

Settings, as environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `BACKUP_DIR` | `./backups` | Where backups are written. |
| `KEEP` | `14` | How many backups are kept; older ones are deleted after a successful run. |
| `BACKUP_AGE_RECIPIENT` | unset | The age public key or recipients file the backup is encrypted to. |
| `BACKUP_AGE_IDENTITY` | unset | The age identity file `verify` and `restore` decrypt with. |
| `BACKUP_STATUS_DIR` | `./backup-status` | Where the status file (`openctem_backup.prom`) is written. The API container mounts it read-only and the console's Health page shows the last backup from it. |
| `METRICS_TEXTFILE_DIR` | unset | A node-exporter textfile directory. When set, each run also writes `openctem_backup.prom` (`openctem_backup_last_exit_code`, `openctem_backup_last_success_timestamp_seconds`) there, which the `BackupStale` and `BackupFailed` alerts of the [monitoring stack](monitoring.md) read. |

`COMPOSE_FILE` and `COMPOSE_PROJECT_NAME` work as for `docker compose`. Schedule a
daily run with cron or a systemd timer, for example:

```bash
# /etc/cron.d/openctem-backup (one line; the path is your install directory)
15 2 * * * root BACKUP_AGE_RECIPIENT=age1... BACKUP_DIR=/var/backups/openctem METRICS_TEXTFILE_DIR=/var/lib/node_exporter/textfile /opt/openctem/{{ site.data.versions.backend_dir }}/deploy/backup.sh >> /var/log/openctem-backup.log 2>&1
```

A `BACKUP_DIR` outside the install directory survives an upgrade that moves the install to a new
directory. After such an upgrade, change the path of `backup.sh` in the schedule.

`./backup.sh verify [<dir>]` restores the newest backup (or the one given) into
a throwaway PostgreSQL container with no network, compares the row count of
every table with the running database (rows written since the backup show as
differences, which is expected), and checks that the volume archives are
readable. For a backup encrypted to your own key it needs `BACKUP_AGE_IDENTITY`; for one
encrypted with a passphrase it asks for it. Run it at least monthly.

From v0.36.4 every failed run is recorded as failed, also one that ends on an unreadable
database dump, a backup directory that cannot be made, an old backup that cannot be
removed, or a stop from outside. The console's Health page and the alert show it.

### Managed PostgreSQL and Kubernetes

Use your provider's snapshots or point-in-time recovery, or run `pg_dump -Fc`
against the database as a role that can read every table (the superuser or the
schema owner, `openctem_migrator`). Back up the attachments volume or bucket and
the Secrets that hold `APP_ENCRYPTION_KEY` and `AUTH_JWT_SECRET` the same way.

## Restore (Docker Compose)

Restore into the same release that made the backup, or an older backup into a
newer release (the migrations then bring the schema forward). Never restore a
newer dump into an older release. `restore` warns when the backup's `VERSION`
differs from the running `OPENCTEM_VERSION`.

```bash
./backup.sh restore backups/20261008T021500Z --yes
```

For a backup encrypted with a passphrase the script asks for it, or takes
`--passphrase-file FILE` (from v0.36.4).

Without `--yes` it refuses. It stops `gateway`, `web`, `console`, `api` and, when it runs, the job `signer` (so nobody signs in to the platform
console or the organization site while the database is replaced), restores the
database (into a new database that is swapped in once the restore has
succeeded, so a broken dump leaves the running database unchanged). From v0.38.3 it first runs `db-check` on the restored copy and refuses a backup of a newer release, with the running database unchanged. It then re-runs the `db-roles` job so the
least-privilege roles get their grants on the restored schema, replaces the
contents of the `api-data`, `gateway-data`, `signer-keys` and `signer-state` volumes
(those present in the backup), and starts the stack
again (migrations run first). It does not touch `.env`: unpack the backed-up
`env.tar.gz` (`tar -xzf`, after decrypting it) yourself if the secrets changed since
the backup.

The database that was running is kept as `<DB_NAME>_pre_restore_<UTC time>`, and
the restore prints the command that drops it. Until you drop it the host holds
two copies of the database, so a restore needs that much free disk space.
`DB_NAME` and `DB_SUPERUSER` must be plain names (letters, digits and `_`).
This swap is what lets a restore work on a database with partitioned tables.

Then check `docker compose ps`, `curl https://<host>/health`, sign in, and look
for `permission denied` errors in the API log.

### Restoring to a new host

1. Set up the stack as in [Docker Compose](../install/docker-compose.md), at the
   backup's `OPENCTEM_VERSION`, but put the `.env` from the [recovery kit](#recovery-kit)
   (`./openctem recovery-kit extract <kit> <new directory>`, then copy `env/.env`
   and `backup-secrets/cipher_pass`) or from the backed-up `env.tar.gz` in place
   instead of generating new secrets. A new `APP_ENCRYPTION_KEY` leaves the
   restored credentials unreadable. The kit also holds the signer key and the
   certificate authorities; the
   [restore steps](https://github.com/openctemio/openctem/blob/develop/server/docs/deployment/recovery-kit.md#restore-on-a-new-host)
   put them back into their volumes when there is no `backup.sh` archive.
2. Start it once (`docker compose up -d`) so the volumes and the database exist.
3. Copy the backup directory to the new host and run
   `./backup.sh restore <dir> --yes`.
4. With a recovery kit, run the drill against the restored stack
   (`./openctem recovery-kit verify <kit>`) and delete the unpacked directory.

### Outside Compose

The same order applies to any PostgreSQL: restore as a superuser into an empty
database with `--no-owner --no-privileges`, then run
[`least-privilege-roles.sql`](https://github.com/openctemio/openctem/blob/develop/server/deploy/postgres/least-privilege-roles.sql)
again to give the schema to `openctem_migrator` and the grants to
`openctem_app`, then start the platform. If you run the console database role
(`DB_ADMIN_USER`), pass `admin_user` and `admin_password` to the script as well, or the
console tables (including `admin_approvals`, the four-eyes approvals) keep the
application role's grants. See the
[database roles guide](https://github.com/openctemio/openctem/blob/develop/server/docs/deployment/database-roles.md).

## Off-host backups and point-in-time recovery (Docker Compose)

The nightly `backup.sh` dump loses up to a day of data and stays on the host. The optional
overlay `docker-compose.backup.yml` adds [pgBackRest](https://pgbackrest.org) to the bundled
PostgreSQL: every finished WAL segment is archived, a full backup is taken weekly and a
differential one daily, all encrypted with AES-256 on the host before upload. The target is
S3-compatible storage, an SFTP host or a local path (`BACKUP_TARGET=s3`, `sftp` or `local`). It is
off by default, covers the database only (keep running `backup.sh` for the volumes and `.env`),
and enabling archiving restarts PostgreSQL once.

```bash
cd {{ site.data.versions.backend_dir }}/deploy
install -d -m 0700 backup-secrets
# only when it does not exist yet (the installer creates it); then copy it off this host
[ -s backup-secrets/cipher_pass ] || openssl rand -base64 32 | tr -d '\n' > backup-secrets/cipher_pass
docker compose -f docker-compose.yml -f docker-compose.backup.yml up -d --build
```

On an install made with `install.sh`, add `:docker-compose.backup.yml` to `COMPOSE_FILE` in `.env`
instead and run `docker compose up -d --build`.

The credentials are files under `backup-secrets/` (`cipher_pass` always; `s3_access_key` and
`s3_secret_key` for S3; `sftp_private_key` for SFTP), never environment variables. Losing
`cipher_pass` makes every backup unreadable. Retention is `BACKUP_RETENTION_FULL` (4) and
`BACKUP_RETENTION_DIFF` (7). The full guide, with the settings, the per-provider policies, restore
(`docker compose run --rm --no-deps backup restore --delta`) and the monthly drill, is
[backup-and-restore.md](https://github.com/openctemio/openctem/blob/develop/server/docs/deployment/backup-and-restore.md)
in the openctem repository.

## Point-in-time recovery (Ansible kit)

The nightly backup loses up to a day of data. The [Ansible kit](../install/ansible.md)
can also ship every finished WAL segment, encrypted, to an S3-compatible bucket, plus a
weekly base backup, and recover the database to a chosen time. It is **off by default**,
covers the database only (uploaded files and secrets stay in the nightly backup), and
needs a bucket and an access key that only you can provide. The full procedure is
[`docs/BACKUP-PITR.md`](https://github.com/openctemio/openctem-ansible/blob/main/docs/BACKUP-PITR.md)
in the kit.

| Variable | Default | Meaning |
|---|---|---|
| `openctem_wal_archive` | `false` | Turns archiving on (inventory). Postgres needs one restart for `archive_mode`. |
| `openctem_wal_archive_timeout` | `300` | Seconds after which a busy database closes a WAL segment. With the upload interval this bounds the loss: about 6 minutes. |
| `openctem_wal_spool_dir` | `/var/lib/openctem-wal-spool` | Where finished segments wait for upload (root only). |
| `backup_age_recipient` | empty | The age public key everything in the bucket is encrypted to. The private key stays off the host; losing it makes the archive unreadable. |
| `backup_wal_target` | `s3` | Where the archive goes: `s3` (any S3-compatible service) or `sftp` (another host). The remote in `backup_wal_remote_conf` must be of the same type. |
| `backup_wal_bucket` | empty | The bucket (`s3`) or the directory on the SFTP host (`sftp`). |
| `backup_wal_sftp_known_hosts`, `backup_wal_sftp_key` | in the secrets directory | `sftp` only: you place the pinned host key file and the private key on the server; the archive is never sent to an unverified host. |
| `backup_wal_require_append_only` | `true` | The play writes a probe object and tries to delete it, and stops when the delete works: the host's credential must not be able to delete. |
| `backup_wal_prune` | `false` | `true` lets the weekly base backup delete old backups and WAL from the host, which needs a credential that can delete. Default: the bucket's lifecycle rule prunes. |
| `backup_wal_prefix` | the project name | A path inside the bucket. |
| `backup_wal_remote_conf` | `/opt/openctem/secrets/backup_remote.conf` | rclone remote (`[openctem-backup]`, of type `s3` or `sftp`) with the access key. You place it on the server, owner root, mode `0400` or `0600`; it never goes in the inventory. |
| `backup_wal_retention_days` | `14` | Window in which you can recover to a time. Older base backups and WAL are deleted, except the newest base backup before the window. |
| `backup_basebackup_on_calendar` | `Sun *-*-* 02:30:00` | When the weekly base backup runs. |
| `backup_wal_ship_interval` | `1min` | How often segments are uploaded. |
| `monitoring_wal_lag_minutes` | `15` | The monitor alerts when the oldest segment waiting for upload is older than this. |
| `monitoring_wal_spool_max_mb` | `2048` | Alert when the spool is larger than this. |
| `monitoring_basebackup_max_age_days` | `8` | Alert when the newest base backup is older. |
| `monitoring_webhook_url` | empty | Where the monitor sends alerts; without it they only reach the journal. |

Turn it on in this order, so the spool never fills the disk without an uploader
(`$INV` is your inventory):

```bash
ansible-playbook -i $INV playbooks/55-backup.yml -K -e apply_backup=true -e openctem_wal_archive=true
ansible-playbook -i $INV playbooks/50-openctem.yml -K -e apply_openctem=true -e openctem_wal_archive=true
ansible-playbook -i $INV playbooks/55-backup.yml -K -e apply_backup=true -e openctem_wal_archive=true
```

Recover to a time just before the damage (UTC; `latest` replays the whole archive). Bring the
age identity file to the server for the duration only:

```bash
sudo openctem-restore --pitr "2026-10-18 14:02:00 UTC" /root/pitr.key --yes --allowed-signers=/root/allowed_signers
sudo rm -f /root/pitr.key
```

The command recovers a throwaway Postgres without network first and replaces the live database
only with the recovered dump, so a failure before that point leaves the stack untouched. Data
written after the target is gone. If a release upgrade ran between the target and now, the
recovered schema is the older one: roll back the release or rerun the openctem play so the
migrations run again. Rehearse monthly with `sudo openctem-restore-drill --pitr latest
/root/drill.key`, which prints how long the recovery took.

Erased personal data stays in the bucket until it ages out of `backup_wal_retention_days`; say
so in your privacy policy.

#### Administrators' audit copy

A release before v0.22.0 that ran with `openctem_admin_audit_sink: file` wrote a copy of the
administrators' audit log to `openctem_admin_audit_sink_dir` (default
`/opt/openctem/admin-audit`). Releases from v0.22.0 write no such copy, and nothing deletes the
existing one: while the directory exists, `openctem-backup` archives it as
`admin-audit.tar.gz`, so it leaves the host with the encrypted backups. Restore it with
`tar -xzf` into the directory.

## Rotating the encryption key

Rotating `APP_ENCRYPTION_KEY` re-encrypts the stored credentials with a tool
and keeps the old key in `APP_ENCRYPTION_KEY_PREVIOUS` during the change. Follow
[encryption-key-rotation.md](https://github.com/openctemio/openctem/blob/develop/server/docs/deployment/encryption-key-rotation.md),
and take a backup (with the old key) first. Afterwards make and verify a new
[recovery kit](#recovery-kit): the old one holds the old key.

Before v0.36.4 the tool refused to rotate, and wrote nothing, while the database held
a rule source credential, a scan proxy sign-in, a bug bounty program token, an SSO
change waiting for approval or an invitation e-mail not sent yet. From v0.36.4 it
re-encrypts these too.

From v0.32.0, `rekey -apply` refuses (exit 4, nothing written) while a sensor
that is not revoked holds a content or template signing key derived from
`APP_ENCRYPTION_KEY` and `APP_CONTENT_SIGNING_KEY` or `APP_TEMPLATE_SIGNING_KEY`
is unset: those keys would change with the rotation, and paired sensors would
stop accepting content packs and custom templates. The dry run lists the same
keys. Before the rotation, run `rekey -write-signing-keys DIR` (it writes the
values the current key derives into mode-600 files, never printed, no database
needed) and set them as `APP_CONTENT_SIGNING_KEY` and `APP_TEMPLATE_SIGNING_KEY`:
the keys then stay the same and sensors notice nothing. `-accept-sensor-re-pair`
rotates anyway when every listed sensor will be paired again. The sensor pairing
key still follows the encryption key: paired sensors keep working, but pairing
requests in progress start again, and `SENSOR_PLATFORM_KEY` must be updated
where it is set.
