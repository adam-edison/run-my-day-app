import { StyleSheet } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';

export function ReadUntilNote({ text }: { text: string }) {
  return (
    <ThemedText variant="muted" style={styles.note}>
      {text}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  note: { paddingVertical: 18, paddingHorizontal: cardPadding, fontSize: 14, lineHeight: 20 },
});
