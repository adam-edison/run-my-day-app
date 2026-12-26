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
  { shortcut: 'today', label: 'Today', icon: Sun },
  { shortcut: 'tomorrow', label: 'Tomorrow', icon: Sunrise },
  { shortcut: 'nextWeek', label: 'Next week', icon: CalendarArrowRight },
  { shortcut: 'nextMonth', label: 'Next month', icon: Moon },
];

export function DueShortcuts({ canEdit, onChooseShortcut }: DueShortcutsProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <View role="toolbar" aria-label="Date shortcuts" style={styles.row}>
      {shortcuts.map(({ shortcut, label, icon: Icon }) => (
        <Pressable
          key={shortcut}
          role="button"
          disabled={!canEdit}
          style={[styles.button, !canEdit && styles.disabled]}
          onPress={() => onChooseShortcut(shortcut)}
        >
          <Icon size={17} color={colors.foreground} strokeWidth={iconStrokeWidth} aria-hidden />
          <Text style={styles.text}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: { flexDirection: 'row', paddingHorizontal: 9 },
  button: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', gap: 2 },
  disabled: { opacity: 0.42 },
  text: {
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    lineHeight: 15,
  },
}));
