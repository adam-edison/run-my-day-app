import { daysOfTheWeek } from '@run-my-day/core/day-and-time';
import { shortDayNames } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { DAY_LABELS } from '../../day-and-time/day-and-time.messages';
import { ChoicePill } from '../../form/components/ChoicePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatDaysProps } from '../repeat.domain';

export function RepeatDays({ days, canEdit, onChangeDays }: RepeatDaysProps) {
  return (
    <View style={styles.section}>
      <ThemedText variant="label">On days</ThemedText>
      <View role="group" aria-label="On days" style={styles.options}>
        {daysOfTheWeek.map(day => {
          const isChosen = days.includes(day);

          return (
            <ChoicePill
              key={day}
              role="checkbox"
              label={DAY_LABELS[day]}
              text={shortDayNames[day]}
              isChosen={isChosen}
              isDisabled={!canEdit}
              onPress={() =>
                onChangeDays(isChosen ? days.filter(chosen => chosen !== day) : [...days, day])
              }
            />
          );
        })}
      </View>
      <ThemedText variant="muted">
        With no day chosen, the task repeats on the day of the week it was due when you set the
        repeat. When the task repeats by completion date, it uses the day of the week you complete
        it.
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
