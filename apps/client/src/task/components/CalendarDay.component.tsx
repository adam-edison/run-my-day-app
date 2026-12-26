import { toDateLabel, toDayOfMonth } from '@run-my-day/core/task';
import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { CalendarDayProps } from '../due.domain';

export function CalendarDay({
  date,
  isInMonth,
  isChosen,
  isShaded,
  isToday,
  isBeforeFirstDate,
  canEdit,
  onPressDate,
}: CalendarDayProps) {
  const styles = useStyles();
  const dateLabel = toDateLabel(date);

  return (
    <Pressable
      role="button"
      aria-label={isShaded ? `${dateLabel}, comes due again` : dateLabel}
      aria-pressed={isChosen}
      disabled={!canEdit || isBeforeFirstDate}
      style={[
        styles.day,
        isToday && styles.today,
        isShaded && styles.shadedDay,
        isChosen && styles.chosenDay,
        isBeforeFirstDate && styles.unavailableDay,
      ]}
      onPress={() => onPressDate(date)}
    >
      <Text
        style={[
          styles.text,
          !isInMonth && styles.outsideText,
          isToday && styles.todayText,
          isChosen && styles.chosenText,
        ]}
      >
        {toDayOfMonth(date)}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  day: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 0,
    height: 33,
    borderWidth: 1,
    borderColor: 'transparent',
    borderRadius: radius.base,
  },
  today: { borderColor: colors.foreground },
  shadedDay: { backgroundColor: colors.repeatDay },
  chosenDay: { backgroundColor: colors.primary },
  unavailableDay: { opacity: 0.35 },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.button },
  todayText: { fontFamily: fontFamily.semibold },
  outsideText: { color: colors.mutedForeground },
  chosenText: { color: colors.primaryForeground, fontFamily: fontFamily.semibold },
}));
