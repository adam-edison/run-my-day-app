import { isSameValue } from '../change/item-changes.helpers';
import { toSentPlace } from '../routine-run/background-task.helpers';
import { listRoutines } from '../routine-run/inner-run.helpers';
import type { RoutineRunState } from '../routine-run/routine-run.domain';
import type { ListedRunState, RunListSnapshot } from '../routine-run/run-list.domain';
import { isGoingPhase, listRunStates } from '../routine-run/run-list-state.helpers';
import type { RunStep } from '../routine-run/run-step.domain';
import type { StepMusic } from './music-setting.domain';
import type { PlacedLayer, RunMusic, SentTask } from './run-music.domain';

export const noRunMusic: RunMusic = {
  phase: 'none',
  runIds: [],
  isContinued: false,
  isWaiting: false,
  layers: [],
};

export function toRunMusic(snapshot: RunListSnapshot, isWaiting: boolean): RunMusic {
  const { background } = snapshot.context;
  const going = listGoingRuns(snapshot);
  const shown = going.at(-1);

  if (shown === undefined) {
    return noRunMusic;
  }

  const placed = going.flatMap(({ state }) => toRunLayers(state, background));
  return {
    phase: shown.state.phase === 'paused' ? 'paused' : 'running',
    runIds: going.map(({ runId }) => runId),
    isContinued: shown.isContinued,
    isWaiting,
    layers: placed.map(({ key, music }) => ({ key, music })),
  };
}

export function isSameRunMusic(one: RunMusic, other: RunMusic): boolean {
  return isSameValue(one, other);
}

export function listGoingRuns(snapshot: RunListSnapshot): ListedRunState[] {
  return listRunStates(snapshot).filter(({ state }) => isGoingPhase(state.phase));
}

export function toRunLayers(state: RoutineRunState, background: SentTask[]): PlacedLayer[] {
  const root = toLayer({ key: state.runId, music: state.music, startIndex: -1 });
  const layers = [...root, ...toInnerLayers(state), ...toTaskLayers(state, background)];
  return layers.sort((one, other) => one.startIndex - other.startIndex);
}

function toInnerLayers(run: RoutineRunState): PlacedLayer[] {
  const openKeys = run.steps.slice(run.currentIndex).flatMap(step => listRoutineKeys(run, step));
  const started = run.steps.slice(0, run.currentIndex + 1);
  const layers = started.flatMap((step, startIndex) => {
    const keys = listRoutineKeys(run, step);
    return listRoutines(run, step).flatMap(({ music }, depth) =>
      toLayer({ key: keys[depth] ?? '', music, startIndex })
    );
  });
  return layers.filter(({ key }, index) => {
    const isFirst = layers.findIndex(layer => layer.key === key) === index;
    return isFirst && openKeys.includes(key);
  });
}

function toTaskLayers(run: RoutineRunState, background: SentTask[]): PlacedLayer[] {
  const { runId, steps, currentIndex } = run;
  const sent = background
    .filter(task => task.hostRunId === runId)
    .map(task => {
      const { firstIndex, lastIndex } = toSentPlace(task, run);
      return { taskId: task.id, lastIndex: Math.min(firstIndex + task.currentIndex, lastIndex) };
    });
  const current = steps
    .slice(currentIndex, currentIndex + 1)
    .map(step => ({ taskId: toTaskKey(runId, step), lastIndex: currentIndex }));
  return [...sent, ...current].flatMap(({ taskId, lastIndex }) => {
    const played = steps.slice(0, lastIndex + 1);
    const layers = played.flatMap((step, startIndex) => {
      const key = toStepKey(taskId, step);
      return toTaskKey(runId, step) === taskId
        ? toLayer({ key, music: step.music, startIndex })
        : [];
    });
    const last = layers.at(-1);
    return layers.filter(({ key }) => key === last?.key).slice(0, 1);
  });
}

function toLayer({
  key,
  music,
  startIndex,
}: Omit<PlacedLayer, 'music'> & { music: StepMusic | undefined }): PlacedLayer[] {
  return music === undefined || music.type === 'alreadyPlaying' ? [] : [{ key, music, startIndex }];
}

function listRoutineKeys(run: RoutineRunState, step: RunStep): string[] {
  const routines = listRoutines(run, step);
  return routines.map(({ runId }, depth) => {
    const path = routines.slice(0, depth + 1).map(({ key }) => key);
    return runId ?? [run.runId, ...path].join('/');
  });
}

function toTaskKey(runId: string, { entryKey, returned }: RunStep): string {
  return returned === undefined ? `${runId}:${entryKey}` : entryKey;
}

function toStepKey(taskKey: string, { stepId, groups, loopNumber }: RunStep): string {
  const rounds = groups.map(({ roundNumber }) => roundNumber);
  return [taskKey, stepId, ...rounds, loopNumber].join(':');
}
