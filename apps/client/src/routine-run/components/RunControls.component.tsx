import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunControlsProps } from '../routine-run.domain';

export function RunControls({
  routineName,
  isPaused,
  onPause,
  onResume,
  onStop,
}: RunControlsProps) {
  const styles = useStyles();
  const [isStopOpen, setIsStopOpen] = useState(false);

  if (!isPaused) {
    return <Button title="Pause" onPress={onPause} />;
  }

  return (
    <View style={styles.actions}>
      <View style={styles.action}>
        <Button title="Resume" onPress={onResume} />
      </View>
      <View style={styles.action}>
        <Button title="Stop" onPress={() => setIsStopOpen(true)} />
      </View>
      <Dialog
        title={`Stop ${routineName}?`}
        isOpen={isStopOpen}
        onClose={() => setIsStopOpen(false)}
      >
        <Button title="Keep running" variant="primary" onPress={() => setIsStopOpen(false)} />
        <Button title="Stop" variant="destructive" onPress={onStop} />
      </Dialog>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { flex: 1 },
}));
