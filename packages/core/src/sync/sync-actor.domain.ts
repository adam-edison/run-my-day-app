import type { ActorRefFrom, SnapshotFrom } from 'xstate';

import type { createSyncMachine } from './sync.machine';

export type SyncActor = ActorRefFrom<ReturnType<typeof createSyncMachine>>;

export type SyncSnapshot = SnapshotFrom<ReturnType<typeof createSyncMachine>>;
