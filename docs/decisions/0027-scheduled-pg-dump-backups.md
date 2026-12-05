# DR-0027: Scheduled pg_dump Backups

**Status:** Accepted  
**Date:** 2026-11-28  
**Revised:** 2026-12-05

## Context

The self-hosted Postgres database must be backed up, and a restore must be tested.

Postgres on the server stores all data, including the activity log and metric entries older than 90 days. Devices do not keep that older data.

Postgres runs in a Docker Compose container.

The PostgreSQL docs state that databases should be backed up regularly. The docs describe three approaches: SQL dump, file-level backup, and continuous archiving.

Immich's server writes its own scheduled database dumps to a backups folder on the host.

Example: on a self-hosted Mac mini, a dump runs at 17:00. The disk fails at 17:40. The edits from those 40 minutes that no device still has are lost.

## Decision

- The server writes a custom-format `pg_dump` every hour in local hosting and self-hosting.
- The server writes a custom-format `pg_dump` every day in the hosted version.
- Local hosting and self-hosting keep the last 24 hourly, 7 daily, and 4 weekly dumps. Older dumps are deleted.
- In local hosting and self-hosting, each dump is written to a folder the user chooses, such as a second disk or a folder that a sync app copies to cloud storage.
- In the hosted version, each dump is kept in the hosting provider's storage, off the server machine.
- Restores use `pg_restore`.
- After each dump, the server checks that the file exists, is not empty, and that `pg_restore` can read its table of contents.
- After the check, the server encrypts the dump with age to a public key, then deletes the unencrypted file. This applies in every hosting option.
- The person who runs the server creates the age key pair with a documented command before the first start. The server stores only the public key.
- In local hosting and self-hosting, the user saves the private key in a password manager. In the hosted version, the operator keeps the private key.
- A restore decrypts the dump with the private key, then runs `pg_restore`.
- The server reports an error when a dump check fails, or when no new dump exists for 2 hours in local hosting and self-hosting.
- The restore steps, including creating the database roles first, are documented.

Example: at 14:00 the server on a Mac mini writes a custom-format dump to a Dropbox folder. `pg_restore` reads the dump's table of contents. The server encrypts the dump and deletes the unencrypted file. Dropbox copies the encrypted file to the cloud. At 16:00 the disk is full and no dump has been written since 14:00. The server reports an error.

## Alternatives Considered

Continuous archiving (WAL archiving) with point-in-time recovery, rejected:

- It is more complex to run than a dump.
- It restores only the whole database cluster.

Built-in upload to S3-compatible storage in local hosting and self-hosting, rejected:

- Each user would need a storage account and keys.

A separate scheduled backup container, rejected:

- The container is another service to run, configure, and explain.

Copying the Docker volume's files, rejected:

- A file-level backup restores only the whole cluster.
- The PostgreSQL docs list it as a separate approach with its own conditions.

## Rationale

- A dump is a consistent snapshot and does not block normal use.
- Custom format is compressed and allows restoring single tables.
- A dump loads into newer Postgres versions. The same dump also serves major upgrades.

## Consequences

- Changes since the last dump are lost. Devices keep 90 days of the activity log and metric entries, and the outbox. Some recent changes could sync again from the devices.
- `pg_dump` does not include roles. `pg_dumpall` covers roles.
- Roles must exist before a restore.
- A dump folder on the same disk as the database is lost with that disk. The user must choose a folder elsewhere.
- The dump check does not restore the data. A full restore is not tested automatically.
- When the private key is lost, every encrypted dump is unusable.
- A breach of the cloud storage that receives the dumps exposes only encrypted files.
- pg_dump has no encryption option, so the dump is encrypted by a separate tool.

## Assumptions

- A dump is usable for a restore when `pg_restore` can read its table of contents. Not found in official sources as of 2026-11-28.

## Sources

### [Chapter 25. Backup and Restore | PostgreSQL](https://www.postgresql.org/docs/current/backup.html)

Retrieved 2026-11-27.

- Databases should be backed up regularly.

  > As with everything that contains valuable data, PostgreSQL databases should be backed up regularly.

- There are three approaches.

  > There are three fundamentally different approaches to backing up PostgreSQL data: …

### [SQL Dump | PostgreSQL](https://www.postgresql.org/docs/current/backup-dump.html)

Retrieved 2026-11-27.

- A dump is a consistent snapshot.

  > Dumps created by pg_dump are internally consistent, meaning, the dump represents a snapshot of the database at the time pg_dump began running.

- A dump does not block other work.

  > pg_dump does not block other operations on the database while it is working.

- Custom format allows restoring selected tables.

  > it has the added advantage that tables can be restored selectively.

- Custom format is restored with `pg_restore`.

  > A custom-format dump is not a script for psql, but instead must be restored with pg_restore …

- Roles must exist before a restore.

  > Before restoring an SQL dump, all the users who own objects or were granted permissions on objects in the dumped database must already exist.

### [pg_dump | PostgreSQL](https://www.postgresql.org/docs/current/app-pgdump.html)

Retrieved 2026-11-27.

- Roles need `pg_dumpall`.

  > To export an entire cluster, or to export global objects that are common to all databases in a cluster (such as roles and tablespaces), use …

- A dump loads into newer versions.

  > the output of pg_dump can be expected to load into PostgreSQL server versions newer than pg_dump's version.

### [Continuous Archiving and Point-in-Time Recovery | PostgreSQL](https://www.postgresql.org/docs/current/continuous-archiving.html)

Retrieved 2026-11-27.

- Point-in-time recovery is supported.

  > it is possible to restore the database to its state at any time since your base backup was taken.

- It is more complex to run.

  > This approach is more complex to administer than either of the previous approaches …

- It restores only a whole cluster.

  > this method can only support restoration of an entire database cluster, not a subset.

### [Backup and Restore | Immich](https://docs.immich.app/administration/backup-and-restore)

Retrieved 2026-12-05.

- Immich's server writes its own database dumps.

  > Immich automatically creates database backups for disaster-recovery purposes.

- The dumps go to a backups folder on the host.

  > These backups are stored in `UPLOAD_LOCATION/backups`

### [age | GitHub](https://github.com/FiloSottile/age)

Retrieved 2026-11-30.

- age is a file encryption tool.

  > age is a simple, modern and secure file encryption tool, format, and Go library.

- age encrypts a file to a public key.

  > RECIPIENT can be an age public key generated by age-keygen ("age1...")

- age decrypts with a file of secret keys.

  > Identity files contain one or more secret keys

### [Re: Encryption in pg_dump | PostgreSQL mailing list](https://www.postgresql.org/message-id/20200722185541.GE3899%40momjian.us)

Retrieved 2026-11-30.

- pg_dump has no encryption option, so its output is encrypted by a separate tool.

  > The only way you have is to pipe the output of pg_dump through some encryption tool.
