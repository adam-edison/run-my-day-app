import { View } from 'react-native';

import { CardSection } from '../../layout/components/CardSection.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, rowMinHeight, spacing } from '../../theme/theme.domain';
import { toTrackDetailText } from '../library.messages';
import type { TrackRowProps } from '../music-library.domain';

export const TRACK_ROW_HEIGHT = rowMinHeight + spacing.sm;

export function TrackRow({ track }: TrackRowProps) {
  const styles = useStyles();

  return (
    <CardSection position="middle" style={styles.section}>
      <View role="listitem" style={styles.row}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {track.shownTitle}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
          {toTrackDetailText(track)}
        </ThemedText>
      </View>
    </CardSection>
  );
}

const useStyles = themedStyles(colors => ({
  section: { height: TRACK_ROW_HEIGHT },
  row: {
    height: rowMinHeight,
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.card,
  },
  title: { fontFamily: fontFamily.semibold },
  detail: { fontSize: fontSize.caption },
}));
