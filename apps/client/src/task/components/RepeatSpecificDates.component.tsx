import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { type CustomRepeatPageProps, specificDatesHint } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';

export function RepeatSpecificDates({ draft, calendar, canEdit }: CustomRepeatPageProps) {
  return (
    <View style={styles.section}>
      <ThemedText variant="muted">{specificDatesHint}</ThemedText>
      <DueCalendar
        {...calendar}
        draft=""
        chosenDates={draft.dates}
        shadedDates={[]}
        canEdit={canEdit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
});
