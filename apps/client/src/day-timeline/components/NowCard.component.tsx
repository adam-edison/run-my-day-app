import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { NowCardProps } from '../day-timeline.domain';

export function NowCard({ title, detail, time }: NowCardProps) {
  const styles = useStyles();

  return (
    <View style={styles.card}>
      <ThemedText style={styles.label}>Now</ThemedText>
      <View style={styles.row}>
        <ThemedText numberOfLines={2} style={[styles.big, styles.title]}>
          {title}
        </ThemedText>
        {time !== undefined && <ThemedText style={[styles.big, styles.time]}>{time}</ThemedText>}
      </View>
      <ThemedText variant="muted" numberOfLines={1} style={styles.detail}>
        {detail}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  card: {
    paddingTop: 26,
    paddingHorizontal: 20,
    paddingBottom: 28,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.now,
  },
  label: {
    marginBottom: 5,
    color: colors.focus,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.label,
    lineHeight: 18,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  big: { fontFamily: fontFamily.semibold, fontSize: 30, lineHeight: 37 },
  title: { flex: 1, minWidth: 0 },
  time: { fontVariant: ['tabular-nums'] },
  detail: { marginTop: 3, fontSize: 16, lineHeight: 22 },
}));
