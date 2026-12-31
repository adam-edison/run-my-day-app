import { listNextSteps, toBackgroundSteps, toRunEndText } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { KeepScreenOnButton } from '../../screen-wake-lock/components/KeepScreenOnButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { CurrentRunProps } from '../routine-run.domain';
import { BackgroundStepLine } from './BackgroundStepLine.component';
import { CurrentRunPanel } from './CurrentRunPanel.component';
import { HeldRunMenu } from './HeldRunMenu.component';
import { MinimizeButton } from './MinimizeButton.component';
import { RunMenu } from './RunMenu.component';
import { RunNextStep } from './RunNextStep.component';
import { RunNotice } from './RunNotice.component';
import { WaitingRunLine } from './WaitingRunLine.component';

export function CurrentRun({ run, onMinimize, onOpenSteps }: CurrentRunProps) {
  const styles = useStyles();
  const { state, waitingRuns, now, screenOn, send } = run;
  const steps = toBackgroundSteps(state);
  const isHeld = state.phase === 'notFitting';
  const [awaited] = state.phase === 'waiting' ? steps : [];
  const lineStep = steps.find(step => step !== awaited);
  const [nextStep] = isHeld ? state.steps.slice(state.currentIndex) : listNextSteps(state);
  useScreenTitle(state.name);
  useScreenTitleNote({ text: `ends ${toRunEndText(state, now)}`, place: 'below' });
  useScreenHeaderActions({
    start: <MinimizeButton sourceType={state.source.type} onPress={onMinimize} />,
    end: (
      <>
        <KeepScreenOnButton screenOn={screenOn} />
        {isHeld && (
          <HeldRunMenu
            onSkipStep={() => send({ type: 'stepSkipped' })}
            onSkipTask={() => send({ type: 'taskSkipped' })}
          />
        )}
        {!isHeld && awaited === undefined && (
          <RunMenu
            key={state.source.id}
            onPauseFor={lengthSeconds => send({ type: 'paused', lengthSeconds })}
            onSkipTask={() => send({ type: 'taskSkipped' })}
          />
        )}
      </>
    ),
  });
  useScreenTools(
    <>
      <WaitingRunLine
        waitingRuns={waitingRuns}
        onResume={runId => send({ type: 'runResumed', runId })}
      />
      {lineStep !== undefined && (
        <BackgroundStepLine
          shownStep={lineStep}
          steps={steps}
          now={now}
          onExtend={(id, addedSeconds) => send({ type: 'backgroundExtended', id, addedSeconds })}
        />
      )}
      <RunNextStep nextStep={nextStep} onPress={onOpenSteps} />
    </>
  );

  return (
    <View style={styles.page}>
      <RunNotice notes={state.notes} onClose={() => send({ type: 'noteClosed' })} />
      <CurrentRunPanel state={state} awaited={awaited} now={now} send={send} />
    </View>
  );
}

const useStyles = themedStyles(() => ({
  page: { paddingTop: 14, paddingHorizontal: 18, paddingBottom: 12 },
}));
