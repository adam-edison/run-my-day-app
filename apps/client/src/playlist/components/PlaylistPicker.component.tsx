import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { SheetChoiceRow } from '../../layout/components/SheetChoiceRow.component';
import { useNewPlaylist } from '../hooks/use-new-playlist.hook';
import { usePlaylistPicker } from '../hooks/use-playlist-picker.hook';
import type { PlaylistPickerProps } from '../playlist.domain';
import { toPickerError, toTrackCountText } from '../playlist.messages';
import { NewPlaylistDialog } from './NewPlaylistDialog.component';
import { PlaylistLoadMessage } from './PlaylistLoadMessage.component';

export function PlaylistPicker(props: PlaylistPickerProps) {
  const { phase, playlists, problem, refresh, choose } = usePlaylistPicker(props);
  const newPlaylist = useNewPlaylist({ onAdded: refresh, onUnconfirmed: refresh });
  const error = toPickerError(problem);
  const addAction = { title: 'Add a playlist', onPress: newPlaylist.open };

  if (phase === 'loading' || phase === 'loadFailed') {
    return <PlaylistLoadMessage phase={phase} onRetry={refresh} />;
  }

  return (
    <>
      {error !== null && (
        <View style={styles.error}>
          <FormErrorMessage message={error} />
        </View>
      )}
      {playlists.length === 0 ? (
        <PageMessage kind="empty" message="No playlists yet." addAction={addAction} />
      ) : (
        <View role="list" aria-label="Playlists to choose">
          {playlists.map(playlist => (
            <SheetChoiceRow
              key={playlist.id}
              name={playlist.name}
              text={toTrackCountText(playlist.entries)}
              isDisabled={phase !== 'ready'}
              onPress={() => choose(playlist.id)}
            />
          ))}
        </View>
      )}
      <NewPlaylistDialog {...newPlaylist.dialogProps} />
    </>
  );
}

const styles = StyleSheet.create({
  error: { paddingHorizontal: 15, paddingBottom: 8 },
});
