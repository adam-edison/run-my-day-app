import { useRoutineRunActor } from '../hooks/use-routine-run-actor.hook';
import { RoutineRunContext } from '../routine-run.context';
import type { RoutineRunProviderProps } from '../routine-run.domain';
import { RunMediaButtons } from './RunMediaButtons.component';
import { RunScreenOnProvider } from './RunScreenOnProvider.component';

export function RoutineRunProvider({ isShown, children }: RoutineRunProviderProps) {
  const actor = useRoutineRunActor(isShown);

  return (
    <RoutineRunContext value={actor}>
      <RunScreenOnProvider>
        <RunMediaButtons />
        {children}
      </RunScreenOnProvider>
    </RoutineRunContext>
  );
}
