import { useRunPage, useRunRequest } from '../hooks/use-routine-run.hook';
import type { RoutineRunScreenProps } from '../routine-run.domain';
import { toEndPage, toMissingPage, toNothingRunningPage } from '../run-over-page';
import { CurrentRun } from './CurrentRun.component';
import { RunOver } from './RunOver.component';
import { RunStart } from './RunStart.component';

export function RoutineRunScreen({ source, onMinimize, onOpenSteps }: RoutineRunScreenProps) {
  const run = useRunPage();
  const { state, isGoing, send } = run;
  useRunRequest(source, run);

  if (isGoing) {
    return (
      <CurrentRun
        key={state.source.id}
        run={run}
        onMinimize={onMinimize}
        onOpenSteps={onOpenSteps}
      />
    );
  }

  if (state.phase === 'idle' && source.type !== 'routine') {
    return <RunOver page={toNothingRunningPage(source)} />;
  }

  const endPage = state.phase === 'notFound' ? toMissingPage(state.source) : toEndPage(state);

  if (endPage !== null) {
    return <RunOver page={endPage} />;
  }

  return (
    <RunStart
      sourceType={source.type}
      phase={state.phase}
      onRetry={() => send({ type: 'retried' })}
      onMinimize={onMinimize}
    />
  );
}
