import type { ScanProgress } from '@run-my-day/core/music-library-screen';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize, radius, spacing } from '../../theme/theme.domain';
import { toProgressText } from '../music-library.messages';

const trackHeight = 8;

export function ScanStatus({ progress }: { progress: ScanProgress }) {
  const styles = useStyles();
  const { readCount, fileCount } = progress;
  const share = fileCount === 0 ? 0 : readCount / fileCount;

  return (
    <View style={styles.status}>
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
        {toProgressText(progress)}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  status: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  track: {
    height: trackHeight,
    borderRadius: radius.pill,
    backgroundColor: colors.keyHint,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
  text: { fontSize: fontSize.caption, fontVariant: ['tabular-nums'] },
}));
