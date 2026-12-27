import { toPlaylistTrack } from '@run-my-day/core/playlist';
import { createPlaylistPickerMachine } from '@run-my-day/core/playlist-picker';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { PlaylistPickerProps } from '../playlist.domain';

export function usePlaylistPicker({ track, onAdded }: PlaylistPickerProps) {
  const { playlistApi, ids } = useAppClients();
  const pickedTrack = toPlaylistTrack(track);
  const [machine] = useState(() =>
    createPlaylistPickerMachine(playlistApi, { finishAdding: onAdded }, pickedTrack)
  );
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const { playlists, problem } = snapshot.context;

  return {
    phase: snapshot.value,
    playlists,
    problem,
    refresh,
    choose: (playlistId: string) =>
      send({ type: 'playlistChosen', playlistId, entryId: ids.createId() }),
  };
}
