import {
  isInMonth,
  shortDayNames,
  toCalendarMonth,
  toCalendarWeeks,
  toWeekdayOrder,
} from '@run-my-day/core/task';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { DueCalendarProps } from '../repeat.domain';
import { CalendarDay } from './CalendarDay.component';
import { CalendarHeader } from './CalendarHeader.component';

export function DueCalendar({
  label,
  focusDate,
  today,
  chosenDates,
  shadedDates,
  firstDayOfWeek,
  canEdit,
  onPressDate,
}: DueCalendarProps) {
  const focusMonth = toCalendarMonth(focusDate);
  const [shown, setShown] = useState({ focusMonth, month: focusMonth });
  const month = shown.focusMonth === focusMonth ? shown.month : focusMonth;

  const weeks = toCalendarWeeks(month, firstDayOfWeek);
  const weekdays = toWeekdayOrder(firstDayOfWeek);

  return (
    <View role="group" aria-label={label} style={styles.calendar}>
      <CalendarHeader
        month={month}
        onChangeMonth={chosen => setShown({ focusMonth, month: chosen })}
        onShowThisMonth={() => setShown({ focusMonth, month: toCalendarMonth(today) })}
      />
      <View style={styles.week} aria-hidden>
        {weekdays.map(day => (
          <ThemedText key={day} variant="muted" style={styles.weekday}>
            {shortDayNames[day].charAt(0)}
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
              isChosen={chosenDates.includes(date)}
              isShaded={shadedDates.includes(date)}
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
  calendar: { gap: spacing.xxs },
  week: { flexDirection: 'row', gap: spacing.xxs },
  weekday: { flex: 1, textAlign: 'center' },
});
