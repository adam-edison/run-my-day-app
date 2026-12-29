import { View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { OverduePill } from '../../task/components/OverduePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { planRowHeight, toPlanItemHeight } from '../plan-items.helpers';
import type { PlanDayItemProps } from '../task-view-plan.domain';
import { NO_TASKS_TEXT, toPlanRowLabel } from '../task-view-plan.messages';

export function PlanDayItem({ day }: PlanDayItemProps) {
  const styles = useStyles();
  const { name, dayOfMonth, timeText, isToday, rows } = day;
  const height = toPlanItemHeight({ type: 'day', key: day.date, day });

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
      <View style={styles.tasks}>
        {rows.length === 0 && (
          <View style={styles.task}>
            <ThemedText variant="muted">{NO_TASKS_TEXT}</ThemedText>
          </View>
        )}
        {rows.map(row => (
          <RowLink
            key={row.id}
            pathname="/tasks/[id]"
            id={row.id}
            label={toPlanRowLabel(row)}
            isDisabled={false}
            style={styles.task}
          >
            <ThemedText numberOfLines={2} style={styles.title}>
              {row.title}
            </ThemedText>
            {row.isOverdue && <OverduePill text={row.detail} />}
          </RowLink>
        ))}
      </View>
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
  tasks: { flex: 1, minWidth: 0 },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: planRowHeight,
    paddingLeft: 8,
    paddingRight: 15,
  },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, lineHeight: 20 },
}));
