import { historyKindLabels, toUnbrokenChangeText } from '@run-my-day/core/history-screen';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import MessageSquare from 'lucide-react-native/icons/message-square';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { HistoryDaysProps } from '../history.domain';

const kindIcons = {
  routine: RefreshCw,
  task: SquareCheck,
  step: CircleCheck,
  comment: MessageSquare,
};

export function HistoryDays({ days }: HistoryDaysProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View style={styles.days}>
      {days.map(day => (
        <View key={day.date} role="list" aria-label={day.label}>
          <ThemedText style={styles.dayLabel}>{day.label}</ThemedText>
          {day.entries.map(entry => {
            const Icon = kindIcons[entry.kind];
            return (
              <View key={entry.id} role="listitem" style={styles.row}>
                <ThemedText variant="muted" style={styles.time}>
                  {entry.time}
                </ThemedText>
                <View style={styles.icon}>
                  <Icon
                    size={14}
                    color={colors.mutedForeground}
                    strokeWidth={iconStrokeWidth}
                    aria-hidden
                  />
                </View>
                <View style={styles.details}>
                  <ThemedText style={styles.title}>{entry.title}</ThemedText>
                  {entry.routineName === null ? null : (
                    <ThemedText variant="muted" style={styles.change}>
                      {entry.routineName}
                    </ThemedText>
                  )}
                  <ThemedText variant="muted" style={styles.change}>
                    {toUnbrokenChangeText(entry.change)}
                  </ThemedText>
                </View>
                <ThemedText variant="muted" style={styles.kind}>
                  {historyKindLabels[entry.kind]}
                </ThemedText>
              </View>
            );
          })}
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  time: { width: 44, textAlign: 'right', fontSize: fontSize.caption },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  details: { flex: 1 },
  title: { color: colors.foreground, fontFamily: fontFamily.semibold, fontSize: fontSize.body },
  change: { fontSize: fontSize.caption },
  kind: { fontSize: fontSize.caption },
}));
