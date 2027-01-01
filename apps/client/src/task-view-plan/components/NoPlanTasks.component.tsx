import { StyleSheet, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { planRowHeight } from '../plan-items.helpers';

export function NoPlanTasks({ text }: { text: string }) {
  return (
    <View style={styles.row}>
      <ThemedText variant="muted">{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { justifyContent: 'center', height: planRowHeight, paddingHorizontal: cardPadding },
});
