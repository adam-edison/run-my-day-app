import type { RoutineRunState } from '@run-my-day/core/routine-run';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';

import type { RunOverPage } from './routine-run.domain';

export const missingRoutinePage: RunOverPage = {
  title: 'Run routine',
  message: 'This routine could not be found.',
};

export const nothingRunningPage: RunOverPage = {
  title: 'Nothing is running',
  message: 'Start a routine from the Routines page.',
};

export function toEndPage({
  phase,
  routineName,
  steps,
}: Pick<RoutineRunState, 'phase' | 'routineName' | 'steps'>): RunOverPage | null {
  if (phase === 'stopped') {
    return { title: routineName, message: `${routineName} stopped`, icon: CircleX };
  }

  if (phase !== 'complete') {
    return null;
  }

  return {
    title: routineName,
    message: `${routineName} complete`,
    hint: steps.length === 0 ? 'No task in this routine plays now.' : undefined,
    icon: CircleCheck,
  };
}
