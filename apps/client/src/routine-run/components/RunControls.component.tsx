import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { RunControlsProps } from '../routine-run.domain';
import { StopRunButton } from './StopRunButton.component';

export function RunControls({
  routineName,
  isPaused,
  onPause,
  onResume,
  onStop,
}: RunControlsProps) {
  const styles = useStyles();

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
        <StopRunButton routineName={routineName} onStop={onStop} />
      </View>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  actions: { flexDirection: 'row', gap: spacing.sm },
  controls: { marginTop: spacing.sm },
  action: { flex: 1 },
}));
