import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { PlanDayFrameProps } from '../task-view-plan.domain';

export function PlanDayFrame({ day, timeText, height, children }: PlanDayFrameProps) {
  const styles = useStyles();
  const { name, dayOfMonth, isToday } = day;

  return (
    <View
      role="listitem"
      aria-label={`${name} ${dayOfMonth}`}
      style={[styles.day, isToday && styles.today, { height }]}
    >
      <View style={styles.when}>
        <ThemedText numberOfLines={1} style={styles.date}>
          <ThemedText style={styles.name}>{name}</ThemedText>
          <ThemedText variant="muted" style={styles.date}>{` ${dayOfMonth}`}</ThemedText>
        </ThemedText>
        {timeText !== null && (
          <ThemedText variant="muted" numberOfLines={1} style={styles.time}>
            {timeText}
          </ThemedText>
        )}
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  day: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  today: { backgroundColor: colors.now },
  when: { width: 80, paddingTop: 13, paddingLeft: 15 },
  date: { fontSize: 14, lineHeight: 18 },
  name: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 18 },
  time: { fontSize: 12, lineHeight: 15 },
  content: { flex: 1, minWidth: 0 },
}));
