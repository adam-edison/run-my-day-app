import { ScrollView } from 'react-native';

import { BackButton } from '../../navigation/components/BackButton.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { useRunPage } from '../hooks/use-routine-run.hook';
import type { RunSourceProps } from '../routine-run.domain';
import { toEndPage, toNothingRunningPage } from '../run-over-page';
import { toRunPath } from '../run-paths';
import { RunOver } from './RunOver.component';
import { RunSteps } from './RunSteps.component';

export function RunStepsScreen({ source }: RunSourceProps) {
  const { state, now, isGoing } = useRunPage();

  if (state.phase === 'loading') {
    return (
      <>
        <BackButton fallback={toRunPath(source)} />
        <PageMessage kind="loading" message={`Loading the ${source.type}…`} />
      </>
    );
  }

  if (!isGoing) {
    return (
      <ScrollView>
        <RunOver page={toEndPage(state) ?? toNothingRunningPage(source)} />
      </ScrollView>
    );
  }

  return (
    <>
      <BackButton fallback={toRunPath(source)} />
      <RunSteps key={state.source.id} state={state} now={now} />
    </>
  );
}
