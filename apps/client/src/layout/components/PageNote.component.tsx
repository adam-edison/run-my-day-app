import { StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize } from '../../theme/theme.domain';
import { cardPadding } from '../layout.domain';
import type { PageNoteProps } from '../setting-row.domain';

export function PageNote({ isLive = false, children }: PageNoteProps) {
  return (
    <ThemedText variant="muted" aria-live={isLive ? 'polite' : undefined} style={styles.note}>
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  note: {
    paddingHorizontal: cardPadding,
    paddingVertical: 13,
    fontSize: fontSize.label,
    lineHeight: 20,
  },
});
