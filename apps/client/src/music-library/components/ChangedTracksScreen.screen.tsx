import { FlatList, View } from 'react-native';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageNote } from '../../layout/components/PageNote.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { pageListWindow } from '../../navigation/page-list.helpers';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useChangedTracks } from '../hooks/use-changed-tracks.hook';
import { ChangedTrackRow } from './ChangedTrackRow.component';

export function ChangedTracksScreen() {
  const styles = useStyles();
  const { phase, changedTracks, refresh } = useChangedTracks();

  useScreenTitleNote({ text: 'Settings › Music library', place: 'above' });

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your changed tracks…" />;
  }

  if (phase === 'loadFailed') {
    return (
      <PageMessage
        kind="failed"
        message="Your changed tracks could not be loaded."
        onRetry={refresh}
      />
    );
  }

  if (changedTracks.length === 0) {
    return <PageMessage kind="empty" message="The last scan changed no playlist tracks." />;
  }

  return (
    <FlatList
      {...pageListWindow}
      role="list"
      aria-label="Changed playlist tracks"
      style={styles.page}
      data={changedTracks}
      keyExtractor={track => track.id}
      renderItem={({ item, index }) => <ChangedTrackRow track={item} index={index} />}
      ListHeaderComponent={
        <View style={styles.note}>
          <PageNote>
            The last scan found these tracks under another name or with other tags. This device
            plays the files that it found.
          </PageNote>
        </View>
      }
    />
  );
}

const useStyles = themedStyles(colors => ({
  page: { flex: 1, minHeight: 0 },
  note: { borderBottomWidth: 1, borderColor: colors.border },
}));
