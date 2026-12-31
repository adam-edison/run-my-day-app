import type { PlaylistEntryDraft } from '@run-my-day/core/playlist-editor';
import { createEntryFileSearch, createLibraryFilesMachine } from '@run-my-day/core/track-file';
import { useMachine } from '@xstate/react';
import { useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ShownEntry } from '../music-library.domain';
import { useLibraryRefresh } from './use-library-refresh.hook';

export function useShownEntries(entries: PlaylistEntryDraft[]): ShownEntry[] {
  const { musicCatalog } = useAppClients();
  const [machine] = useState(() => createLibraryFilesMachine(musicCatalog));
  const [snapshot, send] = useMachine(machine);
  useLibraryRefresh(send);
  const { library } = snapshot.context;
  const findEntryFile = useMemo(
    () => (library === null ? null : createEntryFileSearch(library)),
    [library]
  );

  return useMemo(
    () =>
      entries.map(({ key, track }) => {
        const found = findEntryFile?.({ id: key, track });
        return { key, track: found?.shownTrack ?? track, isMissing: found?.file === null };
      }),
    [entries, findEntryFile]
  );
}
