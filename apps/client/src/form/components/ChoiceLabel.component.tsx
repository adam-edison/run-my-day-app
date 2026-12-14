import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontFamily } from '../../theme/theme.domain';
import type { ChoiceLabelProps } from '../form.domain';

export function ChoiceLabel({ label, description, isShown }: ChoiceLabelProps) {
  if (!isShown) {
    return null;
  }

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
