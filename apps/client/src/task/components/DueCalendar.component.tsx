import { isBeforeFirstEndDate } from '@run-my-day/core/due-dialog';
import { isInMonth, toCalendarWeeks, toWeekdayHeaders } from '@run-my-day/core/task';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { DueCalendarProps } from '../due.domain';
import { CalendarDay } from './CalendarDay.component';
import { CalendarHeader } from './CalendarHeader.component';

export function DueCalendar({
  draft,
  month,
  today,
  shadedDates,
  firstDayOfWeek,
  firstDate = '',
  chosenDates = [],
  isInPage = false,
  canEdit,
  onPressDate,
  onShiftMonth,
  onShowThisMonth,
}: DueCalendarProps) {
  const weeks = toCalendarWeeks(month, firstDayOfWeek);
  const weekdays = toWeekdayHeaders(firstDayOfWeek);
  const styles = useStyles();

  return (
    <View
      role="group"
      aria-label="Calendar"
      style={[styles.calendar, isInPage && styles.pageCalendar]}
    >
      <CalendarHeader month={month} onShiftMonth={onShiftMonth} onShowThisMonth={onShowThisMonth} />
      <View style={styles.weekdays} aria-hidden>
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
              isToday={date === today}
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

const useStyles = themedStyles(colors => ({
  calendar: { gap: spacing.xxs },
  pageCalendar: {
    paddingHorizontal: 12,
    paddingBottom: 5,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  weekdays: { flexDirection: 'row', gap: spacing.xxs, height: 20 },
  week: { flexDirection: 'row', gap: spacing.xxs },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12.5, lineHeight: 20 },
}));
