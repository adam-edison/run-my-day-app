import Square from 'lucide-react-native/icons/square';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { spacing } from '../../theme/theme.domain';
import type { StopRunButtonProps } from '../routine-run.domain';

export function StopRunButton({ routineName, onStop }: StopRunButtonProps) {
  const [isStopOpen, setIsStopOpen] = useState(false);

  return (
    <>
      <Button
        title="Stop"
        variant="destructive"
        icon={Square}
        onPress={() => setIsStopOpen(true)}
      />
      <Dialog
        title={`Stop ${routineName}?`}
        isOpen={isStopOpen}
        onClose={() => setIsStopOpen(false)}
      >
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button title="Stop" variant="destructive" onPress={onStop} />
          </View>
          <View style={styles.action}>
            <Button title="Keep running" variant="primary" onPress={() => setIsStopOpen(false)} />
          </View>
        </View>
      </Dialog>
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
