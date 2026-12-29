import { toRunEndText } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { VoiceRow } from '../../announcement/components/VoiceRow.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { KeepScreenOnButton } from '../../screen-wake-lock/components/KeepScreenOnButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { CurrentRunProps } from '../routine-run.domain';
import { MinimizeButton } from './MinimizeButton.component';
import { RunMenu } from './RunMenu.component';
import { RunNextStep } from './RunNextStep.component';
import { RunNotice } from './RunNotice.component';
import { RunStepPanel } from './RunStepPanel.component';
import { WaitingRunLine } from './WaitingRunLine.component';

export function CurrentRun({ run, onMinimize, onOpenSteps }: CurrentRunProps) {
  const styles = useStyles();
  const { state, waitingRuns, now, screenOn, send } = run;
  useScreenTitle(state.name);
  useScreenTitleNote({ text: `ends ${toRunEndText(state, now)}`, place: 'below' });
  useScreenHeaderActions({
    start: <MinimizeButton sourceType={state.source.type} onPress={onMinimize} />,
    end: (
      <>
        <KeepScreenOnButton screenOn={screenOn} />
        <RunMenu
          key={state.source.id}
          onPauseFor={lengthSeconds => send({ type: 'paused', lengthSeconds })}
          onSkipTask={() => send({ type: 'taskSkipped' })}
        />
      </>
    ),
  });
  useScreenTools(
    <>
      <WaitingRunLine
        waitingRuns={waitingRuns}
        onResume={runId => send({ type: 'runResumed', runId })}
      />
      <RunNextStep nextStep={state.steps[state.currentIndex + 1]} onPress={onOpenSteps} />
    </>
  );

  return (
    <>
      <View style={styles.page}>
        <RunNotice notes={state.notes} onClose={() => send({ type: 'noteClosed' })} />
        <RunStepPanel state={state} now={now} send={send} />
      </View>
      <VoiceRow />
    </>
  );
}

const useStyles = themedStyles(() => ({
  page: { paddingTop: 14, paddingHorizontal: 18, paddingBottom: 12 },
}));
