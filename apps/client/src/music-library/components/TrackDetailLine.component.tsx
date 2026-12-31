import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { TrackDetailLineProps } from '../music-library.domain';

export function TrackDetailLine({ values }: TrackDetailLineProps) {
  const styles = useStyles();

  return (
    <View style={styles.line}>
      {values.map(({ label, text }) => (
        <View key={label} role="group" aria-label={label} style={styles.detail}>
          <ThemedText style={styles.label}>{label}</ThemedText>
          <ThemedText variant={text === '' ? 'muted' : undefined}>
            {text === '' ? 'None' : text}
          </ThemedText>
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  line: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detail: { flex: 1, minWidth: 0 },
  label: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
}));
