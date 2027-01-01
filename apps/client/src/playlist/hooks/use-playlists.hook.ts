import { createPlaylistScreenMachine } from '@run-my-day/core/playlist-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function usePlaylists() {
  const { playlistApi } = useAppClients();
  const [machine] = useState(() => createPlaylistScreenMachine(playlistApi));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  return { phase: snapshot.value, playlists: snapshot.context.playlists, refresh };
}
