import type { StepRunPlace } from '../activity-log/run-event.domain';
import type { BackgroundTask } from './background-task.domain';
import type { RunWithSteps } from './routine-run.domain';
import type { StepRunRecord } from './run-record.domain';
import type { RunStep } from './run-step.domain';

export function toPlaceInRun(run: RunWithSteps, step: RunStep, position: number): StepRunPlace {
  return withOwnEntry(run, { ...toStepPlace(step), position });
}

export function toPlaceInBackground({ id }: BackgroundTask, step: RunStep): StepRunPlace {
  return { ...toStepPlace(step), position: 0, entryKey: id, routines: [] };
}

export function toStepRunsOfRun(run: RunWithSteps, stepRuns: StepRunRecord[]): StepRunRecord[] {
  return stepRuns.map(stepRun => {
    const position = toBackgroundPosition(run, stepRun);
    return { ...stepRun, place: withOwnEntry(run, { ...stepRun.place, position }) };
  });
}

export function listSentIndexes(run: RunWithSteps, stepRuns: StepRunRecord[]): number[] {
  return stepRuns.map(stepRun => findSentStep(run, stepRun)).filter(index => index !== -1);
}

export function isStepRunOf(step: RunStep, { stepId, place }: StepRunRecord): boolean {
  return (
    step.stepId === stepId && step.loopNumber === place.loopNumber && hasSameRounds(step, place)
  );
}

function toStepPlace({
  entryKey,
  routines,
  groups,
  loopNumber,
  loopCount,
}: RunStep): Omit<StepRunPlace, 'position'> {
  return {
    entryKey,
    routines: toRoutinePlaces(routines),
    groups: groups.map(({ id, name, roundNumber, roundCount }) => ({
      id,
      name,
      roundNumber,
      roundCount,
    })),
    loopNumber,
    loopCount,
  };
}

function toBackgroundPosition(run: RunWithSteps, stepRun: StepRunRecord): number {
  const index = findSentStep(run, stepRun);
  return index === -1 ? run.currentIndex : index;
}

function findSentStep({ runId, steps }: RunWithSteps, stepRun: StepRunRecord): number {
  return steps.findIndex(
    step => `${runId}:${step.entryKey}` === stepRun.place.entryKey && isStepRunOf(step, stepRun)
  );
}

function hasSameRounds({ groups }: RunStep, place: StepRunPlace): boolean {
  return groups.every((group, level) => group.roundNumber === place.groups[level]?.roundNumber);
}

function withOwnEntry({ runId, steps }: RunWithSteps, place: StepRunPlace): StepRunPlace {
  const { entryKey } = place;
  const own = steps.find(
    step =>
      step.returned === undefined &&
      entryKey.startsWith(`${runId}:`) &&
      entryKey.endsWith(`:${step.entryKey}`)
  );
  return own === undefined
    ? place
    : { ...place, entryKey: own.entryKey, routines: toRoutinePlaces(own.routines) };
}

function toRoutinePlaces(routines: RunStep['routines']): StepRunPlace['routines'] {
  return routines.map(({ key, name }) => ({ key, name }));
}
