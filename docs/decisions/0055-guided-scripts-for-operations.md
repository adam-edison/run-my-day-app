# DR-0055: Guided Scripts for Operations

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context

Running Run My Day includes many operations, in self-hosting and in the hosted version:

- Install: the settings file, the encryption key for Google tokens (DR-0029), and the age key pair for backups (DR-0027).
- Google Cloud project setup for calendar reads (DR-0021).
- Tailscale Serve and Funnel setup (DR-0025).
- Updates, with a dump and migrations (DR-0054).
- Restoring an encrypted dump (DR-0027).

Each operation has several steps, and a missed step can lose data or stop the server.

Google's SRE book calls this kind of work toil: manual, repetitive, and automatable. It advises working continually to reduce toil.

A guided script needs a person at a terminal to answer its questions. A self-hoster may deploy to a host that runs containers with no terminal to answer questions.

Self-hosters are expected to be technical.

Immich documents its install as Docker Compose steps: download the Compose file and the example settings file, fill in the settings, and start the containers.

Example: a self-hoster restores the 14:00 dump after a disk failure. Done by hand, the restore needs the roles created first, the dump decrypted with the age private key, and the restore run with the right options.

## Decision

- Every operation has a guided script, as far as the operation allows. The self-hosted install and update are the exceptions.
- A self-hoster installs Run My Day by filling in the settings file and starting the containers with Docker Compose.
- A self-hoster updates Run My Day by changing the pinned version in the settings file, then pulling and starting the new image with Docker Compose.
- The self-hosting guide gives each install and update command, including the commands that create the passwords, the secret, and the age key pair.
- A guided script explains each step, asks for each input it needs, checks the result of each step, and states what to do when a step fails.
- Every operation is documented, and the document gives the script or the commands that run the operation.
- Operations are kept as simple to manage as possible.
- This applies to self-hosting, local hosting, the hosted version, and development.
- A step that a script cannot do, such as creating a Google Cloud project on Google's site, is shown by the script as a numbered instruction. The script waits for the user and then checks the result.

Example: the self-hoster runs the restore script after a disk failure. The script lists the dumps in the backup folder and asks which one to restore. It asks for the age private key, creates the database roles, decrypts the dump, restores the dump, and reports the number of tasks restored.

## Alternatives Considered

Documentation only for every operation, rejected:

- Each operation would be run by hand, step by step, and a missed step can lose data.

Guided install and update scripts for self-hosting, rejected:

- A host that runs containers with no terminal cannot answer the scripts' questions.
- The scripts are code that needs upkeep and tests.

## Rationale

- A script runs the same steps in the same order every time.
- Checks after each step stop an operation before a failed step causes more damage.
- The SRE book advises reducing manual, repetitive work.
- Docker Compose commands work the same in a terminal and on a host that runs containers.
- A restore happens during a recovery, when a person is at a terminal on the server, and a missed restore step can lose data.

## Consequences

- Each new operation needs a script and a document before it is complete, except the self-hosted install and update.
- The scripts are code and need tests.
- The self-hosting guide carries the install and update steps, such as creating the age key pair.

## Assumptions

- Self-hosters are technical enough to fill in a settings file and run Docker Compose commands. Not found in official sources as of 2026-12-05.

## Sources

### [Eliminating Toil | Google SRE book](https://sre.google/sre-book/eliminating-toil/)

Retrieved 2026-11-30.

- Toil is manual, repetitive, automatable work.

  > Toil is the kind of work tied to running a production service that tends to be manual, repetitive, automatable, …

- Toil is reduced continually.

  > We may never be able to eliminate this type of work completely, but we have to continually work toward minimizing it.

### [Docker Compose | Immich](https://docs.immich.app/install/docker-compose)

Retrieved 2026-12-05.

- Immich starts its containers with Docker Compose after the settings are filled in.

  > run the following command to start Immich as a background service:
