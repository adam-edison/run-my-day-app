import { toMonthTitle, toShiftedMonth } from '@run-my-day/core/task';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Circle from 'lucide-react-native/icons/circle';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { CalendarHeaderProps } from '../repeat.domain';

export function CalendarHeader({ month, onChangeMonth, onShowThisMonth }: CalendarHeaderProps) {
  const previousMonth = toShiftedMonth(month, -1);
  const nextMonth = toShiftedMonth(month, 1);

  return (
    <View style={styles.header}>
      <ThemedText variant="label" aria-live="polite" style={styles.title}>
        {toMonthTitle(month)}
      </ThemedText>
      <IconButton
        label="Show the previous month"
        icon={ChevronLeft}
        onPress={() => onChangeMonth(previousMonth)}
      />
      <IconButton label="Show this month" icon={Circle} onPress={onShowThisMonth} />
      <IconButton
        label="Show the next month"
        icon={ChevronRight}
        onPress={() => onChangeMonth(nextMonth)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1 },
});
