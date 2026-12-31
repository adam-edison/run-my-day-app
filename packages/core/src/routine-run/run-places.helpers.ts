import type { DayAndTimeHistory } from '../day-and-time/day-and-time.domain';
import { toPlannedTask } from './run-plan.helpers';
import type { PlacedRun, PlannedSoFar, ViewTasks } from './run-place.domain';
import { toStepsWithinLimit } from './run-view-limit.helpers';
import type { PlannedTask, RunPlace, RunStep, RunView } from './saved-run.domain';

export function toReplannedContents(run: PlacedRun, fixedCount: number) {
  const { places, steps, saves, currentIndex } = run;

  if (places.length === 0) {
    return {};
  }

  const fixed = steps.slice(0, fixedCount);
  const returned = steps.slice(fixedCount).filter(step => step.returned !== undefined);
  const running = fixed[currentIndex];
  const planned = listOpenPlaces(places, fixed).reduce<RunStep[]>(
    (earlier, place) => [...earlier, ...toPlaceSteps(run, place, { fixed, running, earlier })],
    returned
  );
  const knownKeys = toEntryKeys(steps);
  const plannedKeys = toEntryKeys(planned);
  const added = places
    .flatMap(({ tasks }) => tasks)
    .filter(({ entryKey }) => plannedKeys.has(entryKey) && !knownKeys.has(entryKey));
  return {
    steps: [...fixed, ...planned],
    saves: [...saves, ...added.flatMap(task => task.saves)],
  };
}

export function listOpenViews({
  places,
  steps,
  currentIndex,
}: Pick<PlacedRun, 'places' | 'steps'> & { currentIndex: number }): RunView[] {
  const started = steps.slice(0, currentIndex + 1);
  return listOpenPlaces(places, started).flatMap(({ view }) => (view === null ? [] : [view]));
}

export function toJoinedPlaces(
  { places, steps }: Pick<PlacedRun, 'places' | 'steps'>,
  views: ViewTasks[],
  { startedCount, history, now }: { startedCount: number; history: DayAndTimeHistory; now: string }
): RunPlace[] {
  const started = steps.slice(0, startedCount);
  const startedKeys = toEntryKeys(started);
  const openPlaces = listOpenPlaces(places, started);
  return places.map(place => {
    const view = views.find(({ id }) => id === place.view?.id);

    if (view === undefined || !openPlaces.includes(place)) {
      return place;
    }

    const kept = place.tasks.filter(({ entryKey }) => startedKeys.has(entryKey));
    const keptIds = kept.map(({ taskId }) => taskId);
    const matching = view.tasks.filter(task => !keptIds.includes(task.id));
    const joined = matching
      .flatMap(task => toPlannedTask(task, place, { history, now }))
      .filter(({ entryKey }) => !startedKeys.has(entryKey));
    return { ...place, tasks: [...kept, ...joined] };
  });
}

export function toPlacesWithoutTask(places: RunPlace[], entryKey: string | undefined): RunPlace[] {
  return places.map(place => ({
    ...place,
    tasks: place.tasks.filter(task => task.entryKey !== entryKey),
  }));
}

export function listLeftStepIds(
  { places }: Pick<PlacedRun, 'places'>,
  entryKey: string,
  played: RunStep[]
): string[] {
  const tasks = places.flatMap(place => place.tasks);
  const task = tasks.find(planned => planned.entryKey === entryKey);
  const left = task === undefined ? [] : toUnplayedSteps(task.steps, played);
  return left.map(({ stepId }) => stepId);
}

export function listOpenPlaces(places: RunPlace[], fixed: RunStep[]): RunPlace[] {
  const [last] = fixed.filter(step => step.returned === undefined).slice(-1);
  const lastPlace = last === undefined ? 0 : readPlace(last);
  return places.filter(({ place }) => place >= lastPlace);
}

export function isTaskFree(
  { steps, skippedIndexes, awayTaskIds, stoppedTaskIds, busyTaskIds }: PlacedRun,
  { taskId, steps: taskSteps }: PlannedTask,
  { played, isInView }: { played: RunStep[]; isInView: boolean }
): boolean {
  const isBusy = busyTaskIds.includes(taskId);
  const isAway = [...awayTaskIds, ...stoppedTaskIds].some(id => id.endsWith(`:${taskId}`));
  const isSkipped = skippedIndexes.some(index => steps[index]?.taskId === taskId);
  const isPlayedBefore = played.some(
    step => step.taskId === taskId && step.completionCount !== taskSteps[0]?.completionCount
  );
  return !isBusy && !isAway && !isSkipped && !(isInView && isPlayedBefore);
}

export function toUnplayedSteps(steps: RunStep[], played: RunStep[]): RunStep[] {
  const loopKeys = played.map(toLoopKey);
  const playedLoops = new Set(loopKeys);
  return steps.filter(step => {
    const loopKey = toLoopKey(step);
    return !playedLoops.has(loopKey);
  });
}

function toPlaceSteps(
  run: PlacedRun,
  { place, view, routines, tasks }: RunPlace,
  { fixed, running, earlier }: PlannedSoFar
): RunStep[] {
  const played = [...fixed, ...earlier];
  const fixedKeys = toEntryKeys(fixed);
  const started = tasks.filter(({ entryKey }) => fixedKeys.has(entryKey));
  const others = tasks.filter(task => !started.includes(task));
  const free = others.filter(task => isTaskFree(run, task, { played, isInView: view !== null }));
  const left = [...started, ...free].flatMap(({ steps }) =>
    toUnplayedSteps(steps, played).map(step => ({ ...step, routines }))
  );

  if (view === null) {
    return left;
  }

  const startedSteps = fixed.filter(
    step => step.returned === undefined && readPlace(step) === place
  );
  const { stepRuns } = run;
  return toStepsWithinLimit(left, view.limit, { started: startedSteps, running, stepRuns });
}

function toEntryKeys(steps: RunStep[]): Set<string> {
  const entryKeys = steps.map(step => step.entryKey);
  return new Set(entryKeys);
}

function readPlace({ entryKey }: RunStep): number {
  return Number.parseInt(entryKey, 10);
}

function toLoopKey({ taskId, completionCount, stepId, loopNumber, groups }: RunStep): string {
  const rounds = groups.map(group => group.roundNumber);
  return [taskId, completionCount, stepId, ...rounds, loopNumber].join(':');
}
