import { View } from 'react-native';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { RowListItem } from '../../layout/components/RowListItem.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { REASON_TEXTS } from '../music-library.messages';

export function UnaddedFilesScreen() {
  const styles = useStyles();
  const { state, retryLoad } = useMusicLibrary();
  const { folders, unaddedFiles } = state.summary;
  const pairs = folders.map(folder => [folder.id, folder.name] as const);
  const folderNames = new Map(pairs);

  useScreenTitleNote({ text: 'Settings › Music library', place: 'above' });

  if (state.phase === 'closed' || state.phase === 'loading') {
    return <PageMessage kind="loading" message="Loading your files…" />;
  }

  if (state.phase === 'loadFailed') {
    return (
      <PageMessage
        kind="failed"
        message="Your music folders could not be loaded."
        onRetry={retryLoad}
      />
    );
  }

  if (unaddedFiles.length === 0) {
    return <PageMessage kind="empty" message="No files were left out." />;
  }

  return (
    <View role="list" aria-label="Files not added">
      {unaddedFiles.map(({ folderId, path, reason }, index) => (
        <RowListItem key={`${folderId}/${path}`} index={index} style={styles.file}>
          <ThemedText style={styles.path}>{`${folderNames.get(folderId)}/${path}`}</ThemedText>
          <ThemedText variant="muted" style={styles.reason}>
            {REASON_TEXTS[reason]}
          </ThemedText>
        </RowListItem>
      ))}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  file: { justifyContent: 'center', paddingVertical: 7 },
  path: { fontFamily: fontFamily.semibold, lineHeight: 20 },
  reason: { fontSize: 13.5, lineHeight: 18 },
}));
