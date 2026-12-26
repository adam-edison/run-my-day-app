import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import { cardPadding, type RowNoteProps } from '../layout.domain';

export function RowNote({ children }: RowNoteProps) {
  return <View style={styles.note}>{children}</View>;
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: cardPadding, paddingVertical: spacing.sm },
});
