import { isOverLimit, toLimitSeconds } from '../task-view/task-view-limit.helpers';
import type { TooLongStep } from '../task-view/task-view-limit.domain';
import type { PlacedRun } from './run-place.domain';
import { isTaskFree, listOpenPlaces, toUnplayedSteps } from './run-places.helpers';
import type { RunPlace } from './saved-run.domain';

export function listTooLongRunSteps(run: PlacedRun): TooLongStep[] {
  const { places, steps, currentIndex } = run;
  const started = steps.slice(0, currentIndex + 1);
  const isOver = currentIndex >= steps.length;
  const openPlaces = isOver ? [] : listOpenPlaces(places, started);
  const passedPlaces = places.filter(place => !openPlaces.includes(place));
  const tooLong = passedPlaces.flatMap(place => listTooLongInPlace(run, place));
  const stepIds = tooLong.map(({ stepId }) => stepId);
  return tooLong.filter(({ stepId }, index) => stepIds.indexOf(stepId) === index);
}

function listTooLongInPlace(run: PlacedRun, { view, tasks }: RunPlace): TooLongStep[] {
  const limit = view?.limit ?? null;

  if (limit === null) {
    return [];
  }

  const played = run.steps.slice(0, run.currentIndex + 1);
  const free = tasks.filter(task => isTaskFree(run, task, { played, isInView: true }));
  const left = free.flatMap(({ steps }) => toUnplayedSteps(steps, played));
  const tooLong = left.filter(step => isOverLimit(step, limit));
  return tooLong.map(({ taskId, taskTitle, stepId, stepTitle, estimateSeconds }) => ({
    taskId,
    taskTitle,
    stepId,
    stepTitle,
    estimateSeconds,
    limitSeconds: toLimitSeconds(limit),
  }));
}
