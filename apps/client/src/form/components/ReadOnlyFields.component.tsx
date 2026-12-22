import { StyleSheet, View } from 'react-native';

import { spacing } from '../../theme/theme.domain';
import type { ReadOnlyFieldsProps } from '../read-only-fields.domain';

export function ReadOnlyFields({ isReadOnly, hasGap = true, children }: ReadOnlyFieldsProps) {
  return (
    <View
      aria-disabled={isReadOnly}
      pointerEvents={isReadOnly ? 'none' : 'auto'}
      style={[hasGap && styles.fields, isReadOnly && styles.readOnly]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.md },
  readOnly: { opacity: 0.5 },
});
