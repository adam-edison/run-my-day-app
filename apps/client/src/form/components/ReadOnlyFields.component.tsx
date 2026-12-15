import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { ReadOnlyFieldsProps } from '../form.domain';

export function ReadOnlyFields({ isReadOnly, children }: ReadOnlyFieldsProps) {
  return (
    <View
      aria-disabled={isReadOnly}
      pointerEvents={isReadOnly ? 'none' : 'auto'}
      style={[styles.fields, isReadOnly && styles.readOnly]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.md },
  readOnly: { opacity: 0.5 },
});
