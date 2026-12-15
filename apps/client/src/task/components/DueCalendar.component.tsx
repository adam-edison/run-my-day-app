import { isBeforeFirstEndDate } from '@run-my-day/core/due-dialog';
import { isInMonth, toCalendarWeeks, toWeekdayHeaders } from '@run-my-day/core/task';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DueCalendarProps } from '../due.domain';
import { CalendarDay } from './CalendarDay.component';
import { CalendarHeader } from './CalendarHeader.component';

export function DueCalendar({
  draft,
  month,
  shadedDates,
  firstDayOfWeek,
  firstDate = '',
  chosenDates = [],
  canEdit,
  onPressDate,
  onShiftMonth,
  onShowThisMonth,
}: DueCalendarProps) {
  const weeks = toCalendarWeeks(month, firstDayOfWeek);
  const weekdays = toWeekdayHeaders(firstDayOfWeek);

  return (
    <View role="group" aria-label="Calendar">
      <CalendarHeader month={month} onShiftMonth={onShiftMonth} onShowThisMonth={onShowThisMonth} />
      <View style={styles.week} aria-hidden>
        {weekdays.map(({ day, letter }) => (
          <ThemedText key={day} variant="muted" style={styles.weekday}>
            {letter}
          </ThemedText>
        ))}
      </View>
      {weeks.map(week => (
        <View key={week[0]} style={styles.week}>
          {week.map(date => (
            <CalendarDay
              key={date}
              date={date}
              isInMonth={isInMonth(date, month)}
              isChosen={date === draft || chosenDates.includes(date)}
              isShaded={shadedDates.includes(date)}
              isBeforeFirstDate={isBeforeFirstEndDate(date, firstDate)}
              canEdit={canEdit}
              onPressDate={onPressDate}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: spacing.xxs },
  weekday: { flex: 1, textAlign: 'center' },
});
