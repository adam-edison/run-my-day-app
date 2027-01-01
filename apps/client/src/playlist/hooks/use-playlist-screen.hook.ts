import { toActivePlaylists, toArchivedPlaylists } from '@run-my-day/core/playlist';
import { useContext } from 'react';

import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { usePlaylists } from './use-playlists.hook';

export function usePlaylistScreen() {
  const { phase, playlists, refresh } = usePlaylists();
  const notice = useContext(NextPageNoticeContext);
  useNoticeToast(notice);

  return {
    phase,
    playlists: toActivePlaylists(playlists),
    archivedPlaylists: toArchivedPlaylists(playlists),
    refresh,
  };
}
