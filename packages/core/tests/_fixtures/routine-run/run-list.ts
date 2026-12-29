import { vi } from 'vitest';

import {
  type RoutineRunApis,
  type RunListActor,
  type RunListEvent,
  toRoutineRunState,
  toRunListState,
} from '../../../src/routine-run/routine-run';
import type { Routine } from '../../../src/routine/routine';
import type { Task } from '../../../src/task/task';
import { toBlockApis } from '../block-run/block-apis';
import { toRoutine } from '../routine-editor/ready-routine-editor';
import { openRunActor, toRunLogApi, toRunStore } from './routine-run';

export function openRunList(
  tasksByRoutine: Record<string, (Task | Routine)[] | 'unreachable'>,
  runStore: RoutineRunApis['runStore'] = toRunStore(),
  blockApis: RoutineRunApis['blockApis'] = toBlockApis()
) {
  const runLogApi = toRunLogApi();
  const getRoutine = vi.fn<RoutineRunApis['routineApi']['getRoutine']>(({ id }) => {
    const tasks = tasksByRoutine[id];

    if (tasks === 'unreachable') {
      return Promise.reject(new Error('The device database did not answer'));
    }

    return tasks === undefined
      ? Promise.resolve({ type: 'rejected', rejection: 'notFound' })
      : Promise.resolve({ type: 'loaded', routine: { ...toRoutine(id, tasks), id } });
  });
  const getTask = vi.fn<RoutineRunApis['taskApi']['getTask']>(({ id }) => {
    const items = Object.values(tasksByRoutine).flatMap(tasks =>
      tasks === 'unreachable' ? [] : tasks
    );
    const task = items.filter(item => 'steps' in item).find(item => item.id === id);
    return task === undefined
      ? Promise.resolve({ type: 'rejected', rejection: 'notFound' })
      : Promise.resolve({ type: 'loaded', task });
  });
  const markStepDone = vi
    .fn<RoutineRunApis['taskApi']['markStepDone']>()
    .mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
  const actor = openRunActor({
    routineApi: { getRoutine },
    taskApi: { getTask, markStepDone, interruptStep: vi.fn(), setStepReady: vi.fn() },
    blockApis,
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
    runLogApi,
    runStore,
    ids: { createId: () => crypto.randomUUID() },
  });
  return { actor, runLogApi, markStepDone };
}

export function toRunRequest(id: string, runId: string): RunListEvent {
  return { type: 'runRequested', source: { type: 'routine', id }, runId };
}

export function readRunList(actor: RunListActor) {
  const snapshot = actor.getSnapshot();
  const { name, phase } = toRoutineRunState(snapshot);
  const { waitingRuns, message } = toRunListState(snapshot);
  const waiting = waitingRuns.map(run => run.name);
  return { shown: name, phase, waiting, message };
}
