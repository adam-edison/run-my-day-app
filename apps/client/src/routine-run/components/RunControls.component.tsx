import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import Square from 'lucide-react-native/icons/square';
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
    return (
      <View style={[styles.actions, styles.controls]}>
        <View style={styles.action}>
          <Button title="Pause" icon={Pause} onPress={onPause} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.actions, styles.controls]}>
      <View style={styles.action}>
        <Button title="Resume" icon={Play} onPress={onResume} />
      </View>
      <View style={styles.action}>
        <Button
          title="Stop"
          variant="destructive"
          icon={Square}
          onPress={() => setIsStopOpen(true)}
        />
      </View>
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
    </View>
  );
}

const useStyles = themedStyles(() => ({
  actions: { flexDirection: 'row', gap: spacing.sm },
  controls: { marginTop: spacing.sm },
  action: { flex: 1 },
}));
