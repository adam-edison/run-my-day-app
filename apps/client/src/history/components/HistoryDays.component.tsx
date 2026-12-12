import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { HistoryDaysProps } from '../history.domain';

const kindLabels = { task: 'Task' };

export function HistoryDays({ days }: HistoryDaysProps) {
  const styles = useStyles();

  return (
    <View style={styles.days}>
      {days.map(day => (
        <View key={day.date} role="list" aria-label={day.label} style={styles.day}>
          <ThemedText variant="label">{day.label}</ThemedText>
          {day.entries.map(entry => (
            <View key={entry.id} role="listitem" style={styles.row}>
              <ThemedText variant="muted" style={styles.time}>
                {entry.time}
              </ThemedText>
              <View style={styles.details}>
                <ThemedText style={styles.title}>{entry.title}</ThemedText>
                <ThemedText variant="muted">{entry.change}</ThemedText>
              </View>
              <ThemedText variant="muted">{kindLabels[entry.kind]}</ThemedText>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  days: { gap: spacing.xl },
  day: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.row,
    backgroundColor: colors.popover,
  },
  time: { width: 48 },
  details: { flex: 1 },
  title: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
}));
