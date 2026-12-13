import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { RepeatCustomFieldsProps } from '../repeat.domain';
import { SPECIFIC_DATES_HINT } from '../task.messages';
import { DueCalendar } from './DueCalendar.component';

export function RepeatSpecificDates({
  repeat,
  focusDate,
  today,
  firstDayOfWeek,
  canEdit,
  onChangeRepeat,
}: RepeatCustomFieldsProps) {
  const { dates } = repeat;

  return (
    <View style={styles.section}>
      <ThemedText variant="muted">{SPECIFIC_DATES_HINT}</ThemedText>
      <DueCalendar
        label="Specific dates"
        focusDate={focusDate}
        today={today}
        chosenDates={dates}
        shadedDates={[]}
        firstDayOfWeek={firstDayOfWeek}
        canEdit={canEdit}
        onPressDate={date => {
          const isChosen = dates.includes(date);
          const nextDates = isChosen ? dates.filter(chosen => chosen !== date) : [...dates, date];
          onChangeRepeat({ ...repeat, dates: nextDates });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
