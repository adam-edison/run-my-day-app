import FolderPlus from 'lucide-react-native/icons/folder-plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { RowList } from '../../layout/components/RowList.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { MusicFolderListProps } from '../music-library.domain';
import { toNoticeText, toTrackCountText } from '../music-library.messages';
import { MusicFolderRow } from './MusicFolderRow.component';
import { MusicLibraryButton } from './MusicLibraryButton.component';
import { ScanStatus } from './ScanStatus.component';
import { UnaddedFilesLink } from './UnaddedFilesLink.component';

export function MusicFolderList({ state, addFolder, removeFolder, scan }: MusicFolderListProps) {
  const { phase, summary, progress, notice } = state;
  const { folders, trackCount, unaddedFiles } = summary;

  const isBusy = phase !== 'ready';

  return (
    <>
      {folders.length > 0 && (
        <RowList label="Music folders">
          {folders.map((folder, index) => (
            <MusicFolderRow
              key={folder.id}
              folder={folder}
              index={index}
              isDisabled={isBusy}
              onRemove={() => removeFolder(folder.id)}
            />
          ))}
        </RowList>
      )}
      <View style={styles.actions}>
        <MusicLibraryButton
          title="Add folder"
          icon={FolderPlus}
          variant="secondary"
          isDisabled={isBusy}
          onPress={addFolder}
        />
        <MusicLibraryButton
          title="Scan"
          icon={RefreshCw}
          variant="primary"
          isDisabled={isBusy || folders.length === 0}
          isBusy={phase === 'scanning'}
          onPress={scan}
        />
      </View>
      {progress === null ? (
        <ThemedText variant="muted" aria-live="polite" style={styles.count}>
          {phase === 'scanning' ? 'Finding your music files…' : toTrackCountText(trackCount)}
        </ThemedText>
      ) : (
        <ScanStatus progress={progress} />
      )}
      {phase !== 'scanning' && unaddedFiles.length > 0 && (
        <UnaddedFilesLink fileCount={unaddedFiles.length} />
      )}
      <FormErrorMessage message={notice === null ? null : toNoticeText(notice)} />
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.md },
  count: {
    paddingHorizontal: spacing.xs,
    fontSize: fontSize.caption,
    fontVariant: ['tabular-nums'],
  },
});
