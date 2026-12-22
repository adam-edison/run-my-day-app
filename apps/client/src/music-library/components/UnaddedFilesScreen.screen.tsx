import { View } from 'react-native';

import { Card } from '../../layout/components/Card.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';
import { REASON_TEXTS } from '../music-library.messages';
import { MusicLoadFailure } from './MusicLoadFailure.component';

export function UnaddedFilesScreen() {
  const styles = useStyles();
  const { state, retryLoad } = useMusicLibrary();
  const { folders, unaddedFiles } = state.summary;
  const pairs = folders.map(folder => [folder.id, folder.name] as const);
  const folderNames = new Map(pairs);

  if (state.phase === 'closed' || state.phase === 'loading') {
    return <ThemedText aria-live="polite">Loading your files…</ThemedText>;
  }

  if (state.phase === 'loadFailed') {
    return <MusicLoadFailure retryLoad={retryLoad} />;
  }

  if (unaddedFiles.length === 0) {
    return <ThemedText variant="muted">No files were left out.</ThemedText>;
  }

  return (
    <Card style={styles.card}>
      <View role="list" aria-label="Files not added" style={styles.files}>
        {unaddedFiles.map(({ folderId, path, reason }) => (
          <View key={`${folderId}/${path}`} role="listitem" style={styles.file}>
            <ThemedText>{`${folderNames.get(folderId)}/${path}`}</ThemedText>
            <ThemedText variant="muted" style={styles.reason}>
              {REASON_TEXTS[reason]}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

const useStyles = themedStyles(colors => ({
  card: { padding: spacing.lg },
  files: { gap: spacing.sm },
  file: {
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
  },
  reason: { fontSize: fontSize.caption },
}));
