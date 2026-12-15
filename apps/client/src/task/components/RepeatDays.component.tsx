import { dayNames, shortDayNames } from '@run-my-day/core/day-and-time';
import { StyleSheet, View } from 'react-native';

import { ChoicePill } from '../../form/components/ChoicePill.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { CustomRepeatPageProps } from '../repeat.domain';

export function RepeatDays({ draft, days, canEdit, onToggleDay }: CustomRepeatPageProps) {
  return (
    <View style={styles.section}>
      <ThemedText variant="label">On days</ThemedText>
      <View role="group" aria-label="On days" style={styles.options}>
        {days.map(day => (
          <ChoicePill
            key={day}
            label={dayNames[day]}
            text={shortDayNames[day]}
            isChosen={draft.days.includes(day)}
            isDisabled={!canEdit}
            onPress={() => onToggleDay(day)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
