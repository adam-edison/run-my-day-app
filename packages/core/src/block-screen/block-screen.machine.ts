import { assertEvent, assign, setup } from 'xstate';

import { fromAttempt } from '../screen/attempt.helpers';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import { loadBlockLists } from './block-lists.helpers';
import type {
  BlockScreenApis,
  BlockScreenEvent,
  BlockScreenMachineTypes,
} from './block-screen.domain';

export function createBlockScreenMachine(apis: BlockScreenApis) {
  return setup({
    types: {} as BlockScreenMachineTypes,
    actors: { loadBlocks: createBlocksLoadRequest(apis) },
    actions: {
      recordLists: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { lists: event.lists };
      }),
    },
  }).createMachine({
    context: { lists: null },
    initial: 'loading',
    states: toScreenRefreshingStates('loadBlocks', 'recordLists'),
  });
}

function createBlocksLoadRequest(apis: BlockScreenApis) {
  return fromAttempt<BlockScreenEvent, unknown>((_input, signal) =>
    attemptBlocksLoad(apis, signal)
  );
}

async function attemptBlocksLoad(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<BlockScreenEvent> {
  try {
    const lists = await loadBlockLists(apis, signal);
    return { type: 'loaded', lists };
  } catch {
    return { type: 'loadFailed' };
  }
}
