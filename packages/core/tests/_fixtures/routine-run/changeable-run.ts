import { vi } from 'vitest';

import type { RoutineRunApis } from '../../../src/routine-run/routine-run';
import { applyStepDone, applyTaskCompletion } from '../../../src/sync/sync';
import type { Task } from '../../../src/task/task';
import { newYorkHistory, startRun } from './routine-run';

type MarkStepDone = RoutineRunApis['taskApi']['markStepDone'];

export function startChangeableRun(task: Task, playCount = 1) {
  const saved = { task };
  const markStepDone = vi.fn<MarkStepDone>(async request => {
    const result = applyStepDone(saved.task, request, readMoment());

    if (result.type === 'rejected') {
      return result;
    }

    saved.task = result.task;
    return { type: 'markedDone', task: result.task };
  });
  const actor = startRun(Array<Task>(playCount).fill(task), markStepDone);
  return {
    actor,
    saved,
    finishSteps: async (count: number) => {
      for (let finished = 0; finished < count; finished += 1) {
        await vi.advanceTimersByTimeAsync(0);
        actor.send({ type: 'doneConfirmed' });
      }

      await vi.advanceTimersByTimeAsync(0);
    },
  };
}

export function completeByHand(task: Task): Task {
  const result = applyTaskCompletion(task, { id: task.id }, readMoment());
  return result.type === 'changed' ? result.task : task;
}

function readMoment() {
  return { history: newYorkHistory, now: new Date().toISOString(), routines: [] };
}
