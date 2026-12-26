import { dayNames, shortDayNames } from '@run-my-day/core/day-and-time';
import { StyleSheet, View } from 'react-native';

import { ChoicePill } from '../../form/components/ChoicePill.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { CustomRepeatPageProps } from '../repeat.domain';

export function RepeatDays({ draft, days, canEdit, onToggleDay }: CustomRepeatPageProps) {
  return (
    <View style={styles.section}>
      <ThemedText style={styles.label}>On days</ThemedText>
      <View role="group" aria-label="On days" style={styles.options}>
        {days.map(day => (
          <ChoicePill
            key={day}
            label={dayNames[day]}
            text={shortDayNames[day]}
            isStretched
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
  section: { gap: 7, paddingHorizontal: cardPadding, paddingVertical: 10 },
  label: { fontFamily: fontFamily.medium, fontSize: fontSize.button },
  options: { flexDirection: 'row', gap: spacing.xs },
});
