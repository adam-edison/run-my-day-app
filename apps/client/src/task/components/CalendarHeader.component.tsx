import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Circle from 'lucide-react-native/icons/circle';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { CalendarHeaderProps } from '../repeat.domain';
import { toMonthLabel } from '../task.messages';

const monthsPerYear = 12;

export function CalendarHeader({ month, onChangeMonth, onShowCurrentMonth }: CalendarHeaderProps) {
  const previousMonth = toShiftedMonth(month, -1);
  const nextMonth = toShiftedMonth(month, 1);

  return (
    <View style={styles.header}>
      <ThemedText variant="label" aria-live="polite" style={styles.title}>
        {toMonthLabel(month)}
      </ThemedText>
      <IconButton
        label="Show the previous month"
        icon={ChevronLeft}
        onPress={() => onChangeMonth(previousMonth)}
      />
      <IconButton label="Show the chosen month" icon={Circle} onPress={onShowCurrentMonth} />
      <IconButton
        label="Show the next month"
        icon={ChevronRight}
        onPress={() => onChangeMonth(nextMonth)}
      />
    </View>
  );
}

function toShiftedMonth(month: string, change: number): string {
  const [year = 0, monthNumber = 1] = month.split('-').map(Number);
  const index = year * monthsPerYear + monthNumber - 1 + change;
  const shiftedYear = Math.floor(index / monthsPerYear);
  const shiftedMonth = String((index % monthsPerYear) + 1).padStart(2, '0');
  return `${shiftedYear}-${shiftedMonth}`;
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1 },
});
