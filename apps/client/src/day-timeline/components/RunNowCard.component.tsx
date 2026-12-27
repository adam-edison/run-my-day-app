import { RunLink } from '../../routine-run/components/RunLink.component';
import { useRunningRoutine } from '../../routine-run/hooks/use-routine-run.hook';
import { NowCard } from './NowCard.component';

export function RunNowCard() {
  const { state, now } = useRunningRoutine(true);

  return (
    <RunLink state={state} now={now}>
      {(stepTitle, time) => (
        <NowCard title={stepTitle} detail={state.routineName} time={time.text} />
      )}
    </RunLink>
  );
}
