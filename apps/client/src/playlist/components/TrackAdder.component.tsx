import { StyleSheet, View } from 'react-native';

import { SearchField } from '../../form/components/SearchField.component';
import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageList } from '../../navigation/components/PageList.component';
import { useTrackSearch } from '../hooks/use-track-search.hook';
import { playlistTrackHeight, type TrackAdderProps } from '../playlist.domain';
import { AddTrackRow } from './AddTrackRow.component';

export function TrackAdder({ notice, onAdd }: TrackAdderProps) {
  const { phase, hasTracks, foundTracks, search, changeSearch, retry } = useTrackSearch();

  if (phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your tracks…" />;
  }

  if (phase === 'loadFailed') {
    return <PageMessage kind="failed" message="Your tracks could not be loaded." onRetry={retry} />;
  }

  if (!hasTracks) {
    return (
      <PageMessage
        kind="empty"
        message="No tracks yet. In Settings, open Music library, add a music folder, and scan it."
      />
    );
  }

  return (
    <>
      <SearchField
        label="Search tracks"
        value={search}
        autoFocus
        style={styles.search}
        onChangeText={changeSearch}
      />
      {foundTracks.length === 0 ? (
        <PageMessage kind="empty" message="No tracks match." />
      ) : (
        <PageList
          label="Tracks to add"
          itemHeight={playlistTrackHeight}
          data={foundTracks}
          scrollResetKey={search}
          keyExtractor={track => `${track.folderId}/${track.path}`}
          renderItem={(track, index) => <AddTrackRow track={track} index={index} onAdd={onAdd} />}
        />
      )}
      <View pointerEvents="box-none" style={styles.toast}>
        <ClosableToast message={notice.message} onClose={notice.close} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  search: { marginHorizontal: 15, marginBottom: 8 },
  toast: { position: 'absolute', left: 12, right: 12, bottom: 12 },
});
