import { toBackgroundEndsAt } from '../routine-run/background-step.helpers';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import { listStartedKeys } from '../routine-run/run-background.helpers';
import type { SavedRun } from '../routine-run/saved-run.domain';
import { isEndedEarly } from './early-step-ends.helpers';
import type { TasksJoin } from './running-device.domain';

export function toJoinedTasks({ winner, other, runs }: TasksJoin): BackgroundTask[] {
  const knownIds = winner.background.map(({ id }) => id);
  const unknown = other.background.filter(({ id }) => !knownIds.includes(id));
  const kept = winner.background.filter(task => {
    const own = runs.filter(run => run.runId === task.origin.runId);
    return own.every(run => winner.runs.includes(run) || isTaskOpen(task, run));
  });
  return [...kept, ...unknown.filter(task => isTaskMissing(task, { winner, other, runs }))];
}

function isTaskMissing(task: BackgroundTask, { winner, other, runs }: TasksJoin): boolean {
  if (isEndedEarly(task, winner.earlyStepEnds)) {
    return false;
  }

  const isStarted = runs.some(run => listStartedKeys(run).includes(task.id));
  const own = runs.find(run => run.runId === task.origin.runId);

  if (isStarted || own !== undefined) {
    return !isStarted && own !== undefined && isTaskOpen(task, own);
  }

  return winner.deviceId === other.deviceId
    ? task.endedAt === null && toBackgroundEndsAt(task) > winner.savedAt
    : other.runs.every(run => run.runId !== task.origin.runId);
}

function isTaskOpen({ id }: BackgroundTask, run: SavedRun): boolean {
  const isPlaced = run.steps.some(step => step.entryKey === id);
  const isAwaited = run.awayTaskIds?.includes(id) === true;
  return isAwaited || (isPlaced && !listStartedKeys(run).includes(id));
}
