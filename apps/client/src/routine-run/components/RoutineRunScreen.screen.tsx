import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { IconButton } from '../../form/components/IconButton.component';
import { Card } from '../../layout/components/Card.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { KeepScreenOnButton } from '../../screen-wake-lock/components/KeepScreenOnButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import { useRoutineRun } from '../hooks/use-routine-run.hook';
import type { RoutineRunScreenProps } from '../routine-run.domain';
import { RunComplete } from './RunComplete.component';
import { RunSaveNotes } from './RunSaveNotes.component';
import { RunStepBar } from './RunStepBar.component';
import { RunStepList } from './RunStepList.component';
import { RunStepPanel } from './RunStepPanel.component';
import { RunStopped } from './RunStopped.component';

export function RoutineRunScreen({ id, onLeave, onMinimize }: RoutineRunScreenProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const { state, now, screenOn, confirmDone, pause, resume, stop, retry } = useRoutineRun(id);
  const { phase, routineName, steps, currentIndex } = state;
  useScreenHeaderActions({
    start: <IconButton label="Minimize routine" icon={ChevronDown} isInBar onPress={onMinimize} />,
    end: phase === 'running' ? <KeepScreenOnButton screenOn={screenOn} /> : null,
  });

  if (phase === 'idle' || phase === 'loading') {
    return <PageMessage kind="loading" message="Loading the routine…" />;
  }

  if (phase === 'loadFailed') {
    return <PageMessage kind="failed" message="The routine could not be loaded." onRetry={retry} />;
  }

  if (phase === 'notFound') {
    return (
      <Card>
        <ThemedText role="alert">This routine could not be found.</ThemedText>
        <Button title="Back to routines" onPress={onLeave} />
      </Card>
    );
  }

  const notes = <RunSaveNotes notes={state.notes} />;

  if (phase === 'complete') {
    return (
      <View>
        {notes}
        <RunComplete routineName={routineName} hasPlayed={steps.length > 0} onLeave={onLeave} />
      </View>
    );
  }

  if (phase === 'stopped') {
    return (
      <View>
        {notes}
        <RunStopped routineName={routineName} onLeave={onLeave} />
      </View>
    );
  }

  return (
    <View>
      {notes}
      <View style={isPhone ? undefined : styles.row}>
        <RunStepPanel
          state={state}
          now={now}
          onDone={confirmDone}
          onPause={pause}
          onResume={resume}
          onStop={stop}
        />
        {isPhone ? (
          <RunStepBar state={state} now={now} />
        ) : (
          <RunStepList routineName={routineName} steps={steps} currentIndex={currentIndex} />
        )}
      </View>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
}));
