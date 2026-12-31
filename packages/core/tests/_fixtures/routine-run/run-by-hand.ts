import { vi } from 'vitest';

import type { RoutineRunApis, RunSource } from '../../../src/routine-run/routine-run';
import { restartCompletedTask, type Step, type Task, toStepDone } from '../../../src/task/task';
import { toBlockApis } from '../block-run/block-apis';
import { toRoutine, toTask } from '../routine-editor/ready-routine-editor';
import { newYorkHistory, openRunActor, toRunLogApi, toRunStore } from './routine-run';

type TaskApi = RoutineRunApis['taskApi'];

export function toTaskOf(title: string, steps: Partial<Step>[], changes: Partial<Task> = {}): Task {
  const allSteps = steps.flatMap(step =>
    toTask(title, 60).steps.map(plain => ({ ...plain, ...step }))
  );
  return { ...toTask(title, 60), steps: allSteps, ...changes };
}

export function openRunsByHand(task: Task, runStore: RoutineRunApis['runStore'] = toRunStore()) {
  const kept = { task };
  const runLogApi = toRunLogApi();
  const getTask = vi.fn<TaskApi['getTask']>(({ id }) =>
    Promise.resolve(
      id === kept.task.id
        ? { type: 'loaded', task: kept.task }
        : { type: 'rejected', rejection: 'notFound' }
    )
  );
  const markStepDone = vi.fn<TaskApi['markStepDone']>(request => {
    const result = toStepDone(kept.task, request);
    const { steps, status } = result.type === 'progress' ? result : kept.task;
    const now = new Date().toISOString();
    const moment = { history: newYorkHistory, now };
    const completed = { ...kept.task, steps, status };
    kept.task = restartCompletedTask({ before: kept.task, completed }, moment);
    return Promise.resolve({ type: 'markedDone', task: kept.task });
  });
  const actor = openRunActor({
    routineApi: {
      getRoutine: ({ id }) => {
        const routine = toRoutine(id, [toTask('Shower', 10 * 60)]);
        return Promise.resolve({ type: 'loaded', routine: { ...routine, id } });
      },
    },
    taskApi: { getTask, markStepDone, interruptStep: vi.fn(), setStepReady: vi.fn() },
    blockApis: toBlockApis(),
    dayAndTimeApi: { listDayAndTimeHistory: vi.fn().mockResolvedValue(newYorkHistory) },
    runLogApi,
    runStore,
    ids: { createId: () => crypto.randomUUID() },
  });
  return {
    actor,
    runLogApi,
    start: (source: RunSource) =>
      actor.send({ type: 'runRequested', source, runId: crypto.randomUUID() }),
    readTask: () => kept.task,
    readStepRuns: () => {
      const records = runLogApi.recordRunEnd.mock.calls.map(([record]) => record);
      return records.flatMap(({ stepRuns }) =>
        stepRuns.map(({ realSeconds, outcome }) => ({ realSeconds, outcome }))
      );
    },
  };
}

export function toStepSource(task: Task, title: string): RunSource {
  const step = task.steps.find(candidate => candidate.title === title);
  return { type: 'step', id: step?.id ?? '', taskId: task.id };
}
