import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useRunningRoutine } from '../hooks/use-routine-run.hook';
import type { RunPillDockProps } from '../routine-run.domain';
import { RunPill } from './RunPill.component';

export function RunPillDock({ isShown, bottom, onHeightChange }: RunPillDockProps) {
  const styles = useStyles();
  const { state, now, isGoing } = useRunningRoutine();
  const isPillShown = isShown && isGoing;

  useEffect(() => {
    if (!isPillShown) {
      onHeightChange(0);
    }
  }, [isPillShown, onHeightChange]);

  if (!isPillShown) {
    return null;
  }

  return (
    <View
      style={[styles.dock, { bottom }]}
      onLayout={event => onHeightChange(event.nativeEvent.layout.height)}
    >
      <RunPill
        state={state}
        now={now}
        onOpen={() => router.push(`/routines/${state.routineId}/run`)}
      />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  dock: { position: 'absolute', left: spacing.md, right: spacing.md },
}));
