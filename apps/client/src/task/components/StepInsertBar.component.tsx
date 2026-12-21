import X from 'lucide-react-native/icons/x';
import { StyleSheet, View } from 'react-native';

import { LabeledIconButton } from '../../form/components/LabeledIconButton.component';
import { useCloseRequest } from '../../layout/hooks/use-close-request.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import type { StepInsertBarProps } from '../step.domain';

export function StepInsertBar({ onCancel }: StepInsertBarProps) {
  useCloseRequest(true, onCancel);

  return (
    <View role="toolbar" aria-label="Insert a step" style={styles.bar}>
      <ThemedText variant="muted" aria-live="polite" style={styles.status}>
        Tap where the new step goes.
      </ThemedText>
      <View style={styles.cancel}>
        <LabeledIconButton label="Cancel" shortLabel="Cancel" icon={X} onPress={onCancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center' },
  status: { flex: 1, paddingHorizontal: spacing.md },
  cancel: { flexDirection: 'row', width: spacing.xxxl * 2 },
});
