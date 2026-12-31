import type { ScanProgress } from '@run-my-day/core/music-library-screen';
import Folder from 'lucide-react-native/icons/folder';
import { View } from 'react-native';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { OptionLine } from '../../layout/components/OptionLine.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius } from '../../theme/theme.domain';
import { toFileProgressText, toFolderProgressText } from '../music-library.messages';

export function ScanStatus({ progress }: { progress: ScanProgress }) {
  const styles = useStyles();

  if (progress.type === 'folders') {
    return (
      <IconSettingRow icon={Folder} label="Finding music" value={toFolderProgressText(progress)} />
    );
  }

  const { readCount, fileCount } = progress;
  const share = fileCount === 0 ? 0 : readCount / fileCount;

  return (
    <OptionLine>
      <View
        role="progressbar"
        aria-label="Scan progress"
        aria-valuemin={0}
        aria-valuemax={fileCount}
        aria-valuenow={readCount}
        style={styles.track}
      >
        <View style={[styles.fill, { width: `${share * 100}%` }]} />
      </View>
      <ThemedText variant="muted" style={styles.text}>
        {toFileProgressText(progress)}
      </ThemedText>
    </OptionLine>
  );
}

const useStyles = themedStyles(colors => ({
  track: {
    flex: 1,
    minWidth: 48,
    height: 6,
    borderRadius: radius.base,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.base, backgroundColor: colors.primary },
  text: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
}));
