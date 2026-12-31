import { toNextStop } from '../block-run/block-room.helpers';
import { toBackgroundEndsAt } from '../routine-run/background-step.helpers';
import type { BackgroundTask } from '../routine-run/background-task.domain';
import {
  isTaskFinished,
  toReadyTasks,
  toReturnedSteps,
  toStepsWithoutTask,
} from '../routine-run/background-task.helpers';
import type { RoutineRunState } from '../routine-run/routine-run.domain';
import type { RunListSnapshot } from '../routine-run/run-list.domain';
import type { MusicChange, SentTask } from './run-music.domain';
import { listGoingRuns, toRunLayers } from './run-music.helpers';

const NO_LAYER_KEY = '';

export function toMusicChangeAt(snapshot: RunListSnapshot): number {
  const { background } = snapshot.context;
  const states = listGoingRuns(snapshot).map(({ state }) => state);
  const shown = states.at(-1);

  if (shown === undefined || shown.phase === 'paused') {
    return Number.POSITIVE_INFINITY;
  }

  const others = states.slice(0, -1);
  const key = toTopKey(states, background);
  const changes = [
    toStopChange(shown, others, background),
    ...toStepChanges(shown, others, background),
    ...toBackgroundChanges(states, background),
  ];
  const times = changes.filter(change => change.key !== key).map(({ at }) => at);
  return Math.min(...times);
}

function toStopChange(
  { blockEndsAt, nextBlock }: RoutineRunState,
  others: RoutineRunState[],
  background: BackgroundTask[]
): MusicChange {
  const nextBlockStartsAt = nextBlock?.startsAt ?? null;
  const at = toNextStop({ blockEndsAt, bufferMinutes: 0, nextBlockStartsAt });
  return { at, key: toTopKey(others, background) };
}

function toStepChanges(
  shown: RoutineRunState,
  others: RoutineRunState[],
  background: BackgroundTask[]
): MusicChange[] {
  const step = shown.steps[shown.currentIndex];

  if (step === undefined || step.waitForDone) {
    return [];
  }

  const own = background.filter(({ hostRunId }) => hostRunId === shown.runId);
  const ready = toReadyTasks(own);
  const returned = ready.flatMap(toReturnedSteps);
  const nextIndex = shown.currentIndex + 1;
  let place = {
    steps: [...shown.steps.slice(0, nextIndex), ...returned, ...shown.steps.slice(nextIndex)],
    currentIndex: nextIndex,
  };
  const sent: SentTask[] = background.filter(task => !ready.includes(task));
  let next = place.steps[place.currentIndex];

  while (next?.runsInBackground === true) {
    const { entryKey, returned: origin } = next;
    const id = origin === undefined ? `${shown.runId}:${entryKey}` : entryKey;
    const steps = place.steps
      .slice(place.currentIndex)
      .filter(other => other.entryKey === entryKey);
    sent.push({ id, hostRunId: shown.runId, steps, currentIndex: 0 });
    place = toStepsWithoutTask(place.steps, place.currentIndex);
    next = place.steps[place.currentIndex];
  }

  const isOver = next === undefined && !sent.some(({ hostRunId }) => hostRunId === shown.runId);
  const states = isOver ? others : [...others, { ...shown, ...place }];
  return [{ at: shown.currentEndsAt, key: toTopKey(states, sent) }];
}

function toBackgroundChanges(
  states: RoutineRunState[],
  background: BackgroundTask[]
): MusicChange[] {
  const counting = background.filter(({ endedAt }) => endedAt === null);
  return counting.map(task => {
    const moved = { ...task, currentIndex: task.currentIndex + 1 };
    const left = isTaskFinished(moved) ? [] : [moved];
    const later = background.flatMap(other => (other === task ? left : [other]));
    return { at: toBackgroundEndsAt(task), key: toTopKey(states, later) };
  });
}

function toTopKey(states: RoutineRunState[], background: SentTask[]): string {
  const layers = states.flatMap(state => toRunLayers(state, background));
  return layers.at(-1)?.key ?? NO_LAYER_KEY;
}
