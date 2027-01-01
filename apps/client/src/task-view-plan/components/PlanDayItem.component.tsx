import { StyleSheet, View } from 'react-native';

import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import { planRowHeight, toPlanItemHeight } from '../plan-items.helpers';
import type { PlanDayItemProps } from '../task-view-plan.domain';
import { NO_TASKS_TEXT, toPlanRowLabel } from '../task-view-plan.messages';
import { PlanDayFrame } from './PlanDayFrame.component';

export function PlanDayItem({ day }: PlanDayItemProps) {
  const { timeText, rows } = day;
  const height = toPlanItemHeight({ type: 'day', key: day.date, day });

  return (
    <PlanDayFrame day={day} timeText={timeText} height={height}>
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
        </RowLink>
      ))}
    </PlanDayFrame>
  );
}

const styles = StyleSheet.create({
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: planRowHeight,
    paddingLeft: 8,
    paddingRight: 15,
  },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold, lineHeight: 20 },
});
