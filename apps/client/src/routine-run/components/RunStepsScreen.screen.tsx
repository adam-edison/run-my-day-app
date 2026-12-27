import { ScrollView } from 'react-native';

import { BackButton } from '../../navigation/components/BackButton.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useRunPage } from '../hooks/use-routine-run.hook';
import type { RunStepsScreenProps } from '../routine-run.domain';
import { nothingRunningPage, toEndPage } from '../run-over-page';
import { RunOver } from './RunOver.component';
import { RunSteps } from './RunSteps.component';

export function RunStepsScreen({ runPath, onLeave }: RunStepsScreenProps) {
  const { state, now, isGoing } = useRunPage();

  if (state.phase === 'loading') {
    return (
      <>
        <BackButton fallback={runPath} />
        <PageMessage kind="loading" message="Loading the routine…" />
      </>
    );
  }

  if (!isGoing) {
    return (
      <ScrollView>
        <RunOver page={toEndPage(state) ?? nothingRunningPage} onLeave={onLeave} />
      </ScrollView>
    );
  }

  return (
    <>
      <BackButton fallback={runPath} />
      <RunSteps key={state.routineId} state={state} now={now} />
    </>
  );
}
