import { StyleSheet, View } from 'react-native';

import { LinkRow } from '../../layout/components/LinkRow.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize, spacing } from '../../theme/theme.domain';
import type { RoutineItemsProps } from '../routine.domain';
import { toEntrySummaryText } from '../routine.messages';

export function RoutineItems({ routines }: RoutineItemsProps) {
  return (
    <View role="list" aria-label="Routines" style={styles.list}>
      {routines.map(routine => (
        <LinkRow
          key={routine.id}
          href={{ pathname: '/routines/[id]', params: { id: routine.id } }}
          title={routine.name}
        >
          <ThemedText variant="muted" style={styles.caption}>
            {toEntrySummaryText(routine.entries)}
          </ThemedText>
        </LinkRow>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  caption: { fontSize: fontSize.caption },
});
