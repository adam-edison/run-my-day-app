import { toActivePlaylists, toArchivedPlaylists } from '@run-my-day/core/playlist';
import { createPlaylistScreenMachine } from '@run-my-day/core/playlist-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function usePlaylistScreen() {
  const { playlistApi } = useAppClients();
  const [machine] = useState(() => createPlaylistScreenMachine(playlistApi));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const notice = useContext(NextPageNoticeContext);
  useNoticeToast(notice);
  const { playlists } = snapshot.context;

  return {
    phase: snapshot.value,
    playlists: toActivePlaylists(playlists),
    archivedPlaylists: toArchivedPlaylists(playlists),
    refresh,
  };
}
