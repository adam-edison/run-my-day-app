import { assertEvent, assign, setup } from 'xstate';

import { fromAttempt } from '../screen/attempt.helpers';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import type {
  ChangedTrackListInterface,
  ChangedTracksScreenEvent,
  ChangedTracksScreenMachineTypes,
} from './changed-tracks-screen.domain';

export function createChangedTracksScreenMachine(catalog: ChangedTrackListInterface) {
  return setup({
    types: {} as ChangedTracksScreenMachineTypes,
    actors: {
      loadChangedTracks: fromAttempt<ChangedTracksScreenEvent, unknown>(() =>
        attemptChangedTracksLoad(catalog)
      ),
    },
    actions: {
      recordChangedTracks: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { changedTracks: event.changedTracks };
      }),
    },
  }).createMachine({
    context: { changedTracks: [] },
    initial: 'loading',
    states: toScreenRefreshingStates('loadChangedTracks', 'recordChangedTracks'),
  });
}

async function attemptChangedTracksLoad(
  catalog: ChangedTrackListInterface
): Promise<ChangedTracksScreenEvent> {
  try {
    const changedTracks = await catalog.listChangedTracks();
    return { type: 'loaded', changedTracks };
  } catch {
    return { type: 'loadFailed' };
  }
}
