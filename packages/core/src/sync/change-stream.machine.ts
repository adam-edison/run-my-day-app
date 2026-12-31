import { assign, setup } from 'xstate';

import { ALIVE_SIGNAL_MILLISECONDS } from '../contract/device-sync.domain';
import { toRetryDelay } from '../editor/editor-regions.helpers';
import { createChangeWatch } from './change-stream-requests.helpers';
import type {
  ChangeStreamEffects,
  ChangeStreamInterface,
  ChangeStreamMachineTypes,
} from './change-stream.domain';

const connectLimitMilliseconds = 10_000;

const silenceLimitMilliseconds = 2 * ALIVE_SIGNAL_MILLISECONDS + 5000;

export function createChangeStreamMachine(
  changeStream: ChangeStreamInterface,
  effects: ChangeStreamEffects
) {
  return setup({
    types: {} as ChangeStreamMachineTypes,
    actors: { watchChanges: createChangeWatch(changeStream) },
    actions: {
      noticeEveryArea: () => {
        effects.noticeChange('copy');
        effects.noticeChange('comments');
        effects.noticeChange('calendar');
      },
      noticeChange: ({ event }) => {
        if (event.type === 'signalReceived' && event.signal.type === 'changed') {
          effects.noticeChange(event.signal.area);
        }
      },
      clearRetries: assign({ retryCount: 0 }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
    },
    delays: {
      retryDelay: toRetryDelay,
      connectLimit: connectLimitMilliseconds,
      silenceLimit: silenceLimitMilliseconds,
    },
  }).createMachine({
    id: 'changeStream',
    context: { retryCount: 0 },
    initial: 'off',
    on: { watchStopped: '.off' },
    states: {
      off: { on: { connectRequested: 'watching' } },
      watching: {
        invoke: { src: 'watchChanges' },
        initial: 'connecting',
        on: {
          streamEnded: 'waiting',
          sessionRejected: 'off',
          connectRequested: { target: 'watching', reenter: true },
        },
        states: {
          connecting: {
            after: { connectLimit: '#changeStream.waiting' },
            on: {
              signalReceived: { target: 'open', actions: ['clearRetries', 'noticeEveryArea'] },
            },
          },
          open: {
            after: { silenceLimit: '#changeStream.waiting' },
            on: { signalReceived: { target: 'open', reenter: true, actions: 'noticeChange' } },
          },
        },
      },
      waiting: {
        after: { retryDelay: { target: 'watching', actions: 'countRetry' } },
        on: { connectRequested: { target: 'watching', actions: 'clearRetries' } },
      },
    },
  });
}
