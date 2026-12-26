import { toMonthTitle } from '@run-my-day/core/task';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Circle from 'lucide-react-native/icons/circle';
import { StyleSheet, View } from 'react-native';

import { FieldIconButton } from '../../form/components/FieldIconButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import type { CalendarHeaderProps } from '../due.domain';

export function CalendarHeader({ month, onShiftMonth, onShowThisMonth }: CalendarHeaderProps) {
  return (
    <View style={styles.header}>
      <ThemedText aria-live="polite" style={styles.title}>
        {toMonthTitle(month)}
      </ThemedText>
      <FieldIconButton
        label="Show the previous month"
        icon={ChevronLeft}
        onPress={() => onShiftMonth(-1)}
      />
      <FieldIconButton label="Show this month" icon={Circle} onPress={onShowThisMonth} />
      <FieldIconButton
        label="Show the next month"
        icon={ChevronRight}
        onPress={() => onShiftMonth(1)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 3, paddingRight: 3 },
  title: { flex: 1, minWidth: 0, fontFamily: fontFamily.semibold },
});
