import { vi } from 'vitest';

import {
  type RoutineRunApis,
  type RunListActor,
  type RunListEvent,
  toRoutineRunState,
  toRunListState,
} from '../../../src/routine-run/routine-run';
import type { Task } from '../../../src/task/task';
import { toRoutine } from '../routine-editor/ready-routine-editor';
import { openRunActor, toRunLogApi, toRunStore } from './routine-run';

export function openRunList(
  tasksByRoutine: Record<string, Task[] | 'unreachable'>,
  runStore: RoutineRunApis['runStore'] = toRunStore()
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
  const markStepDone = vi
    .fn<RoutineRunApis['taskApi']['markStepDone']>()
    .mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
  const actor = openRunActor({
    routineApi: { getRoutine },
    taskApi: { getTask: vi.fn(), markStepDone },
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) },
    runLogApi,
    runStore,
    ids: { createId: () => crypto.randomUUID() },
  });
  return { actor, runLogApi };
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
