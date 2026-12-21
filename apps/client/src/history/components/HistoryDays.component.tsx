import { historyKindLabels } from '@run-my-day/core/history-screen';
import { Pressable, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { HistoryDaysProps } from '../history.domain';
import { HistoryKindIcon } from './HistoryKindIcon.component';

export function HistoryDays({ days, onOpenEntry }: HistoryDaysProps) {
  const styles = useStyles();

  return (
    <View style={styles.days}>
      {days.map(day => (
        <View key={day.date} role="list" aria-label={day.label}>
          <ThemedText style={styles.dayLabel}>{day.label}</ThemedText>
          {day.entries.map(entry => (
            <View key={entry.id} role="listitem" style={styles.item}>
              <Pressable
                role="button"
                aria-label={`${entry.time}, ${entry.title}, ${entry.change}, ${historyKindLabels[entry.kind]}`}
                style={styles.row}
                onPress={() => onOpenEntry(entry.id)}
              >
                <ThemedText variant="muted" style={styles.time}>
                  {entry.time}
                </ThemedText>
                <HistoryKindIcon kind={entry.kind} />
                <View style={styles.details}>
                  <ThemedText style={styles.title}>{entry.title}</ThemedText>
                  {entry.routineName === null ? null : (
                    <ThemedText variant="muted" style={styles.change}>
                      {entry.routineName}
                    </ThemedText>
                  )}
                  <ThemedText variant="muted" style={styles.change}>
                    {entry.change}
                  </ThemedText>
                </View>
                <ThemedText variant="muted" style={styles.kind}>
                  {historyKindLabels[entry.kind]}
                </ThemedText>
              </Pressable>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  days: { gap: spacing.lg },
  dayLabel: {
    paddingBottom: spacing.sm,
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
  item: { borderTopWidth: 1, borderTopColor: colors.border },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  time: { width: 44, textAlign: 'right', fontSize: fontSize.caption },
  details: { flex: 1 },
  title: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: fontSize.body },
  change: { fontSize: fontSize.caption },
  kind: { fontSize: fontSize.caption },
}));
