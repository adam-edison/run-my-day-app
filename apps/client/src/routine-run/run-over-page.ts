import { type RoutineRunState, type RunSource, toRunEnding } from '@run-my-day/core/routine-run';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import CircleX from 'lucide-react-native/icons/circle-x';

import type { RunOverPage } from './routine-run.domain';

const nothingRunningHints = {
  routine: 'Start a routine from the Routines page.',
  task: 'Start the task from its page.',
  step: 'Start the step from its page.',
  block: 'A block starts with its event in your calendar.',
};

const nothingPlayedHints = {
  routine: 'No task in this routine plays now.',
  task: 'No step in this task plays now.',
  step: 'This step has nothing left to play.',
  block: 'No task in this block plays now.',
};

const skippedHints = {
  routine: undefined,
  task: 'What you skipped is still open.',
  step: 'You skipped this step, so it is still open.',
  block: undefined,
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
  skippedIndexes,
}: Pick<
  RoutineRunState,
  'phase' | 'source' | 'name' | 'steps' | 'skippedIndexes'
>): RunOverPage | null {
  if (phase === 'stopped' && source.type === 'block') {
    return { source, title: name, message: `${name} ended` };
  }

  if (phase === 'stopped') {
    return { source, title: name, message: `${name} stopped`, icon: CircleX };
  }

  if (phase !== 'complete') {
    return null;
  }

  if (steps.length === 0 && source.type !== 'routine') {
    return { source, title: name, message: nothingPlayedHints[source.type] };
  }

  if (toRunEnding({ phase, source, steps, skippedIndexes }) === 'ended') {
    return { source, title: name, message: `${name} ended`, hint: skippedHints[source.type] };
  }

  return {
    source,
    title: name,
    message: `${name} complete`,
    hint: steps.length === 0 ? nothingPlayedHints.routine : undefined,
    icon: CircleCheck,
  };
}
