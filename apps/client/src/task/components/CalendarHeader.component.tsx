import { toMonthTitle } from '@run-my-day/core/task';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Circle from 'lucide-react-native/icons/circle';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { CalendarHeaderProps } from '../due.domain';

export function CalendarHeader({ month, onShiftMonth, onShowThisMonth }: CalendarHeaderProps) {
  return (
    <View style={styles.header}>
      <ThemedText variant="label" aria-live="polite" style={styles.title}>
        {toMonthTitle(month)}
      </ThemedText>
      <IconButton
        label="Show the previous month"
        icon={ChevronLeft}
        onPress={() => onShiftMonth(-1)}
      />
      <IconButton label="Show this month" icon={Circle} onPress={onShowThisMonth} />
      <IconButton label="Show the next month" icon={ChevronRight} onPress={() => onShiftMonth(1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1, minWidth: 0 },
});
