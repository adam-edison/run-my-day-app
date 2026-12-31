import { StyleSheet, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { planRowHeight } from '../plan-items.helpers';
import { NO_TASKS_TEXT } from '../task-view-plan.messages';

export function NoPlanTasks() {
  return (
    <View style={styles.row}>
      <ThemedText variant="muted">{NO_TASKS_TEXT}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'center', height: planRowHeight, paddingHorizontal: cardPadding },
});
