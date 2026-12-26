import { toShortcutDate, toWeekdayAndDayText } from '@run-my-day/core/task';
import CalendarArrowRight from 'lucide-react-native/icons/calendar-arrow-right';
import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';
import Sunrise from 'lucide-react-native/icons/sunrise';
import { Pressable, Text, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { DueShortcutChoice, DueShortcutsProps } from '../due.domain';

const shortcuts: DueShortcutChoice[] = [
  { shortcut: 'today', label: 'Today', icon: Sun, isDateShown: true },
  { shortcut: 'tomorrow', label: 'Tomorrow', icon: Sunrise, isDateShown: true },
  { shortcut: 'nextWeek', label: 'Next week', icon: CalendarArrowRight, isDateShown: false },
  { shortcut: 'nextMonth', label: 'Next month', icon: Moon, isDateShown: false },
];

export function DueShortcuts({ today, canEdit, onChooseShortcut }: DueShortcutsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="toolbar" aria-label="Date shortcuts" style={styles.row}>
      {shortcuts.map(({ shortcut, label, icon: Icon, isDateShown }) => {
        const date = toShortcutDate(shortcut, today);
        const dateText = isDateShown ? toWeekdayAndDayText(date) : null;

        return (
          <Pressable
            key={shortcut}
            role="button"
            aria-label={dateText === null ? label : `${label} (${dateText})`}
            disabled={!canEdit}
            style={[styles.button, !canEdit && styles.disabled]}
            onPress={() => onChooseShortcut(shortcut)}
          >
            <Icon size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
            <Text style={styles.text}>{label}</Text>
            {dateText !== null && <Text style={styles.date}>{dateText}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', paddingHorizontal: 9 },
  button: { flex: 1, height: 60, alignItems: 'center', paddingTop: 6, gap: 2 },
  disabled: { opacity: 0.42 },
  text: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    lineHeight: 15,
  },
  date: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.regular,
    fontSize: 11,
    lineHeight: 13,
  },
}));
