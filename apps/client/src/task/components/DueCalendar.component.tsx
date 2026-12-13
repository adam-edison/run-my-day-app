import { daysOfTheWeek } from '@run-my-day/core/day-and-time';
import { shortDayNames, toCalendarWeeks } from '@run-my-day/core/task';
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
  chosenDates,
  shadedDates,
  firstDayOfWeek,
  canEdit,
  onPressDate,
}: DueCalendarProps) {
  const focusMonth = focusDate.slice(0, 7);
  const [shown, setShown] = useState({ focusMonth, month: focusMonth });
  const month = shown.focusMonth === focusMonth ? shown.month : focusMonth;

  const weeks = toCalendarWeeks(month, firstDayOfWeek);
  const start = daysOfTheWeek.indexOf(firstDayOfWeek);
  const weekdays = [...daysOfTheWeek.slice(start), ...daysOfTheWeek.slice(0, start)];

  return (
    <View role="group" aria-label={label} style={styles.calendar}>
      <CalendarHeader
        month={month}
        onChangeMonth={chosen => setShown({ focusMonth, month: chosen })}
        onShowCurrentMonth={() => setShown({ focusMonth, month: focusMonth })}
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
              isInMonth={date.startsWith(month)}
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
  calendar: { gap: spacing.xs },
  week: { flexDirection: 'row', gap: spacing.xs },
  weekday: { flex: 1, textAlign: 'center' },
});
