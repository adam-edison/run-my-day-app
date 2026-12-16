import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { IconButton } from '../../form/components/IconButton.component';
import { Card } from '../../layout/components/Card.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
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
import { RunStepSheet } from './RunStepSheet.component';

export function RoutineRunScreen({ id, onLeave }: RoutineRunScreenProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const { state, now, confirmDone, retry } = useRoutineRun(id);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const { phase, routineName, steps, currentIndex } = state;
  useScreenHeaderActions({
    start: <IconButton label="Back to routines" icon={ArrowLeft} onPress={onLeave} />,
    end: null,
  });

  if (phase === 'loading') {
    return <ThemedText aria-live="polite">Loading the routine…</ThemedText>;
  }

  if (phase === 'loadFailed') {
    return (
      <Card>
        <ThemedText role="alert">The routine could not be loaded.</ThemedText>
        <Button title="Try again" onPress={retry} />
      </Card>
    );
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
      <View style={styles.column}>
        {notes}
        <RunComplete routineName={routineName} hasPlayed={steps.length > 0} onLeave={onLeave} />
      </View>
    );
  }

  return (
    <View style={styles.column}>
      {notes}
      <View style={isPhone ? styles.column : styles.row}>
        <RunStepPanel state={state} now={now} onDone={confirmDone} />
        {isPhone ? (
          <>
            <RunStepBar
              routineName={routineName}
              previousStep={steps[currentIndex - 1]}
              nextStep={steps[currentIndex + 1]}
              onPress={() => setIsSheetOpen(true)}
            />
            <RunStepSheet
              routineName={routineName}
              steps={steps}
              currentIndex={currentIndex}
              isOpen={isSheetOpen}
              onClose={() => setIsSheetOpen(false)}
            />
          </>
        ) : (
          <RunStepList routineName={routineName} steps={steps} currentIndex={currentIndex} />
        )}
      </View>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  column: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.lg },
}));
