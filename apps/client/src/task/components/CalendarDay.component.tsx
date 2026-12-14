import { toDateLabel, toDayOfMonth } from '@run-my-day/core/task';
import { Pressable, Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import type { CalendarDayProps } from '../due.domain';

export function CalendarDay({ date, isInMonth, isChosen, canEdit, onPressDate }: CalendarDayProps) {
  const styles = useStyles();

  return (
    <View style={styles.cell}>
      <Pressable
        role="button"
        aria-label={toDateLabel(date)}
        aria-pressed={isChosen}
        disabled={!canEdit}
        style={[styles.day, isChosen && styles.chosenDay]}
        onPress={() => onPressDate(date)}
      >
        <Text
          style={[styles.text, !isInMonth && styles.outsideText, isChosen && styles.chosenText]}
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
  chosenDay: { backgroundColor: colors.primary },
  text: { color: colors.foreground, fontFamily: fontFamily.regular, fontSize: fontSize.label },
  outsideText: { color: colors.mutedForeground },
  chosenText: { color: colors.primaryForeground, fontFamily: fontFamily.medium },
}));
