import { toBackgroundEndsAt } from '../routine-run/background-step.helpers';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import type { BackgroundChange, EarlyStepEnd, RunningDevice } from './running-device.domain';

export function toEarlyStepEnds(
  { saved, tasks, known }: BackgroundChange,
  now: number
): EarlyStepEnd[] {
  const counting = tasks.filter(isCounting);
  const ended = saved.filter(
    task =>
      isCounting(task) &&
      !counting.some(({ id, currentIndex }) => id === task.id && currentIndex === task.currentIndex)
  );
  const added = ended.map(task => ({
    taskKey: task.id,
    stepIndex: task.currentIndex,
    endsAt: toBackgroundEndsAt(task),
  }));
  return [...known, ...added].filter(({ endsAt }) => endsAt > now);
}

export function toJoinedStepEnds(
  newer: Pick<RunningDevice, 'earlyStepEnds' | 'savedAt'>,
  older: Pick<RunningDevice, 'earlyStepEnds'>
): EarlyStepEnd[] {
  const { earlyStepEnds: known, savedAt } = newer;
  const added = older.earlyStepEnds.filter(
    ({ taskKey, stepIndex, endsAt }) =>
      endsAt > savedAt && !known.some(end => end.taskKey === taskKey && end.stepIndex === stepIndex)
  );
  return added.length === 0 ? known : [...known, ...added];
}

export function isEndedEarly(task: BackgroundTask, ends: EarlyStepEnd[]): boolean {
  return ends.some(
    ({ taskKey, stepIndex }) =>
      isCounting(task) && taskKey === task.id && task.currentIndex <= stepIndex
  );
}

function isCounting({ endedAt }: BackgroundTask): boolean {
  return endedAt === null;
}
