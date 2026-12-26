import type { ActorRefFrom } from 'xstate';

import type { createChangeStreamMachine } from './change-stream.machine';

export type ChangeStreamActor = ActorRefFrom<ReturnType<typeof createChangeStreamMachine>>;
