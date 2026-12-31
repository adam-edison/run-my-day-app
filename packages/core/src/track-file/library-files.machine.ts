import { assertEvent, assign, setup } from 'xstate';

import { fromAttempt } from '../screen/attempt.helpers';
import { toScreenRefreshingStates } from '../screen/screen-loading.helpers';
import type {
  LibraryFilesEvent,
  LibraryFilesInterface,
  LibraryFilesMachineTypes,
} from './track-file.domain';

export function createLibraryFilesMachine(catalog: LibraryFilesInterface) {
  return setup({
    types: {} as LibraryFilesMachineTypes,
    actors: {
      loadFiles: fromAttempt<LibraryFilesEvent, unknown>(() => attemptFilesLoad(catalog)),
    },
    actions: {
      recordFiles: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { library: event.library };
      }),
    },
  }).createMachine({
    context: { library: null },
    initial: 'loading',
    states: toScreenRefreshingStates('loadFiles', 'recordFiles'),
  });
}

async function attemptFilesLoad(catalog: LibraryFilesInterface): Promise<LibraryFilesEvent> {
  try {
    const [tracks, savedFiles] = await Promise.all([
      catalog.listPlayableTracks(),
      catalog.listTrackFiles(),
    ]);
    return { type: 'loaded', library: { tracks, savedFiles } };
  } catch {
    return { type: 'loadFailed' };
  }
}
