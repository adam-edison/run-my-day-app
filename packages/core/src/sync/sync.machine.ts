import { assign, fromPromise, setup } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { refreshDevice, sendFirstEntry } from './sync-requests.helpers';
import {
  initialSyncContext,
  type SendOutcome,
  type SyncApis,
  type SyncMachineTypes,
} from './sync.domain';

const retry = { target: 'sending', actions: 'clearRetries' } as const;

export function createSyncMachine(apis: SyncApis) {
  return setup({
    types: {} as SyncMachineTypes,
    actors: {
      sendFirstEntry: fromPromise<SendOutcome>(({ signal }) => sendFirstEntry(apis, signal)),
      refreshDevice: fromPromise<void>(({ signal }) => refreshDevice(apis, signal)),
    },
    actions: {
      recordOnline: assign({ isOffline: false, retryCount: 0 }),
      recordOffline: assign({ isOffline: true }),
      recordQueuedChange: assign({ hasQueuedChange: true }),
      clearQueuedChange: assign({ hasQueuedChange: false }),
      clearRetries: assign({ retryCount: 0 }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
    },
    guards: {
      isOutboxEmpty: ({ event }) => 'output' in event && event.output === 'empty',
      isSessionRejected: ({ event }) => 'output' in event && event.output === 'sessionRejected',
      hasQueuedChange: ({ context }) => context.hasQueuedChange,
    },
    delays: { retryDelay: toRetryDelay },
  }).createMachine({
    id: 'sync',
    context: initialSyncContext,
    initial: 'sending',
    on: {
      changeQueued: { actions: 'recordQueuedChange' },
      wentOffline: { actions: 'recordOffline' },
    },
    states: {
      sending: {
        entry: 'clearQueuedChange',
        invoke: {
          src: 'sendFirstEntry',
          onDone: [
            { guard: 'isSessionRejected', target: 'signedOut', actions: 'recordOnline' },
            { guard: 'isOutboxEmpty', target: 'refreshing', actions: 'recordOnline' },
            { target: 'sending', reenter: true, actions: 'recordOnline' },
          ],
          onError: { target: 'waiting', actions: 'recordOffline' },
        },
      },
      refreshing: {
        invoke: {
          src: 'refreshDevice',
          onDone: [
            { guard: 'hasQueuedChange', target: 'sending', actions: 'recordOnline' },
            { target: 'idle', actions: 'recordOnline' },
          ],
          onError: { target: 'waiting', actions: 'recordOffline' },
        },
      },
      waiting: {
        after: { retryDelay: { target: 'sending', actions: 'countRetry' } },
        on: { wentOnline: retry, refreshRequested: retry },
      },
      signedOut: {
        on: { refreshRequested: retry },
      },
      idle: {
        on: { changeQueued: 'sending', wentOnline: 'sending', refreshRequested: 'sending' },
      },
    },
  });
}
