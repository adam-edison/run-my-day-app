# DR-0097: age Encrypts Each Backup Dump to a Public Key

**Status:** Accepted  
**Date:** 2026-12-09

## Context and Problem Statement

`pg_dump` has no encryption option, so a separate tool encrypts each dump (DR-0027). The backup job runs next to the server, and a stolen server or backup folder must not expose old data. Which tool encrypts each backup dump?

## Considered Options

- age
- GnuPG
- OpenSSL
- restic
- BorgBackup

## Decision Outcome

Chosen option: "age", because it encrypts a file to a public key alone, and it is the most convenient option because the install steps, the image, and the tests already use it.

### Consequences

- Good, because the server stores only the public key, so a stolen server or backup folder cannot open any encrypted backup.
- Bad, because no independent audit of age was found.
- Bad, because far fewer people use age than GnuPG or OpenSSL.
- Bad, because the post-quantum key type rests on an IETF draft.
- Bad, because the choice rests on convenience, so Alpha 2 decides again whether GnuPG replaces age.

## Pros and Cons of the Options

### age

- Good, because it encrypts a file to a public key alone.
- Good, because its key type is a hybrid of ML-KEM-768 and X25519.
- Good, because its format has a written specification, and other programs read the same format.

### GnuPG

- Good, because it encrypts to public keys.
- Good, because many more people use it than age.
- Bad, because its post-quantum encryption in the RFC 9980 format needs an opt-in option.

### OpenSSL

- Good, because many more people use it than age.
- Bad, because its command for encrypting a file needs a recipient certificate, not a public key alone.
- Bad, because the documentation shows no command that encrypts a file to an ML-KEM key.

### restic

- Good, because a later backup saves only the data that changed.
- Bad, because a compromised server exposes the password and every backup.
- Bad, because it stores a repository of pack files, so one backup is not one file that a person can copy or delete.

### BorgBackup

- Good, because it deduplicates data between backups.
- Bad, because it needs its key on the server, so the server can decrypt every backup.
- Bad, because it stores a repository, so one backup is not one file that a person can copy or delete.

## Assumptions

- No independent audit of age exists. Not found in official sources as of 2026-12-09.
- Far fewer people use age than GnuPG or OpenSSL. Not found in official sources as of 2026-12-09.
- No OpenSSL command encrypts a file to an ML-KEM key. Not found in official sources as of 2026-12-09.

## Sources

### [Re: Encryption in pg_dump | PostgreSQL mailing list](https://www.postgresql.org/message-id/20200722185541.GE3899%40momjian.us)

Retrieved 2026-11-30.

- pg_dump has no encryption option, so its output is encrypted by a separate tool.

  > The only way you have is to pipe the output of pg_dump through some encryption tool.

### [age | GitHub](https://github.com/FiloSottile/age)

Retrieved 2026-12-09.

- age has post-quantum keys.

  > Support for post-quantum keys is built into age v1.3.0 and later.

- Another program reads the same format.

  > An alternative interoperable Rust implementation is available at github.com/str4d/rage.

### [age specification | C2SP](https://github.com/C2SP/C2SP/blob/main/age.md)

Retrieved 2026-12-09.

- The post-quantum key type is based on an IETF draft.

  > MLKEM768-X25519 from draft-ietf-hpke-pq-03/filippo.io/hpke-pq.

### [Operational GPG Commands | GnuPG](https://www.gnupg.org/documentation/manuals/gnupg/Operational-GPG-Commands.html)

Retrieved 2026-12-09.

- GnuPG encrypts to public keys.

  > Encrypt data to one or more public keys.

### [GnuPG 2.5.24 announcement | gnupg-announce](https://lists.gnupg.org/pipermail/gnupg-announce/2026q3/000516.html)

Retrieved 2026-12-09.

- GnuPG processes RFC 9980 data structures only with an option.

  > New option --allow-9980 to enable the processing of RFC-9980 specified data structures.

### [openssl-cms | OpenSSL](https://docs.openssl.org/master/man1/openssl-cms/)

Retrieved 2026-12-09.

- CMS encryption uses recipient certificates.

  > Encrypt data for the given recipient certificates.

### [openssl-pkeyutl | OpenSSL](https://docs.openssl.org/master/man1/openssl-pkeyutl/)

Retrieved 2026-12-09.

- ML-KEM keys support key encapsulation only.

  > The ML-KEM algorithms support encapsulation and decapsulation only.

### [Design | restic](https://github.com/restic/restic/blob/master/doc/design.rst)

Retrieved 2026-12-09.

- A compromised host exposes the password and the backups.

  > Capture the password and decrypt backups from the past and in the future

- A later backup saves only the data that changed.

  > For modified files, only modified Blobs have to be saved in a subsequent backup.

- The repository has pack files, not one file for each backup.

  > Files in the `data` directory ("pack files") consist of multiple independently encrypted and authenticated parts.

### [Security | BorgBackup](https://borgbackup.readthedocs.io/en/stable/internals/security.html)

Retrieved 2026-12-09.

- Borg needs the key in plain on the backing-up machine.

  > Borg cannot secure the key material while it is running, because the keys are needed in plain to decrypt/encrypt repository objects.

### [borg init | BorgBackup](https://borgbackup.readthedocs.io/en/stable/usage/init.html)

Retrieved 2026-12-09.

- A repository is a directory of deduplicated data from many archives.

  > A repository is a filesystem directory containing the deduplicated data from zero or more archives.
