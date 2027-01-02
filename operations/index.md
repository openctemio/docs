---
title: Operations
nav_order: 10
has_children: true
permalink: /operations/
---

# Operations

Running an OpenCTEM installation day to day: upgrades, backups, monitoring,
capacity and diagnosis. Installing is covered in [Install](../install/index.md),
settings in [Configuration](../configuration/index.md).

| Page | Covers |
|---|---|
| [Upgrading](upgrade.md) | The upgrade procedure for Compose, the all-in-one image and Helm, release-specific guides, rollback. |
| [Migrating to CTIS 2.0](ctis-2-migration.md) | The move from CTIS 1.x to 2.0 for operators and integrators: upgrade order, automatic data migration, rollback. |
| [Versioning and releases](versioning.md) | Version numbers, the release train, hotfixes, where changes are recorded, the signed release feed that tells the platform about sensor and SDK releases, sensor and chart compatibility. |
| [Backup and restore](backup-restore.md) | What to back up (database, secrets, volumes), tested backup and restore commands, and point-in-time recovery with the Ansible kit. |
| [Air-gapped and controlled supply chain](../install/air-gapped.md) | Taking a release in through your own registry: verifying signatures, SBOMs and provenance, countersigning, deploying by digest, feeds and upgrades without internet access. |
| [Vulnerability and program feeds](feeds.md) | The signed vulnerability and program feeds: pinning the root key, mirrors, air-gapped import. |
| [Monitoring](monitoring.md) | Health endpoints, the console Health page, administrator alerts (e-mail and webhook), Prometheus metrics, the monitoring stack and alerts. |
| [Scaling](scaling.md) | What scales how, and the knobs that matter. |
| [Troubleshooting](troubleshooting.md) | Start-up failures, migrations, sign-in, refused requests, disk. |
| [Diagnose and get support](support.md) | The doctor check, the support bundle and what it holds. |
| [Feed relay, step by step](feed-relay-guide.md) | One recipe per situation for a relay sensor that brings the feed to a platform without internet access. |
| [Set up the vulnerability feed](vulnerability-feed-setup.md) | Getting the signed vulnerability feed onto any platform, including one without internet access: outbound access, a mirror, a bundle folder or a relay sensor. |
| [Log reference](logs.md) | Where each component logs, log formats, request IDs, notable messages. |

## Routine checklist

| How often | Task |
|---|---|
| Daily | Check that backups ran and that alerts are being delivered (the console's System > System health page shows both). |
| Weekly | Review WARN and ERROR volume in the API log; check disk space and offline sensors. |
| Each release | Read the release notes; upgrade the platform, then sensors when the release asks for it. |
| Monthly | Run `./backup.sh verify` (or the Ansible kit's restore drill). Check Monitoring > Software updates for security releases. |
| Quarterly | Test a restore on a separate host; review platform administrators, their security keys and the break-glass account. |
