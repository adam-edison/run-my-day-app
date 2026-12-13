import { Pressable, Text } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { CalendarDayProps } from '../repeat.domain';
import { toDateLabel } from '../task.messages';

export function CalendarDay({
  date,
  isInMonth,
  isChosen,
  isShaded,
  canEdit,
  onPressDate,
}: CalendarDayProps) {
  const styles = useStyles();
  const dayText = date.slice(-2);
  const day = Number(dayText);

  return (
    <Pressable
      role="button"
      aria-label={toDateLabel(date)}
      aria-selected={isChosen}
      disabled={!canEdit}
      style={[styles.day, isShaded && styles.shadedDay, isChosen && styles.chosenDay]}
      onPress={() => onPressDate(date)}
    >
      <Text style={[styles.text, !isInMonth && styles.outsideText, isChosen && styles.chosenText]}>
        {day}
      </Text>
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  day: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    aspectRatio: 1,
    maxHeight: 40,
    borderRadius: radius.pill,
  },
  shadedDay: { backgroundColor: colors.accent },
  chosenDay: { backgroundColor: colors.primary },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.label },
  outsideText: { color: colors.mutedForeground },
  chosenText: { color: colors.primaryForeground, fontFamily: fontFamily.medium },
}));
