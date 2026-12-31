import { assertEvent, assign, setup } from 'xstate';

import type { CatalogTrack } from '../music-library/music-library.domain';
import { fromAttempt } from '../screen/attempt.helpers';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import type {
  FilePlaysEvent,
  FilePlaysInterface,
  FilePlaysMachineTypes,
} from './track-play.domain';

export function createFilePlaysMachine(trackPlays: FilePlaysInterface, file: CatalogTrack) {
  return setup({
    types: {} as FilePlaysMachineTypes,
    actors: {
      loadPlays: fromAttempt<FilePlaysEvent, unknown>(() => attemptPlaysLoad(trackPlays, file)),
    },
    actions: {
      recordPlays: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { plays: event.plays };
      }),
    },
  }).createMachine({
    context: { plays: null },
    initial: 'loading',
    states: toScreenRefreshingStates('loadPlays', 'recordPlays'),
  });
}

async function attemptPlaysLoad(
  trackPlays: FilePlaysInterface,
  file: CatalogTrack
): Promise<FilePlaysEvent> {
  try {
    const plays = await trackPlays.readFilePlays(file);
    return { type: 'loaded', plays };
  } catch {
    return { type: 'loadFailed' };
  }
}
