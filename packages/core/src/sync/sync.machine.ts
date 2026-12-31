import { assign, fromPromise, setup } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { refreshOutdated, sendFirstEntry } from './sync-requests.helpers';
import {
  type CopyReplacement,
  initialSyncContext,
  type SendOutcome,
  type SyncApis,
  type SyncMachineTypes,
  type SyncReads,
} from './sync.domain';

const refreshPauseMilliseconds = 1000;

const retry = { target: 'sending', actions: ['clearRetries', 'recordOutdatedCopy'] } as const;

const refreshed = [
  {
    guard: 'hasQueuedChange',
    target: 'sending',
    actions: ['recordOnline', 'recordKeptCopy'],
  },
  { target: 'pausing', actions: ['recordOnline', 'recordKeptCopy'] },
] as const;

const sendAndRefresh = { target: 'sending', actions: 'recordOutdatedCopy' } as const;

export function createSyncMachine(apis: SyncApis) {
  return setup({
    types: {} as SyncMachineTypes,
    actors: {
      sendFirstEntry: fromPromise<SendOutcome>(({ signal }) => sendFirstEntry(apis, signal)),
      refreshOutdated: fromPromise<CopyReplacement, SyncReads>(({ input, signal }) =>
        refreshOutdated(apis, input, signal)
      ),
    },
    actions: {
      recordOnline: assign({ isOffline: false, retryCount: 0 }),
      recordOffline: assign({ isOffline: true }),
      recordQueuedChange: assign({ hasQueuedChange: true }),
      clearQueuedChange: assign({ hasQueuedChange: false }),
      recordNotice: assign({ hasChangeNotice: true }),
      recordOutdatedCopy: assign({ isCopyOutdated: true }),
      recordKeptCopy: assign(({ context, event }) => {
        const isKept = 'output' in event && event.output === 'keptForQueuedChanges';
        return { isCopyOutdated: context.isCopyOutdated || isKept };
      }),
      recordOutdatedRuns: assign({ areRunsOutdated: true }),
      startReads: assign(({ context }) => ({
        reads: { copy: context.isCopyOutdated, runs: context.areRunsOutdated },
        hasChangeNotice: false,
        isCopyOutdated: false,
        areRunsOutdated: false,
      })),
      recordFailedReads: assign(({ context }) => ({
        isCopyOutdated: context.isCopyOutdated || context.reads.copy,
        areRunsOutdated: context.areRunsOutdated || context.reads.runs,
      })),
      clearRetries: assign({ retryCount: 0 }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
    },
    guards: {
      isOutboxEmpty: ({ event }) => 'output' in event && event.output === 'empty',
      isCopyCurrent: ({ event }) => 'output' in event && event.output === 'copyCurrent',
      areRunsSent: ({ event }) => 'output' in event && event.output === 'runsSent',
      isSessionRejected: ({ event }) => 'output' in event && event.output === 'sessionRejected',
      hasQueuedChange: ({ context }) => context.hasQueuedChange,
      needsRefresh: ({ context }) => context.hasChangeNotice || context.isCopyOutdated,
    },
    delays: { retryDelay: toRetryDelay, refreshPause: refreshPauseMilliseconds },
  }).createMachine({
    id: 'sync',
    context: initialSyncContext,
    initial: 'sending',
    on: {
      changeQueued: { actions: 'recordQueuedChange' },
      changeNoticed: { actions: ['recordNotice', 'recordOutdatedCopy'] },
      runsNoticed: { actions: ['recordNotice', 'recordOutdatedRuns'] },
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
            { guard: 'isCopyCurrent', target: 'sending', reenter: true, actions: 'recordOnline' },
            {
              guard: 'areRunsSent',
              target: 'sending',
              reenter: true,
              actions: ['recordOnline', 'recordOutdatedRuns'],
            },
            {
              target: 'sending',
              reenter: true,
              actions: ['recordOnline', 'recordOutdatedCopy'],
            },
          ],
          onError: { target: 'waiting', actions: 'recordOffline' },
        },
      },
      refreshing: {
        entry: 'startReads',
        invoke: {
          src: 'refreshOutdated',
          input: ({ context }) => context.reads,
          onDone: refreshed,
          onError: { target: 'waiting', actions: ['recordOffline', 'recordFailedReads'] },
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
          runsNoticed: { target: 'pausing', actions: ['recordNotice', 'recordOutdatedRuns'] },
        },
      },
      signedOut: {
        on: { refreshRequested: retry },
      },
      pausing: {
        after: {
          refreshPause: [{ guard: 'needsRefresh', target: 'sending' }, { target: 'idle' }],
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
          runsNoticed: { target: 'sending', actions: 'recordOutdatedRuns' },
          wentOnline: sendAndRefresh,
          refreshRequested: sendAndRefresh,
        },
      },
    },
  });
}
