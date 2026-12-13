import CalendarPlus2 from 'lucide-react-native/icons/calendar-plus-2';
import Moon from 'lucide-react-native/icons/moon';
import SquareArrowRight from 'lucide-react-native/icons/square-arrow-right';
import Sun from 'lucide-react-native/icons/sun';
import Sunrise from 'lucide-react-native/icons/sunrise';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { spacing } from '../../theme/theme.domain';
import type { DueShortcutChoice, DueShortcutsProps } from '../repeat.domain';

const shortcuts: DueShortcutChoice[] = [
  { shortcut: 'today', label: 'Today', icon: Sun },
  { shortcut: 'tomorrow', label: 'Tomorrow', icon: Sunrise },
  { shortcut: 'nextWeek', label: 'Next week', icon: CalendarPlus2 },
  { shortcut: 'nextMonth', label: 'Next month', icon: Moon },
];

export function DueShortcuts({
  canEdit,
  canSkip,
  isRepeating,
  onChooseShortcut,
  onSkipOccurrence,
}: DueShortcutsProps) {
  return (
    <View role="toolbar" aria-label="Date shortcuts" style={styles.row}>
      {shortcuts.map(({ shortcut, label, icon }) => (
        <IconButton
          key={shortcut}
          label={label}
          caption={label}
          icon={icon}
          disabled={!canEdit}
          onPress={() => onChooseShortcut(shortcut)}
        />
      ))}
      {isRepeating && (
        <IconButton
          label="Skip the occurrence"
          caption="Skip the occurrence"
          icon={SquareArrowRight}
          disabled={!canEdit || !canSkip}
          onPress={onSkipOccurrence}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
});
