import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import type { ChoiceFieldLabelProps } from '../form.domain';

export function ChoiceFieldLabel({ label, description }: ChoiceFieldLabelProps) {
  return (
    <View style={styles.text}>
      <ThemedText style={styles.label}>{label}</ThemedText>
      {description !== undefined && <ThemedText variant="muted">{description}</ThemedText>}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { flexShrink: 1, gap: 4, minWidth: 0 },
  label: { fontFamily: fontFamily.medium },
});
