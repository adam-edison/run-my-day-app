import Pause from 'lucide-react-native/icons/pause';
import Play from 'lucide-react-native/icons/play';
import SkipForward from 'lucide-react-native/icons/skip-forward';
import Square from 'lucide-react-native/icons/square';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { usePressTime } from '../hooks/use-press-time.hook';
import type { RunControlsProps } from '../routine-run.domain';
import { AddTimeButton } from './AddTimeButton.component';
import { StopRunDialog } from './StopRunDialog.component';

export function RunControls({
  name,
  currentIndex,
  isPaused,
  canStop,
  onExtend,
  onPause,
  onResume,
  onSkip,
  onStop,
}: RunControlsProps) {
  const styles = useStyles();
  const [isStopOpen, setIsStopOpen] = useState(false);
  const skipPress = usePressTime(onSkip);

  return (
    <>
      <View style={[styles.actions, styles.controls]}>
        {isPaused ? (
          <>
            <View style={styles.action}>
              <Button title="Resume" icon={Play} onPress={onResume} />
            </View>
            {canStop && (
              <View style={styles.action}>
                <Button
                  title="Stop"
                  variant="destructive"
                  icon={Square}
                  onPress={() => setIsStopOpen(true)}
                />
              </View>
            )}
          </>
        ) : (
          <>
            <View style={styles.action}>
              <Button title="Pause" icon={Pause} onPress={onPause} />
            </View>
            <View style={styles.action}>
              <Button title="Skip" icon={SkipForward} {...skipPress} />
            </View>
          </>
        )}
        <View style={styles.addTime}>
          <AddTimeButton currentIndex={currentIndex} onExtend={onExtend} />
        </View>
      </View>
      <StopRunDialog
        name={name}
        isOpen={isStopOpen}
        onStop={onStop}
        onClose={() => setIsStopOpen(false)}
      />
    </>
  );
}

const useStyles = themedStyles(() => ({
  actions: { flexDirection: 'row', gap: spacing.sm },
  controls: { marginTop: spacing.sm },
  action: { flex: 1 },
  addTime: { flex: 1.45 },
}));
