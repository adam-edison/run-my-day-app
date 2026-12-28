import { assign, fromPromise, setup } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { refreshDevice, refreshRuns, sendFirstEntry } from './sync-requests.helpers';
import {
  initialSyncContext,
  type SendOutcome,
  type SyncApis,
  type SyncMachineTypes,
} from './sync.domain';

const refreshPauseMilliseconds = 1000;

const retry = { target: 'sending', actions: ['clearRetries', 'recordOutdatedCopy'] } as const;

const refreshed = [
  { guard: 'hasQueuedChange', target: 'sending', actions: 'recordOnline' },
  { target: 'pausing', actions: 'recordOnline' },
] as const;

const sendAndRefresh = { target: 'sending', actions: 'recordOutdatedCopy' } as const;

export function createSyncMachine(apis: SyncApis) {
  return setup({
    types: {} as SyncMachineTypes,
    actors: {
      sendFirstEntry: fromPromise<SendOutcome>(({ signal }) => sendFirstEntry(apis, signal)),
      refreshRuns: fromPromise<void>(({ signal }) => refreshRuns(apis, signal)),
      refreshDevice: fromPromise<void>(({ signal }) => refreshDevice(apis, signal)),
    },
    actions: {
      recordOnline: assign({ isOffline: false, retryCount: 0 }),
      recordOffline: assign({ isOffline: true }),
      recordQueuedChange: assign({ hasQueuedChange: true }),
      clearQueuedChange: assign({ hasQueuedChange: false }),
      recordNotice: assign({ hasChangeNotice: true }),
      clearNotice: assign({ hasChangeNotice: false }),
      recordOutdatedCopy: assign({ isCopyOutdated: true }),
      clearOutdatedCopy: assign({ isCopyOutdated: false }),
      clearRetries: assign({ retryCount: 0 }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
    },
    guards: {
      isOutboxEmpty: ({ event }) => 'output' in event && event.output === 'empty',
      areRunsSent: ({ event }) => 'output' in event && event.output === 'runsSent',
      isSessionRejected: ({ event }) => 'output' in event && event.output === 'sessionRejected',
      hasQueuedChange: ({ context }) => context.hasQueuedChange,
      hasChangeNotice: ({ context }) => context.hasChangeNotice,
      isCopyOutdated: ({ context }) => context.isCopyOutdated,
    },
    delays: { retryDelay: toRetryDelay, refreshPause: refreshPauseMilliseconds },
  }).createMachine({
    id: 'sync',
    context: initialSyncContext,
    initial: 'sending',
    on: {
      changeQueued: { actions: 'recordQueuedChange' },
      changeNoticed: { actions: ['recordNotice', 'recordOutdatedCopy'] },
      runsNoticed: { actions: 'recordNotice' },
      wentOffline: { actions: 'recordOffline' },
    },
    states: {
      sending: {
        entry: 'clearQueuedChange',
        invoke: {
          src: 'sendFirstEntry',
          onDone: [
            { guard: 'isSessionRejected', target: 'signedOut', actions: 'recordOnline' },
            { guard: 'isOutboxEmpty', target: 'refreshingRuns', actions: 'recordOnline' },
            { guard: 'areRunsSent', target: 'sending', reenter: true, actions: 'recordOnline' },
            {
              target: 'sending',
              reenter: true,
              actions: ['recordOnline', 'recordOutdatedCopy'],
            },
          ],
          onError: { target: 'waiting', actions: 'recordOffline' },
        },
      },
      refreshingRuns: {
        entry: 'clearNotice',
        invoke: {
          src: 'refreshRuns',
          onDone: [{ guard: 'isCopyOutdated', target: 'refreshing' }, ...refreshed],
          onError: { target: 'waiting', actions: 'recordOffline' },
        },
      },
      refreshing: {
        entry: 'clearOutdatedCopy',
        invoke: {
          src: 'refreshDevice',
          onDone: refreshed,
          onError: { target: 'waiting', actions: ['recordOffline', 'recordOutdatedCopy'] },
        },
      },
      waiting: {
        after: { retryDelay: { target: 'sending', actions: 'countRetry' } },
        on: {
          wentOnline: retry,
          refreshRequested: retry,
          changeNoticed: {
            target: 'pausing',
            actions: ['recordNotice', 'recordOutdatedCopy'],
          },
          runsNoticed: { target: 'pausing', actions: 'recordNotice' },
        },
      },
      signedOut: {
        on: { refreshRequested: retry },
      },
      pausing: {
        after: {
          refreshPause: [{ guard: 'hasChangeNotice', target: 'sending' }, { target: 'idle' }],
        },
        on: {
          changeQueued: 'sending',
          wentOnline: sendAndRefresh,
          refreshRequested: sendAndRefresh,
        },
      },
      idle: {
        on: {
          changeQueued: 'sending',
          changeNoticed: sendAndRefresh,
          runsNoticed: 'sending',
          wentOnline: sendAndRefresh,
          refreshRequested: sendAndRefresh,
        },
      },
    },
  });
}
