import { useRunPage, useRunRequest } from '../hooks/use-routine-run.hook';
import type { RoutineRunScreenProps } from '../routine-run.domain';
import { missingRoutinePage, toEndPage } from '../run-over-page';
import { CurrentRun } from './CurrentRun.component';
import { RunOver } from './RunOver.component';
import { RunStart } from './RunStart.component';

export function RoutineRunScreen({ id, onLeave, onMinimize, onOpenSteps }: RoutineRunScreenProps) {
  const run = useRunPage();
  const { state, isGoing, send } = run;
  useRunRequest(id, run);

  if (isGoing) {
    return (
      <CurrentRun
        key={state.routineId}
        run={run}
        onMinimize={onMinimize}
        onOpenSteps={onOpenSteps}
      />
    );
  }

  const endPage = state.phase === 'notFound' ? missingRoutinePage : toEndPage(state);

  if (endPage !== null) {
    return <RunOver page={endPage} onLeave={onLeave} />;
  }

  return (
    <RunStart
      phase={state.phase}
      onRetry={() => send({ type: 'retried' })}
      onMinimize={onMinimize}
    />
  );
}
