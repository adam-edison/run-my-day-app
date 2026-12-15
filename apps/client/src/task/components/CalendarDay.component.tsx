import { toDateLabel, toDayOfMonth } from '@run-my-day/core/task';
import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { CalendarDayProps } from '../due.domain';

export function CalendarDay({
  date,
  isInMonth,
  isChosen,
  isShaded,
  isBeforeFirstDate,
  canEdit,
  onPressDate,
}: CalendarDayProps) {
  const styles = useStyles();
  const dateLabel = toDateLabel(date);

  return (
    <View style={styles.cell}>
      <Pressable
        role="button"
        aria-label={isShaded ? `${dateLabel}, comes due again` : dateLabel}
        aria-pressed={isChosen}
        disabled={!canEdit || isBeforeFirstDate}
        style={[
          styles.day,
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
            isShaded && styles.shadedText,
            isChosen && styles.chosenText,
          ]}
        >
          {toDayOfMonth(date)}
        </Text>
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  cell: { flex: 1, minWidth: 0, alignItems: 'center' },
  day: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 30,
    borderRadius: radius.pill,
  },
  shadedDay: { backgroundColor: colors.accent },
  chosenDay: { backgroundColor: colors.primary },
  unavailableDay: { opacity: 0.35 },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.label },
  shadedText: { color: colors.accentForeground },
  outsideText: { color: colors.mutedForeground },
  chosenText: { color: colors.primaryForeground, fontFamily: fontFamily.medium },
}));
