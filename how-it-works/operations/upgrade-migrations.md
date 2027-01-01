---
title: Upgrade and migrations
parent: Operations flows
grand_parent: How it works
nav_order: 2
description: How an upgrade applies database migrations safely, in which order, and how to roll back.
---

# Upgrade and migrations
{: .no_toc }

An upgrade replaces the images and applies the new release's database
migrations before the new API starts. Migrations only add to the schema in a
normal release (expand), and old structures are removed in a later release
(contract), so the previous API keeps working on the newer schema and a
rollback does not need the database to go back.

1. TOC
{:toc}

## The flow

```mermaid
sequenceDiagram
    autonumber
    actor O as Operator
    box Your server
    participant K as Installer or Compose
    participant M as openctem-migrate
    participant DB as PostgreSQL
    participant A as New API
    end
    O->>K: back up, then upgrade to the new version
    K->>M: run up as the schema owner
    M->>DB: take the migration lock, wait up to 15 seconds
    M->>DB: list every shipped migration not yet applied, lowest first
    loop each pending migration
        M->>DB: run the file, wait up to 16 minutes for a busy table, record it applied
    end
    alt a migration fails
        M-->>K: exits, the message says whether anything was applied
        K->>K: Ansible starts the previous release without its migration job
    else all applied
        M-->>K: done
        K->>A: start the new API
        A->>DB: schema up to date and not dirty?
        A-->>O: running
    end
```

1. Back up first. The Ansible kit refuses to upgrade when its pre-upgrade
   backup fails.
2. One runner at a time: the others wait for the lock. With the all-in-one
   image several replicas can start at once, and only one migrates.
3. Every shipped migration that the database has not applied runs, even
   one with a lower number than the newest applied.
4. When PostgreSQL rolled the failed migration back completely, the database
   stays clean: fix the cause and run the upgrade again. When a part may have
   been applied, the schema is marked dirty. The next run then refuses until an
   operator clears the mark with `openctem-migrate force`. The error message
   names the commands.
5. The API checks the schema at start and refuses a missing migration or a
   dirty schema. A newer schema than the API knows is fine.

### Rolling back

```mermaid
flowchart TD
    F["New release misbehaves"] --> Q{"Normal release, expand only?"}
    Q -- "yes" --> R["Roll back the API image only. Keep the database as it is"]
    Q -- "no, the release notes say a restore is needed" --> B["Restore the pre-upgrade backup"]
    R --> N["Never run the old migrations image against the newer database: it refuses"]
```

Removing or renaming a column, or making it required, needs an explicit
override in the change. The project's CI refuses such a migration otherwise,
and also checks that a fresh install and an upgrade give the same schema.

## When something fails

| What happens | What you see | What to do |
|---|---|---|
| Another runner holds the lock | `openctem-migrate` waits, then times out | Wait for the other runner, then retry. |
| A table is busy | The output names the table and the sessions that hold it, and tries for 16 minutes | Let that work finish, then run the upgrade again. The database is not marked dirty. |
| A migration failed | The error of the migration, and a dirty mark when a part may have been applied | Fix the cause and run `up` again. With a dirty mark, first follow the commands in the message. |
| The database is older than the supported baseline | The runner refuses | Upgrade through an older release first. |
| Helm first install | API pods restart until the migration Job ends | Nothing. They settle by themselves. |

## Security

- **Least privilege.** Only the migration step has the schema owner's
  password. The API cannot change the schema.
- **Integrity.** Applied migrations are recorded in a table that only the
  owner can change.

## Related

- [Upgrading](../../operations/upgrade.md)
- [Versioning](../../operations/versioning.md)
- [Backup and restore flow](backup-restore.md)
