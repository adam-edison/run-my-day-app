import { historyKindLabels } from '@run-my-day/core/history-screen';
import { Pressable, View } from 'react-native';

import { RowListItem } from '../../layout/components/RowListItem.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { HistoryDaysProps } from '../history.domain';
import { HistoryKindIcon } from './HistoryKindIcon.component';

export function HistoryDays({ days, onOpenEntry }: HistoryDaysProps) {
  const styles = useStyles();

  return (
    <View>
      {days.map(day => (
        <View key={day.date} role="list" aria-label={day.label}>
          <ThemedText style={styles.dayLabel}>{day.label}</ThemedText>
          {day.entries.map((entry, index) => (
            <RowListItem key={entry.id} index={index} style={styles.item}>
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
            </RowListItem>
          ))}
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  dayLabel: {
    paddingTop: 9,
    paddingHorizontal: cardPadding,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
  item: { paddingHorizontal: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 49,
    paddingHorizontal: cardPadding,
    paddingVertical: 6,
  },
  time: { width: 36, fontSize: fontSize.caption },
  details: { flex: 1 },
  title: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: fontSize.body },
  change: { fontSize: fontSize.caption },
  kind: { fontSize: fontSize.caption },
}));
