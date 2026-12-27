import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { PageList } from '../../navigation/components/PageList.component';
import { playlistsRoot } from '../../navigation/trail';
import { rowMinHeight } from '../../theme/theme.domain';
import { usePlaylistScreen } from '../hooks/use-playlist-screen.hook';
import { ArchivedPlaylistRow } from './ArchivedPlaylistRow.component';
import { PlaylistLoadMessage } from './PlaylistLoadMessage.component';

export function ArchivedPlaylistsScreen() {
  const { phase, archivedPlaylists, refresh } = usePlaylistScreen();
  useScreenTitleNote({ text: playlistsRoot.name, place: 'above' });

  if (phase === 'loading' || phase === 'loadFailed') {
    return <PlaylistLoadMessage phase={phase} onRetry={refresh} />;
  }

  if (archivedPlaylists.length === 0) {
    return <PageMessage kind="empty" message="No archived playlists." />;
  }

  return (
    <PageList
      label="Archived playlists"
      itemHeight={rowMinHeight}
      data={archivedPlaylists}
      keyExtractor={playlist => playlist.id}
      renderItem={(playlist, index) => <ArchivedPlaylistRow playlist={playlist} index={index} />}
    />
  );
}
