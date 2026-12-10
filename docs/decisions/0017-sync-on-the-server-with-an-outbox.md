# DR-0017: Sync on the Server, with an Outbox

**Status:** Accepted  
**Date:** 2026-11-27  
**Revised:** 2026-12-05

## Context and Problem Statement

A change made offline has to reach the server and every other device. Later changes can depend on earlier ones. What sends each device's changes to the server and the other devices?

## Considered Options

- Sync built on the existing Express server through oRPC, with an outbox on each device
- PowerSync

## Decision Outcome

Chosen option: "Sync built on the existing Express server through oRPC, with an outbox on each device", because no sync service is added.

### Consequences

- Good, because each change is saved on the device with an outbox entry, and each entry is sent to the server in order, so each entry points at data that exists.
- Good, because the device checks each change with the same validation as the server before the change is saved.
- Good, because when the server cannot be reached, or answers with a server error, the entry stays at the head of the outbox, and the device retries it with exponential backoff.
- Bad, because the sync code is built and maintained in this codebase.

## Pros and Cons of the Options

### Sync built on the existing Express server through oRPC, with an outbox on each device

- Good, because network and HTTP errors are retried with exponential backoff, as in Replicache.

### PowerSync

- Bad, because its React Native SDK runs on op-sqlite, not expo-sqlite.
- Bad, because its React Native Web support is in beta.
- Bad, because self-hosting adds a separate service with its own storage database.

## Assumptions

None.

## Sources

### [Push Endpoint | Replicache](https://doc.replicache.dev/reference/server-push)

Retrieved 2026-11-28.

- Network and HTTP errors are retried with exponential backoff.

  > Replicache will exponentially back off sending pushes in the case of both network level and HTTP level errors.

### [React Native & Expo SDK - PowerSync](https://docs.powersync.com/client-sdks/reference/react-native-and-expo)

Retrieved 2026-11-27.

- The PowerSync React Native SDK runs on op-sqlite.

  > `@op-engineering/op-sqlite` is the SQLite library used by the PowerSync SDK on React Native.

### [React Native Web Support - PowerSync](https://docs.powersync.com/client-sdks/frameworks/react-native-web-support)

Retrieved 2026-11-27.

- PowerSync's React Native Web support is in beta.

  > Support for React Native Web is available since versions 1.12.1 of the PowerSync React Native SDK and 1.8.0 if the JavaScript Web SDK, and is currently in a beta release.

### [Deployment Architecture - PowerSync](https://docs.powersync.com/maintenance-ops/self-hosting/deployment-architecture)

Retrieved 2026-11-27.

- Self-hosting PowerSync adds a separate service with its own storage database.

  > One PowerSync container running in unified mode (API and replication): 1 vCPU, 512 MiB memory.
  >
  > A MongoDB or Postgres bucket storage database.
  >
  > You can use MongoDB or Postgres for bucket storage, independently of your source database: …
