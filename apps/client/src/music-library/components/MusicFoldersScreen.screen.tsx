import type { MusicFolder } from '@run-my-day/core/music-library';
import type {
  MusicLibraryNotice,
  MusicLibraryScreenState,
} from '@run-my-day/core/music-library-screen';
import { MUSIC_FOLDER_LIMIT } from '@run-my-day/core/music-library';
import Folder from 'lucide-react-native/icons/folder';
import Plus from 'lucide-react-native/icons/plus';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { Card } from '../../layout/components/Card.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import { useMusicLibrary } from '../hooks/use-music-library.hook';

const numberFormat = new Intl.NumberFormat('en-US');

const FOLDERS_DESCRIPTION = 'Folders on this device that Run My Day scans for music.';

const noticeMessages: Record<MusicLibraryNotice['type'], (folderName: string) => string> = {
  folderLimit: () => `You can add up to ${MUSIC_FOLDER_LIMIT} music folders.`,
  alreadyAdded: () => 'This folder is already in your music folders.',
  accessRefused: folderName =>
    `Run My Day can't read "${folderName}". Press Scan and allow access to read it.`,
  changeFailed: () => 'Your music folders could not be changed. Try again.',
  scanFailed: () => 'The scan could not finish. Press Scan to try again.',
};

export function MusicFoldersScreen() {
  const { state, retryLoad, addFolder, removeFolder, scan } = useMusicLibrary();
  const styles = useStyles();
  const { phase, summary, missingFolderIds, notice } = state;

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading your music folders…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <View style={styles.failure}>
        <FormErrorMessage message="Your music folders could not be loaded." />
        <Button title="Try again" onPress={retryLoad} />
      </View>
    );
  }

  const isBusy = phase !== 'ready';
  const isScanning = phase === 'scanning';

  return (
    <Card>
      <View style={styles.heading}>
        <ThemedText role="heading" aria-level={2} variant="sectionTitle">
          Music Library
        </ThemedText>
        <ThemedText variant="muted">{FOLDERS_DESCRIPTION}</ThemedText>
      </View>
      {summary.folders.length > 0 && (
        <View role="list" aria-label="Music folders" style={styles.folders}>
          {summary.folders.map(folder => (
            <FolderRow
              key={folder.id}
              folder={folder}
              isMissing={missingFolderIds.includes(folder.id)}
              disabled={isBusy}
              onRemove={() => removeFolder(folder.id)}
            />
          ))}
        </View>
      )}
      <View style={styles.actions}>
        <Button title="Add folder" icon={Plus} disabled={isBusy} onPress={addFolder} />
        <Button
          title="Scan"
          icon={RefreshCw}
          variant="primary"
          disabled={isBusy || summary.folders.length === 0}
          aria-busy={isScanning}
          onPress={scan}
        />
      </View>
      <ScanStatus state={state} />
      <FormErrorMessage message={toNoticeMessage(notice)} />
    </Card>
  );
}

function FolderRow({
  folder,
  isMissing,
  disabled,
  onRemove,
}: {
  folder: MusicFolder;
  isMissing: boolean;
  disabled: boolean;
  onRemove: () => void;
}) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="listitem" style={styles.folder}>
      <Folder size={18} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
      <ThemedText numberOfLines={1} style={styles.folderName}>
        {folder.name}
      </ThemedText>
      {isMissing && <ThemedText variant="error">Missing</ThemedText>}
      <Button
        title="Remove"
        aria-label={`Remove ${folder.name}`}
        disabled={disabled}
        onPress={onRemove}
      />
    </View>
  );
}

function ScanStatus({ state }: { state: MusicLibraryScreenState }) {
  const styles = useStyles();
  const { progress, summary } = state;

  if (progress === null) {
    return (
      <ThemedText variant="muted" aria-live="polite">
        {toTrackCountText(summary.trackCount)}
      </ThemedText>
    );
  }

  const share = progress.fileCount === 0 ? 0 : progress.readCount / progress.fileCount;

  return (
    <View style={styles.progress}>
      <View
        role="progressbar"
        aria-label="Scan progress"
        aria-valuemin={0}
        aria-valuemax={progress.fileCount}
        aria-valuenow={progress.readCount}
        style={styles.progressTrack}
      >
        <View style={[styles.progressFill, { width: `${share * 100}%` }]} />
      </View>
      <ThemedText variant="muted" aria-live="polite">
        {`${numberFormat.format(progress.readCount)} / ${numberFormat.format(progress.fileCount)} files`}
      </ThemedText>
    </View>
  );
}

function toTrackCountText(trackCount: number): string {
  if (trackCount === 0) {
    return 'No tracks yet';
  }

  return trackCount === 1 ? '1 track' : `${numberFormat.format(trackCount)} tracks`;
}

function toNoticeMessage(notice: MusicLibraryNotice | null): string | null {
  if (notice === null) {
    return null;
  }

  const folderName = notice.type === 'accessRefused' ? notice.folderName : '';
  return noticeMessages[notice.type](folderName);
}

const useStyles = themedStyles(colors => ({
  failure: { gap: spacing.md },
  heading: { gap: spacing.xs },
  folders: { gap: spacing.sm },
  folder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
  },
  folderName: { flex: 1, minWidth: 0 },
  actions: { flexDirection: 'row', gap: spacing.md },
  progress: { gap: spacing.sm },
  progressTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.primary },
}));
