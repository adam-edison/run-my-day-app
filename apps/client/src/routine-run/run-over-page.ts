import type { RoutineRunState, RunSource } from '@run-my-day/core/routine-run';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';

import type { RunOverPage } from './routine-run.domain';

const nothingRunningHints = {
  routine: 'Start a routine from the Routines page.',
  task: 'Start the task from its page.',
  step: 'Start the step from its page.',
};

const nothingPlayedHints = {
  routine: 'No task in this routine plays now.',
  task: 'No step in this task plays now.',
  step: 'This step has nothing left to play.',
};

export function toMissingPage(source: RunSource): RunOverPage {
  const { type } = source;
  return { source, title: `Run ${type}`, message: `This ${type} could not be found.` };
}

export function toNothingRunningPage(source: RunSource): RunOverPage {
  return { source, title: 'Nothing is running', message: nothingRunningHints[source.type] };
}

export function toEndPage({
  phase,
  source,
  name,
  steps,
}: Pick<RoutineRunState, 'phase' | 'source' | 'name' | 'steps'>): RunOverPage | null {
  if (phase === 'stopped') {
    return { source, title: name, message: `${name} stopped`, icon: CircleX };
  }

  if (phase !== 'complete') {
    return null;
  }

  return {
    source,
    title: name,
    message: `${name} complete`,
    hint: steps.length === 0 ? nothingPlayedHints[source.type] : undefined,
    icon: CircleCheck,
  };
}
