import CircleX from 'lucide-react-native/icons/circle-x';
import Folder from 'lucide-react-native/icons/folder';
import Music from 'lucide-react-native/icons/music';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import type { MusicFolderListProps } from '../music-library.domain';
import { toTrackCountText } from '../music-library.messages';
import { ChangedTracksLink } from './ChangedTracksLink.component';
import { MusicFolderRow } from './MusicFolderRow.component';
import { MusicLibraryButton } from './MusicLibraryButton.component';
import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { ScanStatus } from './ScanStatus.component';
import { UnaddedFilesLink } from './UnaddedFilesLink.component';

export function MusicFolderList({
  state,
  addFolder,
  removeFolder,
  scan,
  stopScan,
}: MusicFolderListProps) {
  const styles = useStyles();
  const { phase, summary, progress } = state;
  const { folders, trackCount, unaddedFiles } = summary;

  const isBusy = phase !== 'ready';

  return (
    <>
      {folders.length > 0 && (
        <View role="list" aria-label="Music folders">
          {folders.map(folder => (
            <MusicFolderRow
              key={folder.id}
              folder={folder}
              isDisabled={isBusy}
              onRemove={() => removeFolder(folder.id)}
            />
          ))}
        </View>
      )}
      <View style={styles.actions}>
        <MusicLibraryButton
          title="Add folder"
          icon={Folder}
          variant="secondary"
          isDisabled={isBusy}
          onPress={addFolder}
        />
        {phase === 'scanning' ? (
          <MusicLibraryButton
            title="Stop"
            icon={CircleX}
            iconSize={18}
            variant="secondary"
            isDisabled={false}
            onPress={stopScan}
          />
        ) : (
          <MusicLibraryButton
            title="Scan"
            icon={RefreshCw}
            variant="primary"
            isDisabled={isBusy || folders.length === 0}
            onPress={scan}
          />
        )}
      </View>
      {progress === null ? (
        <IconSettingRow icon={Music} label="Library">
          <ThemedText variant="muted" aria-live="polite" style={styles.count}>
            {toTrackCountText(trackCount)}
          </ThemedText>
        </IconSettingRow>
      ) : (
        <ScanStatus progress={progress} />
      )}
      {phase !== 'scanning' && unaddedFiles.length > 0 && (
        <UnaddedFilesLink fileCount={unaddedFiles.length} />
      )}
      {phase !== 'scanning' && <ChangedTracksLink />}
    </>
  );
}

const useStyles = themedStyles(colors => ({
  actions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: cardPadding,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  count: { fontSize: fontSize.label, fontVariant: ['tabular-nums'] },
}));
