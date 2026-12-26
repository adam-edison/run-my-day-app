import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { NextCardProps } from '../day-timeline.domain';

export function NextCard({ next }: NextCardProps) {
  const styles = useStyles();

  return (
    <View style={styles.card}>
      <ThemedText variant="muted" style={styles.label}>
        Next
      </ThemedText>
      <View style={styles.row}>
        <ThemedText numberOfLines={1} style={styles.title}>
          {next.title}
        </ThemedText>
        <ThemedText variant="muted" style={styles.time}>
          {next.time}
        </ThemedText>
      </View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  card: {
    paddingTop: 22,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  label: {
    marginBottom: 5,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    lineHeight: 18,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    fontSize: 19,
    lineHeight: 25,
  },
  time: { fontSize: 16 },
}));
