import { toFoundPlaylists } from '@run-my-day/core/playlist';
import { useState } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useTimedValue } from '../../layout/hooks/use-timed-value.hook';
import { highlightMilliseconds } from '../../layout/layout.domain';
import { ArchivedItemsLink } from '../../navigation/components/ArchivedItemsLink.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import { useNewPlaylist } from '../hooks/use-new-playlist.hook';
import { usePlaylistScreen } from '../hooks/use-playlist-screen.hook';
import { NewPlaylistDialog } from './NewPlaylistDialog.component';
import { PlaylistLoadMessage } from './PlaylistLoadMessage.component';
import { PlaylistRow } from './PlaylistRow.component';
import { PlaylistsLine } from './PlaylistsLine.component';

export function PlaylistsScreen() {
  const { phase, playlists, archivedPlaylists, refresh } = usePlaylistScreen();
  const [search, setSearch] = useState('');
  const highlight = useTimedValue<string>(highlightMilliseconds);
  const newPlaylist = useNewPlaylist({
    onAdded: id => {
      highlight.show(id);
      refresh();
    },
    onUnconfirmed: refresh,
  });

  if (phase === 'loading' || phase === 'loadFailed') {
    return <PlaylistLoadMessage phase={phase} onRetry={refresh} />;
  }

  const shownPlaylists = toFoundPlaylists(playlists, search);
  const isArchivedShown = archivedPlaylists.length > 0 && search === '';
  const addAction = { title: 'Add a playlist', onPress: newPlaylist.open };
  const message =
    playlists.length === 0 ? (
      <PageMessage kind="empty" message="No playlists yet." addAction={addAction} />
    ) : (
      <PageMessage kind="empty" message="No playlists match." />
    );
  const hasRows = shownPlaylists.length > 0;

  return (
    <>
      <PlaylistsLine
        foundCount={shownPlaylists.length}
        playlistCount={playlists.length}
        search={search}
        onSearch={setSearch}
        onAdd={newPlaylist.open}
      />
      {hasRows || isArchivedShown ? (
        <PageList
          label="Playlists"
          itemHeight={rowMinHeight}
          data={shownPlaylists}
          header={hasRows ? null : message}
          scrollResetKey={search}
          revealedKey={highlight.value}
          keyExtractor={playlist => playlist.id}
          renderItem={(playlist, index) => (
            <PlaylistRow
              playlist={playlist}
              isStriped={index % 2 === 1}
              isHighlighted={playlist.id === highlight.value}
            />
          )}
          footer={
            isArchivedShown && (
              <ArchivedItemsLink
                href="/playlists/archived"
                name="Archived playlists"
                count={archivedPlaylists.length}
                isStriped={shownPlaylists.length % 2 === 1}
              />
            )
          }
        />
      ) : (
        message
      )}
      <NewPlaylistDialog {...newPlaylist.dialogProps} />
    </>
  );
}
