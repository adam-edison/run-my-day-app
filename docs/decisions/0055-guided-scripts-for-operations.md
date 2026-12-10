# DR-0055: Guided Scripts for Operations

**Status:** Accepted  
**Date:** 2026-11-30  
**Revised:** 2026-12-05

## Context and Problem Statement

Self-hosting, local hosting, the hosted version, and development each have operations with several steps, and a missed step can lose data or stop the server. A guided script explains each step, asks for each input, checks each result, and needs a person at a terminal to answer its questions. How does a person carry out each operation?

## Considered Options

- A guided script for each operation, except the self-hosted install and update
- A guided script for every operation
- Documentation only

## Decision Outcome

Chosen option: "A guided script for each operation, except the self-hosted install and update", because a script checks each step, and the self-hosted install and update must also work on a host that has no terminal.

### Consequences

- Good, because a script runs the same steps in the same order every time.
- Good, because a check after each step stops an operation before a failed step causes more damage.
- Good, because the self-hosted install and update, as Docker Compose commands in the self-hosting guide, work the same in a terminal and on a host that runs containers.
- Bad, because each new operation needs a script and a document before it is complete, except the self-hosted install and update.
- Bad, because the scripts are code and need tests.

## Pros and Cons of the Options

### A guided script for each operation, except the self-hosted install and update

- Good, because Google's SRE book calls manual, repetitive, automatable work toil, and advises working continually to reduce toil.
- Good, because Immich documents its install the same way: download the Compose file and the example settings file, fill in the settings, and start the containers.
- Good, because a restore happens during a recovery, when a person is at a terminal on the server.
- Bad, because the self-hoster must be able to fill in a settings file and run Docker Compose commands.

### A guided script for every operation

- Bad, because a host that runs containers with no terminal cannot answer the install and update scripts' questions.
- Bad, because the install and update scripts are code that needs upkeep and tests.

### Documentation only

- Bad, because each operation would be run by hand, step by step, and a missed step can lose data.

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
