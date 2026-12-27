import { toPlaylistTrack } from '@run-my-day/core/playlist';
import { createPlaylistPickerMachine } from '@run-my-day/core/playlist-picker';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import type { PlaylistPickerProps } from '../playlist.domain';

export function usePlaylistPicker({ track, onAdded }: PlaylistPickerProps) {
  const { playlistApi, ids } = useAppClients();
  const pickedTrack = toPlaylistTrack(track);
  const [machine] = useState(() =>
    createPlaylistPickerMachine(playlistApi, { finishAdding: onAdded }, pickedTrack)
  );
  const [snapshot, send] = useMachine(machine);
  const { playlists, problem } = snapshot.context;

  return {
    phase: snapshot.value,
    playlists,
    problem,
    refresh: () => send({ type: 'refreshed' }),
    choose: (playlistId: string) =>
      send({ type: 'playlistChosen', playlistId, entryId: ids.createId() }),
  };
}
