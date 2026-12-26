import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { StopRunDialogProps } from '../routine-run.domain';

export function StopRunDialog({ routineName, isOpen, onStop, onClose }: StopRunDialogProps) {
  return (
    <Dialog title={`Stop ${routineName}?`} isOpen={isOpen} onClose={onClose}>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button title="Stop" variant="destructive" onPress={onStop} />
        </View>
        <View style={styles.action}>
          <Button title="Keep running" variant="primary" onPress={onClose} />
        </View>
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
