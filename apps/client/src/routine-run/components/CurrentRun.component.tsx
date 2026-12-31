import { listNextSteps, toBackgroundSteps, toRunEndText } from '@run-my-day/core/routine-run';
import { View } from 'react-native';

import { VoiceRow } from '../../announcement/components/VoiceRow.component';
import { useScreenHeaderActions } from '../../layout/hooks/use-screen-header-actions.hook';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useScreenTools } from '../../layout/hooks/use-screen-tools.hook';
import { KeepScreenOnButton } from '../../screen-wake-lock/components/KeepScreenOnButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { toPressTime } from '../press-time.helpers';
import type { CurrentRunProps } from '../routine-run.domain';
import { BackgroundStepLine } from './BackgroundStepLine.component';
import { MinimizeButton } from './MinimizeButton.component';
import { RunMenu } from './RunMenu.component';
import { RunNextStep } from './RunNextStep.component';
import { RunNotice } from './RunNotice.component';
import { RunStepPanel } from './RunStepPanel.component';
import { RunWaitPanel } from './RunWaitPanel.component';
import { WaitingRunLine } from './WaitingRunLine.component';

export function CurrentRun({ run, onMinimize, onOpenSteps }: CurrentRunProps) {
  const styles = useStyles();
  const { state, waitingRuns, now, screenOn, send } = run;
  const steps = toBackgroundSteps(state);
  const [awaited, ...others] = steps;
  const isWaiting = state.phase === 'waiting' && awaited !== undefined;
  const [lineStep] = isWaiting ? others : steps;
  const [nextStep] = listNextSteps(state);
  useScreenTitle(state.name);
  useScreenTitleNote({ text: `ends ${toRunEndText(state, now)}`, place: 'below' });
  useScreenHeaderActions({
    start: <MinimizeButton sourceType={state.source.type} onPress={onMinimize} />,
    end: (
      <>
        <KeepScreenOnButton screenOn={screenOn} />
        {!isWaiting && (
          <RunMenu
            key={state.source.id}
            onPauseFor={lengthSeconds => send({ type: 'paused', lengthSeconds })}
            onSkipTask={event => send({ type: 'taskSkipped', pressedAt: toPressTime(event) })}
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
    <>
      <View style={styles.page}>
        <RunNotice notes={state.notes} onClose={() => send({ type: 'noteClosed' })} />
        {isWaiting ? (
          <RunWaitPanel
            key={awaited.id}
            step={awaited}
            now={now}
            onExtend={addedSeconds =>
              send({ type: 'backgroundExtended', id: awaited.id, addedSeconds })
            }
          />
        ) : (
          <RunStepPanel state={state} now={now} send={send} />
        )}
      </View>
      <VoiceRow />
    </>
  );
}

const useStyles = themedStyles(() => ({
  page: { paddingTop: 14, paddingHorizontal: 18, paddingBottom: 12 },
}));
