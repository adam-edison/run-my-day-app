import type { RoutineRunState } from './routine-run.domain';
import type { RunStep } from './run-step.domain';
import { toSecondsNeeded } from './run-time.helpers';
import type { StepLeft, StepsLeft } from './steps-left.domain';

export function toStepsLeft({
  name: runName,
  steps,
  currentIndex,
}: Pick<RoutineRunState, 'name' | 'steps' | 'currentIndex'>): StepsLeft[] {
  const sections: StepsLeft[] = [];

  for (const step of steps.slice(currentIndex)) {
    const name = toPlayedName(step, runName);
    const last = sections.at(-1);

    if (last?.name === name) {
      last.steps = withStep(last.steps, step);
    } else {
      sections.push({ key: `${sections.length}:${name}`, name, steps: withStep([], step) });
    }
  }

  return sections;
}

function toPlayedName({ viewName, routines }: RunStep, runName: string): string {
  const routine = routines.find(({ isInBlock }) => isInBlock === true);
  return viewName ?? routine?.name ?? runName;
}

function withStep(listed: StepLeft[], step: RunStep): StepLeft[] {
  const { entryKey, taskId, stepId, stepTitle, taskTitle } = step;
  const key = `${entryKey}:${stepId}`;
  const neededSeconds = toSecondsNeeded(step);

  if (!listed.some(left => left.key === key)) {
    return [...listed, { key, taskId, stepId, stepTitle, taskTitle, loopCount: 1, neededSeconds }];
  }

  return listed.map(left =>
    left.key === key
      ? {
          ...left,
          loopCount: left.loopCount + 1,
          neededSeconds: left.neededSeconds + neededSeconds,
        }
      : left
  );
}
